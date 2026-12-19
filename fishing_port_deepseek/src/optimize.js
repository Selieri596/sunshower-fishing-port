// Static-geometry batching for the DeepSeek build.
//
// The harbour is assembled from ~4.7k small meshes.  On a 2560x1440 display the
// CPU cost of submitting that many draw calls in the main / reflection / ink
// passes is comparable to the fragment cost, so resolution scaling alone cannot
// make the scene smooth.  Here we bake opaque meshes that share a material into
// merged batches:
//   * genuinely static world geometry -> one merged mesh per material batch
//     added to the scene root;
//   * parts of the four boats that do not move relative to their boat -> one
//     merged mesh per material batch parented to the boat group, so the boats
//     keep bobbing, turning and departing exactly as before.
//
// Safety: before merging we run the simulation at a spread of times and keep a
// mesh out of the batch if its world matrix (or boat-local matrix) or visibility
// changes at any sample.  Hand-animated and vertex-animated meshes (flags,
// netting, cat, gulls), transparent materials, and anything with per-object
// render state we cannot reproduce are also left alone.

import * as THREE from 'three';

function shown(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function sameMatrix(a, b, eps = 1e-5) {
  for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > eps) return false;
  return true;
}

// Times chosen to cover: both boat-D trips, the rain/cloud cycle, every cat
// outing, the gust window and the lighthouse beam.
const SAMPLE_TIMES = [
  0, 1.8, 4.2, 6.9, 8.8, 11.6, 14.3, 17.5, 21.0, 24.8, 28.2, 31.5,
  34.6, 37.8, 40.2, 43.6, 46.4, 49.0, 52.1, 55.4, 58.0, 60.5, 62.4,
];

function isMergeableMesh(o) {
  if (!o.isMesh || !o.geometry || o.isInstancedMesh || o.isSkinnedMesh) return false;
  if (!(o.layers.mask === 1 || o.layers.mask === 64)) return false; // MAIN or TINY only
  const m = o.material;
  if (!m || Array.isArray(m)) return false;
  if (m.isShaderMaterial || m.transparent || m.alphaTest > 0 || m.blending !== THREE.NormalBlending) return false;
  if (m.depthWrite === false || m.vertexColors) return false;
  if (o.children.length > 0) return false;
  const g = o.geometry;
  if (!g.attributes.position || !g.attributes.normal || !g.attributes.uv) return false;
  if (g.attributes.position.isInterleavedBufferAttribute || g.attributes.normal.isInterleavedBufferAttribute || g.attributes.uv.isInterleavedBufferAttribute) return false;
  if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
  if (g.drawRange && (g.drawRange.start !== 0 || (g.drawRange.count !== Infinity && g.drawRange.count !== undefined))) return false;
  return true;
}

// Two MeshToonMaterials that differ only in `color` can share one batch if we
// bake each source mesh's linear base colour into a per-vertex colour attribute.
// Materials with extra texture inputs fall back to exact-uuid grouping.
function toonBakeKey(m) {
  if (!m.isMeshToonMaterial) return null;
  if (m.wireframe || m.alphaMap || m.normalMap || m.aoMap || m.lightMap || m.displacementMap || m.bumpMap || m.envMap) return null;
  return [
    m.gradientMap ? m.gradientMap.uuid : '-',
    m.map ? m.map.uuid : '-',
    m.side,
    m.emissive ? m.emissive.getHexString() : '-',
    Number(m.emissiveIntensity || 0).toFixed(2),
    m.fog ? 1 : 0, m.toneMapped ? 1 : 0, m.flatShading ? 1 : 0,
    m.depthFunc, m.polygonOffset ? 1 : 0, m.polygonOffsetFactor || 0, m.polygonOffsetUnits || 0,
  ].join('|');
}

export function mergeStaticOpaque(scene, ctx, sim, camera) {
  const t0 = performance.now();
  const protectedMeshes = new Set();
  // Opaque meshes whose *vertices* are rewritten each frame (matrix stays put).
  for (const f of ctx.flags || []) if (f && f.mesh) protectedMeshes.add(f.mesh);
  if (ctx.netRack) {
    if (ctx.netRack.net) protectedMeshes.add(ctx.netRack.net);
    if (ctx.netRack.floatLine) ctx.netRack.floatLine.traverse((o) => protectedMeshes.add(o));
  }
  // The cat's body parts / head follow the camera or the cat's own timetable;
  // keep the whole cat out of the batch (its skiff stays safe).
  if (ctx.cat && ctx.cat.group) ctx.cat.group.traverse((o) => protectedMeshes.add(o));
  // Gulls are layer FX, but be explicit in case their layer changes later.
  if (ctx.gulls) {
    for (const arr of Object.values(ctx.gulls)) {
      if (Array.isArray(arr)) for (const g of arr) { const root = g.root || g.group || g; if (root && root.traverse) root.traverse((o) => protectedMeshes.add(o)); }
    }
  }

  // The four boat groups move as a whole; their fixed parts are batched in
  // boat-local coordinates and parented back to the boat group.
  const boatRoots = scene.children.filter((c) => c.isGroup && /^boat-/.test(c.name || ''));
  const boatOf = new Map();
  for (const root of boatRoots) root.traverse((o) => boatOf.set(o, root));

  const worldCands = [], localCands = [];
  scene.traverse((o) => {
    if (!isMergeableMesh(o) || protectedMeshes.has(o)) return;
    if (boatOf.has(o)) localCands.push(o);
    else if (!(ctx.cat && ctx.cat.group && isDescendant(o, ctx.cat.group))) worldCands.push(o);
  });

  // Record world / boat-local matrices and visibility across the simulation.
  scene.updateMatrixWorld(true);
  const states = new Map();
  const inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  const recordWorld = (o) => states.set(o, { root: null, m: o.matrixWorld.elements.slice(), v: shown(o), moved: false, toggled: false });
  const recordLocal = (o) => {
    const root = boatOf.get(o);
    inv.copy(root.matrixWorld).invert();
    rel.multiplyMatrices(inv, o.matrixWorld);
    states.set(o, { root, m: rel.elements.slice(), v: shown(o), moved: false, toggled: false });
  };
  for (const o of worldCands) recordWorld(o);
  for (const o of localCands) recordLocal(o);

  // Track material state as well: if a colour / emissive / opacity is animated
  // by the simulation at some point, don't bake that material.
  const matStates = new Map();
  const matSnap = (m) => [m.color ? m.color.getHexString() : '-', m.emissive ? m.emissive.getHexString() : '-', Number(m.opacity).toFixed(3), m.visible ? 1 : 0].join('|');
  for (const o of worldCands.concat(localCands)) {
    if (!matStates.has(o.material)) matStates.set(o.material, { s: null, dyn: false });
  }
  const dynamicMats = new Set();
  for (const t of SAMPLE_TIMES) {
    sim.update(t, camera);
    scene.updateMatrixWorld(true);
    for (const o of worldCands) {
      const s = states.get(o), v = shown(o);
      if (v !== s.v) s.toggled = true;
      if (!s.moved && !sameMatrix(s.m, o.matrixWorld.elements)) s.moved = true;
    }
    for (const root of boatRoots) inv.copy(root.matrixWorld).invert();
    for (const o of localCands) {
      const s = states.get(o), v = shown(o);
      if (v !== s.v) s.toggled = true;
      if (!s.moved) {
        const root = s.root;
        inv.copy(root.matrixWorld).invert();
        rel.multiplyMatrices(inv, o.matrixWorld);
        if (!sameMatrix(s.m, rel.elements)) s.moved = true;
      }
    }
    for (const [m, st] of matStates) {
      if (st.dyn) continue;
      const snap = matSnap(m);
      if (st.s === null) st.s = snap;
      else if (st.s !== snap) { st.dyn = true; dynamicMats.add(m); }
    }
  }
  // Restore the initial state before the first real frame.
  sim.reset();
  sim.update(0, camera);
  scene.updateMatrixWorld(true);

  // Group mergeable meshes by material + render state (+ boat root).
  const groups = new Map();
  const addToGroup = (o, root) => {
    const s = states.get(o);
    if (s.moved || s.toggled) return;
    if (!shown(o)) return;
    if (dynamicMats.has(o.material)) return;
    // Compute the transform used for baking.  In boat-local mode this is
    // root^-1 * world; in world mode it is simply world.
    let mw;
    if (root) { inv.copy(root.matrixWorld).invert(); mw = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); }
    else mw = o.matrixWorld;
    if (mw.determinant() < 0) return;
    const m = o.material;
    const toonKey = toonBakeKey(m);
    const key = [root ? root.uuid : 'world', toonKey ? ('toon:' + toonKey) : ('mat:' + m.uuid), o.layers.mask, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder || 0].join('|');
    let g = groups.get(key);
    if (!g) {
      let mat = m;
      if (toonKey) {
        mat = m.clone();
        mat.color.setRGB(1, 1, 1);
        mat.vertexColors = true;
        mat.needsUpdate = true;
      }
      g = { root, material: mat, bake: !!toonKey, layer: o.layers.mask, cast: !!o.castShadow, recv: !!o.receiveShadow, order: o.renderOrder || 0, meshes: [] };
      groups.set(key, g);
    }
    g.meshes.push({ o, mw });
  };
  for (const o of worldCands) addToGroup(o, null);
  for (const o of localCands) addToGroup(o, boatOf.get(o));

  let mergedGroups = 0, mergedMeshes = 0, bakedVerts = 0;
  const v = new THREE.Vector3(), nv = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const g of groups.values()) {
    if (g.meshes.length < 2) continue;
    let totalVerts = 0;
    for (const { o } of g.meshes) {
      const geo = o.geometry;
      totalVerts += geo.index ? geo.index.count : geo.attributes.position.count;
    }
    const pos = new Float32Array(totalVerts * 3);
    const nor = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    const col = g.bake ? new Float32Array(totalVerts * 3) : null;
    let vo = 0;
    for (const { o, mw } of g.meshes) {
      const geo = o.geometry;
      const p = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.uv;
      const pArr = p.array, nArr = n.array, tArr = t.array;
      const pStride = p.itemSize, nStride = n.itemSize, tStride = t.itemSize;
      const idx = geo.index ? geo.index.array : null;
      const count = idx ? idx.length : p.count;
      nm.getNormalMatrix(mw);
      const mc = o.material.color;
      for (let k = 0; k < count; k++) {
        const i = idx ? idx[k] : k;
        v.fromArray(pArr, i * pStride).applyMatrix4(mw);
        pos[vo * 3] = v.x; pos[vo * 3 + 1] = v.y; pos[vo * 3 + 2] = v.z;
        nv.fromArray(nArr, i * nStride).applyMatrix3(nm);
        if (nv.lengthSq() > 1e-12) nv.normalize(); else nv.set(0, 1, 0);
        nor[vo * 3] = nv.x; nor[vo * 3 + 1] = nv.y; nor[vo * 3 + 2] = nv.z;
        uv[vo * 2] = tArr[i * tStride]; uv[vo * 2 + 1] = tArr[i * tStride + 1];
        if (col) { col[vo * 3] = mc.r; col[vo * 3 + 1] = mc.g; col[vo * 3 + 2] = mc.b; }
        vo++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    const mesh = new THREE.Mesh(geo, g.material);
    mesh.name = 'baked-static-' + mergedGroups;
    mesh.castShadow = g.cast; mesh.receiveShadow = g.recv;
    mesh.renderOrder = g.order;
    mesh.layers.mask = g.layer;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.frustumCulled = true;
    (g.root || scene).add(mesh);
    for (const { o } of g.meshes) { if (o.parent) o.parent.remove(o); }
    mergedGroups++; mergedMeshes += g.meshes.length; bakedVerts += totalVerts;
  }

  let remaining = 0, remainingTiny = 0;
  scene.traverse((o) => { if (o.isMesh) { remaining++; if (o.layers.mask === 64) remainingTiny++; } });
  const allCands = worldCands.concat(localCands);
  const dynamicSkipped = allCands.filter((o) => { const s = states.get(o); return s && (s.moved || s.toggled); }).length;
  return {
    candidates: allCands.length,
    mergedGroups, mergedMeshes, bakedVerts,
    remainingMeshes: remaining, remainingTiny,
    dynamicSkipped,
    boatRoots: boatRoots.map((r) => r.name),
    ms: +(performance.now() - t0).toFixed(1),
  };
}

function isDescendant(o, root) {
  for (let p = o; p; p = p.parent) if (p === root) return true;
  return false;
}
