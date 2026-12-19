// Static environment: base, quay, quay walls, breakwater, lighthouse, hill, slipway,
// seabed & underwater relics.
import * as THREE from 'three';
import {
  toon, basic, glow, box, boxB, cyl, sphere, torus, tube, grp, groundRect, U, PAL, L, setLayer,
  mulberry32, clamp, lerp, smoothstep, TAU, canvasTex, sprite,
} from './core.js';
import * as T from './tex.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function quad(parent, corners, uvs, material, o = {}) {
  const g = new THREE.BufferGeometry();
  const pos = [], uv = [], idx = [0, 2, 1, 0, 3, 2];
  // corners supplied CCW as seen from the front; verify winding via normal option
  const p = corners.map(c => V(...c));
  const n = V(0, 0, 0).crossVectors(V().subVectors(p[1], p[0]), V().subVectors(p[2], p[0])).normalize();
  const flip = o.normal ? n.dot(V(...o.normal)) < 0 : false;
  if (flip) { // reverse winding
    idx.length = 0; idx.push(0, 1, 2, 0, 2, 3);
  }
  for (let i = 0; i < 4; i++) { pos.push(...p[i].toArray()); uv.push(...uvs[i]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = o.recv !== false;
  m.castShadow = !!o.cast;
  if (parent) parent.add(m);
  return m;
}

export function mergeGeoms(geoms) {
  // simple non-indexed merge of position/normal/uv
  const list = geoms.map(g => g.index ? g.toNonIndexed() : g);
  let total = 0; for (const g of list) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

// ============================================================
export function buildBaseAndQuay(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  ctx.root = g;
  const concrete = toon(0xd6ddd9);
  const concreteWet = toon(0xc2d1ce);
  const copingMat = toon(0xdfe5e0);

  // ---- dock top (L-shape) with world-mapped concrete texture ----
  {
    const pos = [], uv = [], idx = [];
    const push = (x, y, z) => { pos.push(x, y, z); uv.push((x + 12) / 24, (z + 12) / 24); return pos.length / 3 - 1; };
    const rect = (x0, x1, z0, z1, y) => {
      const a = push(x0, y, z0), b = push(x0, y, z1), c = push(x1, y, z1), d = push(x1, y, z0);
      idx.push(a, b, c, a, c, d);
    };
    rect(-12, -4, -12, 12, 1.4);   // west strip
    rect(-4, 12, 5, 12, 1.4);       // south strip
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const dockTopMat = toon(0xffffff, { map: T.texConcreteTop() });
    const dock = new THREE.Mesh(geo, dockTopMat);
    dock.receiveShadow = true;
    g.add(dock);
  }

  // ---- base outer walls ----
  const baseWallMat = toon(0xffffff, { map: T.texBaseWall() });
  const bw = (corners, normal, len) => {
    const uvs = corners.map(c => [(c[0] * normal[0] + c[2] * normal[2]) / 3.2 + (normal[0] < 0 || normal[2] < 0 ? 1 : 0) * len / 3.2, (c[1] + 1.7) / 3.1]);
    return quad(g, corners, uvs, baseWallMat, { normal });
  };
  // south wall z=12 facing +Z (x -12..12)
  bw([[-12, -1.7, 12], [12, -1.7, 12], [12, 1.4, 12], [-12, 1.4, 12]], [0, 0, 1], 24);
  // west wall x=-12 facing -X (z from 12..-12 so +X is left?) corners CCW from front (-X looks toward +X): right = -Z? just pass and let normal autofix
  quad(g, [[-12, -1.7, 12], [-12, 1.4, 12], [-12, 1.4, -12], [-12, -1.7, -12]],
    [[0, 0], [0, 1], [24 / 3.2, 1], [24 / 3.2, 0]].map(([u, v]) => [u, v]), baseWallMat, { normal: [-1, 0, 0] });
  // east wall concrete part: z 5..12 facing +X
  quad(g, [[12, -1.7, 5], [12, -1.7, 12], [12, 1.4, 12], [12, 1.4, 5]],
    [[0, 0], [7 / 3.2, 0], [7 / 3.2, 1], [0, 1]], baseWallMat, { normal: [1, 0, 0] });
  // north wall concrete part: x -12..-4 facing -Z
  quad(g, [[-12, -1.7, -12], [-12, 1.4, -12], [-4, 1.4, -12], [-4, -1.7, -12]],
    [[0, 0], [0, 1], [8 / 3.2, 1], [8 / 3.2, 0]], baseWallMat, { normal: [0, 0, -1] });

  // base bottom slab & dark trim
  groundRect(g, -12, 12, -12, 12, -1.705, toon(0x5c6f72), { recv: false }).rotation.x = Math.PI; // face down
  box(g, 24.04, 0.09, 24.04, toon(0x62797d), 0, -1.67, 0, { cast: false });
  // thin top lip highlight along south & west outer edge
  box(g, 24.04, 0.06, 0.1, toon(0xeef2ee), 0, 1.39, 12.0, { cast: false });
  box(g, 0.1, 0.06, 24.04, toon(0xeef2ee), -12.0, 1.39, 0, { cast: false });

  // ---- quay wall inner faces ----
  const quayMat = toon(0xffffff, { map: T.texQuayWall() });
  // west quay wall x=-4 facing +X, z -12..5 (u along +z)
  quad(g, [[-4, -1.7, -12], [-4, -1.7, 5], [-4, 1.4, 5], [-4, 1.4, -12]],
    [[0, 0], [17 / 8, 0], [17 / 8, 1], [0, 1]], quayMat, { normal: [1, 0, 0] });
  // south quay wall z=5 facing -Z, x -4..12 (u along +x)
  quad(g, [[-4, -1.7, 5], [12, -1.7, 5], [12, 1.4, 5], [-4, 1.4, 5]],
    [[0, 0], [16 / 8, 0], [16 / 8, 1], [0, 1]], quayMat, { normal: [0, 0, -1] });

  // copings (edge stones) along dock edges
  box(g, 0.26, 0.14, 17.0, copingMat, -3.95, 1.32, -3.5);     // west edge z -12..5
  box(g, 16.0, 0.14, 0.26, copingMat, 4.0, 1.32, 5.0);        // south edge x -4..12

  // ---- hazard-striped wheel guards along the edge (with gaps at stairs & slipway) ----
  const hazTex = T.texHazard();
  const hazMatFor = (len) => {
    const t = hazTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 1.1, 1);
    return toon(0xffffff, { map: t });
  };
  const hazardBox = (x, z, w, d, len) => {
    const m = box(g, w, 0.15, d, hazMatFor(len), x, 1.475, z);
    return m;
  };
  // west edge curb x≈-4.12, z segments: -7.75..5.0 (north of -7.8 is breakwater joint anyway)
  hazardBox(-4.1, (-7.75 + 5) / 2, 0.2, 5 + 7.75, 12.75);
  // south edge curb z≈5.1: from -4..6.05 (before stairs), 7.5..8.35 (platform), 8.35..? slipway starts 8.4 -> gap; 11.0..12
  hazardBox((-4 + 6.05) / 2, 5.1, 6.05 + 4, 0.2, 10.05);
  hazardBox(7.92, 5.1, 0.85, 0.2, 0.85);
  hazardBox(11.5, 5.1, 1.0, 0.2, 1.0);

  // ---- barnacle clusters along the waterline ----
  {
    const rng = mulberry32(77);
    const geo = new THREE.SphereGeometry(0.045, 7, 5);
    const mat = toon(0xe9e6d6);
    const count = 260;
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const col = new THREE.Color();
    const cA = new THREE.Color(0xece9da), cB = new THREE.Color(0xbfc6bb), cC = new THREE.Color(0xd8cdb2);
    let i = 0;
    const place = (x, y, z) => {
      if (i >= count) return;
      p.set(x, y, z);
      q.setFromEuler(new THREE.Euler(0, 0, 0));
      const sc = 0.6 + rng() * 1.3;
      s.set(sc * (0.8 + rng() * 0.5), sc * (0.6 + rng() * 0.4), sc * (0.8 + rng() * 0.5));
      m.compose(p, q, s);
      inst.setMatrixAt(i, m);
      const r = rng(); col.copy(r < 0.5 ? cA : r < 0.8 ? cB : cC).multiplyScalar(0.9 + rng() * 0.15);
      inst.setColorAt(i, col);
      i++;
    };
    for (let k = 0; k < 130; k++) {
      const z = -11.5 + rng() * 16.2, y = -0.12 + rng() * 0.42;
      place(-3.97 + rng() * 0.03, y, z);
    }
    for (let k = 0; k < 130; k++) {
      const x = -3.8 + rng() * 15.5, y = -0.12 + rng() * 0.42;
      place(x, y, 4.965 - rng() * 0.02);
    }
    inst.count = i;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.castShadow = false; inst.receiveShadow = true;
    g.add(inst);
  }

  // ---- mooring rings on the quay walls ----
  const ironMat = toon(0x2c353b);
  const addRing = (x, y, z, face) => {
    const rg = grp(g, x, y, z, face === 'x' ? Math.PI / 2 : 0);
    // plate on wall + ring hanging
    if (face === 'x') {
      box(rg, 0.03, 0.2, 0.16, ironMat, 0.0, 0, 0);
      torus(rg, 0.095, 0.022, ironMat, 0.03, -0.1, 0, { rz: Math.PI / 2, rx: 0.15 });
    } else {
      box(rg, 0.16, 0.2, 0.03, ironMat, 0, 0, 0);
      torus(rg, 0.095, 0.022, ironMat, 0, -0.1, -0.03, { rx: Math.PI / 2, rx2: 0 });
    }
  };
  for (const z of [-6.6, -3.0, 0.3, 2.9]) addRing(-3.985, 1.02, z, 'x');
  for (const x of [-2.6, 0.9, 4.7, 8.2]) addRing(x, 1.02, 4.985, 'z');

  // ---- rusty iron ladders down the quay wall ----
  const rustMat = toon(0x8d5638);
  const addLadder = (parent, x, z, ry, topY, bottomY) => {
    const lg = grp(parent, x, 0, z, ry);
    const h = topY - bottomY;
    box(lg, 0.045, h, 0.045, rustMat, -0.17, (topY + bottomY) / 2, 0);
    box(lg, 0.045, h, 0.045, rustMat, 0.17, (topY + bottomY) / 2, 0);
    for (let y = bottomY + 0.2; y < topY - 0.1; y += 0.27) {
      cyl(lg, 0.022, 0.022, 0.38, 6, rustMat, 0, y, 0, { rz: Math.PI / 2 });
    }
    // curved top handles
    box(lg, 0.045, 0.045, 0.3, rustMat, -0.17, topY + 0.05, 0.12);
    box(lg, 0.045, 0.045, 0.3, rustMat, 0.17, topY + 0.05, 0.12);
    return lg;
  };
  addLadder(g, -3.94, -5.35, Math.PI / 2, 1.62, -0.55);  // west wall ladder
  addLadder(g, 4.95, 4.94, 0, 1.62, -0.55);              // south wall ladder
  addLadder(g, -1.7, -7.76, 0, 1.85, -0.5);              // breakwater south face

  return g;
}

// ============================================================ stairs, boarding platform, slipway
export function buildStairsAndSlipway(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const wet = toon(0xb9cbc8);
  const wetTop = toon(0xa9bfbd);
  const woodMat = toon(0xffffff, { map: T.texWood([150, 118, 84], [100, 76, 52], 13, 5) });
  const ironMat = toon(0x2c353b);

  // stairs x 6.1..7.5 descending north from z=5
  const steps = [[1.065, 5.0, 4.75], [0.735, 4.75, 4.5], [0.405, 4.5, 4.25], [0.075, 4.25, 4.0]];
  for (const [top, z0, z1] of steps) {
    const h = top + 0.25;
    box(g, 1.4, h, z0 - z1, wet, 6.8, top - h / 2, (z0 + z1) / 2).material = wet;
    // lighter tread cap
    box(g, 1.36, 0.03, (z0 - z1) - 0.04, wetTop, 6.8, top + 0.012, (z0 + z1) / 2, { cast: false });
  }
  // side cheeks
  box(g, 0.1, 1.55, 1.0, wet, 6.07, 0.62, 4.5);
  box(g, 0.1, 1.55, 1.0, wet, 7.53, 0.62, 4.5);

  // boarding platform x 7.5..8.35, z 4.05..5.0, top y=0.55
  const pg = grp(g, 0, 0, 0);
  box(pg, 0.85, 0.1, 0.95, woodMat, 7.925, 0.55, 4.525);
  box(pg, 0.9, 0.06, 0.1, toon(0xd4dcd8), 7.925, 0.56, 4.08);
  for (const [px, pz] of [[7.55, 4.14], [8.3, 4.14], [7.55, 4.92], [8.3, 4.92]]) {
    cyl(pg, 0.065, 0.075, 1.9, 8, toon(0x8f6f4c), px, -0.42, pz);
  }
  // tire fenders on platform edge
  for (const px of [7.68, 8.15]) {
    torus(pg, 0.15, 0.055, toon(0x3a4248), px, 0.38, 4.02, { rx: 0.1 });
    cyl(pg, 0.015, 0.015, 0.16, 5, toon(0xc9a97a), px, 0.55, 4.05);
  }
  // small cleat on platform
  cyl(pg, 0.035, 0.035, 0.2, 8, ironMat, 8.15, 0.66, 4.75, { rz: Math.PI / 2, ry: 0.2 });

  // slipway x 8.4..11.0 sloping into water from z=5.2 (y=1.4) to z=2.5 (y=-0.28)
  {
    const ang = Math.atan2(1.7, 2.7); // ~0.562
    const len = Math.hypot(2.7, 1.7);
    const sg = grp(g, 0, 0, 0);
    const rampTex = T.texConcreteTop().clone(); rampTex.needsUpdate = true;
    rampTex.wrapS = rampTex.wrapT = THREE.RepeatWrapping; rampTex.repeat.set(0.14, 0.5);
    const rampMat = toon(0xcbd6d2, { map: rampTex });
    const ramp = box(sg, 2.6, 0.22, len, rampMat, 9.7, 0, 0);
    ramp.position.set(9.7, (1.4 - 0.28) / 2 - 0.11 * Math.cos(ang), (5.2 + 2.5) / 2);
    ramp.rotation.x = -ang;
    // wet dark band near waterline: thin overlay plane on ramp bottom part
    const band = box(sg, 2.56, 0.02, 0.9, toon(0x8fa8a6, { transparent: true, opacity: 0.55 }), 9.7, 0, 0, { cast: false });
    band.position.set(9.7, 0.015 - 0.11 * Math.cos(ang) - 0.3, 3.02);
    band.rotation.x = -ang;
    // side kerbs
    for (const kx of [8.46, 10.94]) {
      const k = box(sg, 0.13, 0.1, len, wet, kx, 0, 0);
      k.position.set(kx, (1.4 - 0.28) / 2 + 0.06 * Math.cos(ang), (5.2 + 2.5) / 2);
      k.rotation.x = -ang;
    }
    // joint lines across the ramp
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      const z = lerp(5.2, 2.5, t), y = lerp(1.4, -0.28, t);
      const j = box(sg, 2.5, 0.012, 0.035, toon(0x93a9a7), 9.7, y + 0.012, z, { cast: false, rx: -ang });
    }
  }
  return g;
}

// ============================================================ breakwater + lighthouse
export function buildBreakwaterAndLighthouse(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const blockTex = T.texBaseWall().clone(); blockTex.needsUpdate = true; blockTex.wrapS = blockTex.wrapT = THREE.RepeatWrapping;
  const blockMat = toon(0xcfd7d2, { map: blockTex });
  const topTex = T.texConcreteTop().clone(); topTex.needsUpdate = true; topTex.wrapS = topTex.wrapT = THREE.RepeatWrapping; topTex.repeat.set(0.16, 0.5);
  const topMat = toon(0xd8dfda, { map: topTex });

  // main body x -4..0.75, z -9.6..-7.8, y -1.4..1.7
  const bodyMat = toon(0xc7d2ce);
  const body = box(g, 4.75, 3.1, 1.8, bodyMat, -1.625, 0.15, -8.7);
  // side texture overlay strips (blocks)
  quad(g, [[-4, -1.4, -7.79], [0.75, -1.4, -7.79], [0.75, 1.7, -7.79], [-4, 1.7, -7.79]],
    [[0, 0], [4.75 / 3.2, 0], [4.75 / 3.2, 1], [0, 1]], blockMat, { normal: [0, 0, 1], cast: false });
  quad(g, [[-4, -1.4, -9.61], [-4, 1.7, -9.61], [0.75, 1.7, -9.61], [0.75, -1.4, -9.61]],
    [[0, 0], [0, 1], [4.75 / 3.2, 1], [4.75 / 3.2, 0]], blockMat, { normal: [0, 0, -1], cast: false });
  // rounded head
  const headMat = toon(0xc7d2ce);
  cyl(g, 0.9, 0.9, 3.1, 18, headMat, 0.75, 0.15, -8.7);
  // top walkway
  const topY = 1.7;
  groundRect(g, -4, 0.75, -9.56, -7.84, topY + 0.011, topMat);
  const headTop = new THREE.Mesh(new THREE.CircleGeometry(0.86, 20), topMat);
  headTop.rotation.x = -Math.PI / 2; headTop.position.set(0.75, topY + 0.012, -8.7); headTop.receiveShadow = true; g.add(headTop);
  // low white edge curbs on top
  const curbM = toon(0xe3e8e3);
  box(g, 4.7, 0.12, 0.13, curbM, -1.62, topY + 0.06, -9.52);
  box(g, 4.7, 0.12, 0.13, curbM, -1.62, topY + 0.06, -7.88);
  // warning stain / wet patches: dark decals on top
  for (let i = 0; i < 4; i++) {
    const d = groundRect(g, -3.6 + i * 1.1, -2.8 + i * 1.1, -9.2 + (i % 2) * 0.5, -8.5 + (i % 2) * 0.5, topY + 0.014, toon(0xa9bebb, { transparent: true, opacity: 0.35 }), { recv: false });
    d.material.depthWrite = false;
  }

  // ---------------- lighthouse ----------------
  const lh = grp(g, 0.72, topY, -8.7);
  ctx.lighthouse = { group: lh };
  const lhWhite = toon(0xf5f5ef);
  const lhRed = toon(0xd94a3f);
  const lhDark = toon(0x34454c);
  // base plinth (octagon)
  cyl(lh, 0.58, 0.64, 0.26, 8, toon(0xcfd7d3), 0, 0.13, 0);
  cyl(lh, 0.5, 0.56, 0.1, 8, toon(0xbfc9c5), 0, 0.31, 0);
  // tower tapering: build stripes as 5 stacked cylinders alternating red/white
  // total height 2.05 from y=0.36 to 2.41; radii 0.36 -> 0.25
  const bands = 5, y0 = 0.36, y1 = 2.41;
  for (let i = 0; i < bands; i++) {
    const ta = lerp(0.355, 0.245, i / bands), tb = lerp(0.355, 0.245, (i + 1) / bands);
    const h = (y1 - y0) / bands;
    cyl(lh, tb, ta, h, 18, i % 2 === 0 ? lhRed : lhWhite, 0, y0 + h * (i + 0.5), 0);
  }
  // small door on the south side
  box(lh, 0.16, 0.32, 0.05, toon(0x3c5e6a), 0, y0 + 0.16, 0.345);
  // gallery
  cyl(lh, 0.42, 0.36, 0.08, 18, lhDark, 0, y1 + 0.04, 0);
  const railY = y1 + 0.26;
  torus(lh, 0.39, 0.018, lhDark, 0, railY, 0, { rx: Math.PI / 2, cast: false });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU;
    cyl(lh, 0.012, 0.012, 0.22, 5, lhDark, Math.cos(a) * 0.39, railY - 0.11, Math.sin(a) * 0.39, { cast: false });
  }
  // lamp room (glass) & frame
  const lampMat = toon(0xfff0c0, { emissive: 0xffd67a, emissiveIntensity: 0.35 });
  ctx.lighthouse.lampMat = lampMat;
  cyl(lh, 0.22, 0.22, 0.34, 12, toon(0xcfe6ea, { transparent: true, opacity: 0.35 }), 0, y1 + 0.25, 0, { cast: false });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU;
    cyl(lh, 0.014, 0.014, 0.36, 5, lhDark, Math.cos(a) * 0.225, y1 + 0.25, Math.sin(a) * 0.225, { cast: false });
  }
  const lampCore = sphere(lh, 0.085, lampMat, 0, y1 + 0.25, 0, { cast: false });
  ctx.lighthouse.lampCore = lampCore;
  // dome cap + finial
  const dome = sphere(lh, 0.25, lhRed, 0, y1 + 0.44, 0, { ws: 16, hs: 8, sy: 0.72, cast: false });
  cyl(lh, 0.27, 0.27, 0.03, 16, lhRed, 0, y1 + 0.43, 0, { cast: false });
  cyl(lh, 0.02, 0.02, 0.24, 6, lhDark, 0, y1 + 0.68, 0, { cast: false });
  sphere(lh, 0.045, toon(0xe8c05a), 0, y1 + 0.68, 0, { cast: false });
  // halo sprite (opacity driven by dynamics)
  const halo = sprite(lh, 0xffe2a0, 1.6, 0, y1 + 0.25, 0, 0.0);
  ctx.lighthouse.halo = halo;
  // rotating beam cones (visible when lamp on at day)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffefb8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beamGeo = new THREE.ConeGeometry(0.55, 5.5, 16, 1, true);
  beamGeo.translate(0, -2.75, 0); beamGeo.rotateZ(Math.PI / 2); // cone apex at origin pointing +X
  const beam1 = new THREE.Mesh(beamGeo, beamMat); beam1.position.set(0, y1 + 0.25, 0); lh.add(beam1);
  const beam2 = new THREE.Mesh(beamGeo, beamMat); beam2.position.copy(beam1.position); beam2.rotation.y = Math.PI; lh.add(beam2);
  setLayer(beam1, L.FX); setLayer(beam2, L.FX);
  ctx.lighthouse.beam = beam1; ctx.lighthouse.beam2 = beam2; ctx.lighthouse.beamMat = beamMat;

  // ---------------- tetrapods ----------------
  const tetraMat = toon(0xdfe3de);
  const tetraGeometry = (() => {
    const dirs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    const geoms = [];
    for (const d of dirs) {
      const v = V(...d).normalize();
      const leg = new THREE.CylinderGeometry(0.135, 0.185, 0.62, 9);
      leg.translate(0, 0.2, 0);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v);
      leg.applyQuaternion(q);
      geoms.push(leg);
    }
    const core = new THREE.IcosahedronGeometry(0.2, 1);
    geoms.push(core);
    return mergeGeoms(geoms);
  })();
  const tetras = [
    // around breakwater head (north/west side, clear of boat lane x>=2)
    [-0.7, 0.02, -9.85, 0.4, 1.05], [0.2, 0.1, -9.95, 1.3, 1.0], [0.95, 0.05, -9.8, 2.2, 0.92],
    [0.95, 0.06, -7.55, 0.9, 0.98], [0.15, 0.0, -7.42, 2.8, 0.9], [1.55, -0.05, -8.05, 1.9, 0.8],
    [-1.5, 0.25, -9.85, 0.7, 0.85],
    // SE corner of basin near east wall
    [11.28, 0.1, 4.5, 0.5, 1.0], [11.12, 0.02, 3.95, 1.7, 0.92], [11.3, 0.18, 3.42, 2.6, 0.88],
  ];
  ctx.tetrapods = [];
  for (const [x, y, z, ry, s] of tetras) {
    const tg = grp(g, x, y, z, ry);
    const m = new THREE.Mesh(tetraGeometry, tetraMat);
    m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true;
    tg.add(m);
    ctx.tetrapods.push({ group: tg, x, y, z, baseY: y, phase: x * 3.1 + z });
  }
  return g;
}

// ============================================================ hill, houses, trees
function rawHill(x, z) {
  const dx = (x - 9.2) / 3.9, dz = (z + 8.6) / 3.7;
  const q = 1 - dx * dx - dz * dz;
  if (q <= 0) return 0;
  const s = q * q * (3 - 2 * q);
  const n = 0.11 * Math.sin(x * 1.7 + 0.5) * Math.cos(z * 1.4) * Math.min(1, q * 3);
  return Math.max(0, 3.15 * Math.pow(s, 0.9) + n);
}
const TERRACES = [
  { x: 7.15, z: -6.55, r: 1.5 }, { x: 9.35, z: -6.35, r: 1.55 },
  { x: 10.15, z: -9.75, r: 1.45 }, { x: 7.85, z: -10.15, r: 1.3 },
].map(t => ({ ...t, h: rawHill(t.x, t.z) }));

export function hillHeight(x, z) {
  let h = rawHill(x, z);
  for (const t of TERRACES) {
    const d = Math.hypot(x - t.x, z - t.z);
    const k = smoothstep(t.r, t.r * 0.62, d);
    h = lerp(h, t.h, k);
  }
  return h;
}

export function buildHill(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const x0 = 5.15, x1 = 12, z0 = -12, z1 = -4.65;
  const NX = 48, NZ = 54;
  const grassTex = T.texGrass();
  const rng = mulberry32(201);

  // ---- terrain mesh (grass with vertex colours) ----
  {
    const pos = [], uv = [], col = [], idx = [];
    const cA = new THREE.Color(0.98, 1.0, 0.84), cB = new THREE.Color(0.82, 0.94, 0.8), cC = new THREE.Color(1.04, 1.02, 0.88);
    const rock = new THREE.Color(0.82, 0.86, 0.84), earth = new THREE.Color(0.95, 0.9, 0.78);
    const tmp = new THREE.Color();
    for (let iz = 0; iz <= NZ; iz++) for (let ix = 0; ix <= NX; ix++) {
      const x = lerp(x0, x1, ix / NX), z = lerp(z0, z1, iz / NZ);
      const h = hillHeight(x, z);
      pos.push(x, h > 0.015 ? h : -0.16, z);
      uv.push(x * 0.24, z * 0.24);
      const r = rng();
      tmp.copy(cA).lerp(r < 0.5 ? cB : cC, r * 0.65);
      if (h < 0.22) tmp.lerp(rock, smoothstep(0.22, 0.03, h) * 0.8);
      else if (r > 0.86) tmp.lerp(earth, 0.2);
      col.push(tmp.r, tmp.g, tmp.b);
    }
    for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) {
      const a = iz * (NX + 1) + ix, b = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mat = toon(0xffffff, { map: grassTex, vertexColors: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true; mesh.castShadow = true;
    g.add(mesh);
  }

  // ---- cross-section walls at base boundary (east x=12 & north z=-12) ----
  {
    const earthTex = T.texEarth();
    const buildStrip = (pts) => {
      const pos = [], uv = [], idx = [];
      let acc = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x, z, top] = pts[i];
        if (i > 0) acc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
        const ty = Math.max(top, 0.02);
        pos.push(x, -1.7, z, x, ty, z);
        uv.push(acc / 2.3, 0, acc / 2.3, (ty + 1.7) / 2.3);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, c, b, d);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: 0xffffff, map: earthTex, gradientMap: toon(0xffffff).gradientMap, side: THREE.DoubleSide }));
      m.receiveShadow = true;
      g.add(m);
    };
    const eastPts = [], northPts = [];
    for (let i = 0; i <= 34; i++) {
      const z = lerp(-12, -4.65, i / 34);
      eastPts.push([12, z, hillHeight(12, z) - 0.02]);
    }
    for (let i = 0; i <= 34; i++) {
      const x = lerp(x0, 12, i / 34);
      northPts.push([x, -12, hillHeight(x, -12) - 0.02]);
    }
    buildStrip(eastPts);
    buildStrip(northPts);
  }

  // ---- low stone revetment along the basin-facing foot ----
  {
    const stone = toon(0xbcc7c3);
    const stoneCap = toon(0xd6ddd8);
    const N = 10;
    for (let i = 0; i < N; i++) {
      const a = lerp(1.58, 3.16, i / (N - 1));
      const x = 9.2 + Math.cos(a) * 3.96, z = -8.6 + Math.sin(a) * 3.76;
      if (x > 11.55) continue;
      const tx = -Math.sin(a), tz = Math.cos(a);
      const ry = Math.atan2(-tz, tx);
      const topY = 0.30 + 0.06 * Math.sin(i * 1.3);
      box(g, 0.84, 0.72, 0.3, stone, x, topY - 0.36, z, { ry });
      box(g, 0.88, 0.06, 0.36, stoneCap, x, topY + 0.03, z, { ry });
    }
  }

  // ---- houses on terraced pads that hug the slope ----
  const tileTex = T.texRoofTiles();
  const roofMat = toon(0xffffff, { map: tileTex });
  const wallA = toon(0xffffff, { map: T.texPlaster([240, 236, 222], 301, 0.6) });
  const wallB = toon(0xffffff, { map: T.texWood([150, 118, 88], [104, 80, 58], 302, 6) });
  const darkWood = toon(0x6f5741);
  const winMat = toon(0x3f6674);
  const winLit = toon(0xffe9b0, { emissive: 0xffd884, emissiveIntensity: 0.42 });
  const padMat = toon(0xbac4bc), padCap = toon(0xd2d9d3);

  const house = (x, z, ry, w = 1.9, d = 1.5, h = 1.12, opts = {}) => {
    const baseH = hillHeight(x, z);
    const padTop = baseH + 0.07;
    let minH = baseH;
    for (const [lx, lz] of [[-w / 2 - 0.15, -d / 2 - 0.15], [w / 2 + 0.15, -d / 2 - 0.15], [-w / 2 - 0.15, d / 2 + 0.15], [w / 2 + 0.15, d / 2 + 0.15], [0, 0]]) {
      const wx = x + lx * Math.cos(ry) + lz * Math.sin(ry);
      const wz = z - lx * Math.sin(ry) + lz * Math.cos(ry);
      minH = Math.min(minH, hillHeight(wx, wz));
    }
    const padH = 0.36;
    const hg = grp(g, x, padTop, z, ry);
    box(hg, w + 0.3, padH, d + 0.3, padMat, 0, -padH / 2 + 0.02, 0);
    box(hg, w + 0.36, 0.07, d + 0.36, padCap, 0, 0.0, 0);
    const yb = 0.035;
    // walls
    box(hg, w, h, d, opts.wood ? wallB : wallA, 0, yb + h / 2, 0);
    box(hg, w + 0.02, 0.26, d + 0.02, darkWood, 0, yb + 0.14, 0);
    // gable roof (ridge along local X)
    const rh = 0.6, over = 0.22;
    const half = Math.hypot(d / 2 + over, rh);
    const ang = Math.atan2(rh, d / 2 + over);
    for (const s of [-1, 1]) {
      box(hg, w + over * 2, 0.07, half + 0.05, roofMat, 0, yb + h + rh / 2 + 0.02, s * (d / 4 + over / 2), { rx: s * ang });
    }
    box(hg, w + over * 2 + 0.06, 0.1, 0.13, toon(0x49666e), 0, yb + h + rh + 0.02, 0);
    // gable triangles
    for (const sx of [-1, 1]) {
      const tri = new THREE.Shape();
      tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rh); tri.closePath();
      const geo = new THREE.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: false });
      const m = new THREE.Mesh(geo, opts.wood ? wallB : wallA);
      m.rotation.y = sx * Math.PI / 2; m.position.set(sx * (w / 2 - 0.02), yb + h, 0);
      m.castShadow = true; m.receiveShadow = true; hg.add(m);
    }
    // windows & door on harbor-facing side (local +Z)
    const face = d / 2 + 0.011;
    box(hg, 0.42, 0.48, 0.03, opts.lit ? winLit : winMat, -w * 0.24, yb + h * 0.55, face);
    box(hg, 0.46, 0.05, 0.06, darkWood, -w * 0.24, yb + h * 0.55 - 0.23, face + 0.015);
    box(hg, 0.26, 0.56, 0.03, toon(0x5e5445), w * 0.22, yb + 0.33, face);
    box(hg, 0.44, 0.05, 0.18, toon(0x567c84), w * 0.22, yb + 0.72, face + 0.07, { rx: 0.25 });
    // side window on local +X
    box(hg, 0.03, 0.38, 0.46, winMat, w / 2 + 0.011, yb + h * 0.55, 0);
    if (opts.tv) {
      cyl(hg, 0.012, 0.012, 0.72, 5, toon(0x3a4a50), w * 0.3, yb + h + rh + 0.35, 0.1, { cast: false });
      box(hg, 0.32, 0.02, 0.02, toon(0x3a4a50), w * 0.3, yb + h + rh + 0.65, 0.1, { cast: false });
    }
    return hg;
  };
  house(7.15, -6.55, 0.55, 1.8, 1.45, 1.08, { tv: true });
  house(9.35, -6.35, 0.22, 2.0, 1.5, 1.15, { wood: true, lit: true, tv: true });
  house(10.15, -9.75, -0.45, 1.8, 1.4, 1.1, { lit: true });
  house(7.85, -10.15, 0.95, 1.5, 1.25, 0.98, { wood: true });

  // stepping-stone path from the foot up toward the houses
  const pathPts = [[6.35, -5.2], [6.6, -5.7], [6.95, -6.1], [7.35, -6.25], [7.7, -5.85], [8.05, -5.6], [8.4, -5.8], [8.7, -6.05]];
  for (const [px, pz] of pathPts) {
    const h = hillHeight(px, pz);
    box(g, 0.4, 0.07, 0.28, toon(0xcbd1ca), px, h + 0.025, pz, { ry: rng() * 3, rx: (rng() - 0.5) * 0.1, rz: (rng() - 0.5) * 0.1 });
  }

  // ---- trees ----
  ctx.swayTrees = [];
  const trunkMat = toon(0x7a5b40);
  const treeMats = [toon(0x63b56c), toon(0x52a268), toon(0x7bc87a), toon(0x6cba72)];
  const icoGeoHi = new THREE.IcosahedronGeometry(1, 1);

  const tree = (x, z, scale = 1, kind = 0, seed = 1) => {
    const h = hillHeight(x, z);
    const tg = grp(g, x, Math.max(0.04, h) + 0.02, z, seed * 1.3);
    const r = mulberry32(seed * 97 + 5);
    const trunkH = (kind === 1 ? 0.95 : 0.8) * scale;
    cyl(tg, 0.055 * scale, 0.095 * scale, trunkH, 7, trunkMat, 0, trunkH / 2, 0);
    const crown = grp(tg, 0, trunkH * 0.95, 0);
    if (kind === 1) {
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry((0.5 - i * 0.11) * scale, 0.6 * scale, 9), treeMats[(seed + i) % treeMats.length]);
        cone.position.y = (0.28 + i * 0.38) * scale;
        cone.castShadow = true; cone.receiveShadow = true;
        crown.add(cone);
      }
    } else {
      const blobs = [[0, 0.33, 0, 0.48], [0.27, 0.18, 0.1, 0.34], [-0.25, 0.19, -0.1, 0.36], [0.04, 0.57, -0.05, 0.32], [-0.08, 0.14, 0.26, 0.28]];
      for (let i = 0; i < blobs.length; i++) {
        const [bx, by, bz, br] = blobs[i];
        const mesh = new THREE.Mesh(icoGeoHi, treeMats[(seed + i) % treeMats.length]);
        const rr = br * scale * (0.9 + r() * 0.25);
        mesh.scale.set(rr, rr * (0.82 + r() * 0.2), rr);
        mesh.position.set(bx * scale + (r() - 0.5) * 0.07, by * scale + (r() - 0.5) * 0.05, bz * scale + (r() - 0.5) * 0.07);
        mesh.rotation.set(r() * 3, r() * 3, r() * 3);
        mesh.castShadow = true; mesh.receiveShadow = true;
        crown.add(mesh);
      }
    }
    ctx.swayTrees.push({ crown, phase: seed * 1.7, baseRotX: 0, baseRotZ: 0, x, z, scale });
    return tg;
  };
  tree(6.15, -5.55, 0.72, 0, 2);
  tree(6.1, -8.6, 0.92, 0, 1);
  tree(6.2, -10.5, 0.74, 1, 9);
  tree(8.05, -8.5, 0.78, 1, 3);
  tree(8.75, -7.75, 0.66, 0, 4);
  tree(8.6, -11.25, 0.9, 1, 5);
  tree(11.1, -7.35, 0.9, 0, 6);
  tree(11.15, -10.85, 0.86, 0, 7);
  tree(10.35, -11.5, 0.6, 1, 8);
  tree(7.0, -11.55, 0.62, 0, 10);
  tree(11.3, -5.75, 0.7, 0, 11);

  // low shrubs tucking house pads into the slope
  for (const [sx, sz, sr] of [[6.1, -6.9, 0.3], [6.25, -6.0, 0.24], [8.3, -6.0, 0.3], [10.35, -6.55, 0.26], [9.25, -7.15, 0.3], [11.0, -9.35, 0.28], [9.25, -10.35, 0.26], [7.0, -9.55, 0.3], [8.6, -10.6, 0.22], [10.65, -10.55, 0.3]]) {
    const hh = hillHeight(sx, sz);
    if (hh < 0.1) continue;
    const sg = sphere(g, sr, toon(0x6cba72), sx, hh + sr * 0.45, sz, { ws: 8, hs: 6, sy: 0.7 });
    sg.rotation.y = sx * 2.1;
  }
  // shore rocks near hill foot
  for (let i = 0; i < 7; i++) {
    const a = 1.5 + i * 0.25;
    const x = 9.2 + Math.cos(a) * 4.12, z = -8.6 + Math.sin(a) * 3.9;
    if (x < 5.4 || x > 11.8) continue;
    sphere(g, 0.16 + rng() * 0.13, toon(0x9aa7a2), x, 0.02, z, { ws: 7, hs: 5, sy: 0.55 });
  }
  return g;
}

// ============================================================ underwater bed & relics
export function buildSeabed(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const rng = mulberry32(401);
  // heightfield y≈-1.32 with ripples
  {
    const x0 = -4, x1 = 12, z0 = -12, z1 = 5, NX = 40, NZ = 42;
    const pos = [], uv = [], idx = [];
    const hf = (x, z) => -1.34 + 0.05 * Math.sin(x * 0.9 + z * 0.4) + 0.04 * Math.cos(z * 1.1 - x * 0.3) + 0.03 * Math.sin(x * 2.3 + 1.0) * Math.cos(z * 1.9);
    for (let iz = 0; iz <= NZ; iz++) for (let ix = 0; ix <= NX; ix++) {
      const x = lerp(x0, x1, ix / NX), z = lerp(z0, z1, iz / NZ);
      pos.push(x, hf(x, z), z);
      uv.push(x * 0.25, z * 0.25);
    }
    for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) {
      const a = iz * (NX + 1) + ix, b = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mat = toon(0xffffff, { map: T.texSeabed() });
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m);
    ctx.seaFloorY = (x, z) => hf(x, z);
  }
  const floorY = ctx.seaFloorY;

  // scattered rocks
  const rockMat = toon(0x8a9c98);
  const rockGeo = new THREE.IcosahedronGeometry(1, 1);
  const rocksPos = [[-1.2, -2.6], [2.4, 1.2], [5.2, -3.6], [8.6, 2.6], [10.6, -1.8], [3.2, -9.0], [-2.6, 3.4], [7.4, -9.6], [0.4, -7.2], [9.4, -3.4], [4.4, 3.6], [-0.4, 1.6], [6.6, -6.2], [10.9, 1.2], [-2.9, -8.2]];
  for (let i = 0; i < rocksPos.length; i++) {
    const [x, z] = rocksPos[i];
    const s = 0.12 + rng() * 0.2;
    const m = new THREE.Mesh(rockGeo, rockMat);
    m.position.set(x, floorY(x, z) + s * 0.35, z);
    m.scale.set(s * (0.8 + rng() * 0.6), s * (0.5 + rng() * 0.3), s * (0.8 + rng() * 0.4));
    m.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  // pebble clusters
  for (let i = 0; i < 22; i++) {
    const x = -3.2 + rng() * 14.4, z = -10.5 + rng() * 14.5;
    const s = 0.04 + rng() * 0.06;
    sphere(g, s, toon([0x9faaa2, 0xb8beb0, 0x7e9088][(rng() * 3) | 0]), x, floorY(x, z) + s * 0.4, z, { ws: 6, hs: 4, sy: 0.55, cast: false });
  }

  // ---- old tires ----
  const tireMat = toon(0x3b4448);
  const addTire = (x, y, z, rx, ry, rz, r = 0.34, tubeR = 0.13, mat = tireMat) => {
    const tg = grp(g, x, y, z);
    torus(tg, r, tubeR, mat, 0, 0, 0, { rx, ry, rz, rseg: 10, tseg: 20 });
    // groove ring
    const grooveMat = toon(0x2b3236);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      const b = box(tg, 0.05, 0.05, 0.06, grooveMat, Math.cos(a) * r, Math.sin(a) * r, 0, { rz: a + Math.PI / 2, cast: false });
    }
    return tg;
  };
  addTire(4.9, floorY(4.9, -2.4) + 0.15, -2.4, Math.PI / 2, 0.2, 0.4, 0.36, 0.14);
  addTire(-3.35, floorY(-3.35, 2.6) + 0.28, 2.6, 0.25, 0.3, 1.2, 0.33, 0.13);
  addTire(8.9, floorY(8.9, 1.0) + 0.14, 1.0, Math.PI / 2 - 0.15, 0.8, 0.1, 0.3, 0.12);

  // ---- anchor + chain on the seabed ----
  {
    const an = grp(g, 0.4, floorY(0.4, -5.6) + 0.06, -5.6, 0.5);
    const anchorMat = toon(0x5f6f73);
    // shank lying on the floor
    box(an, 0.95, 0.08, 0.09, anchorMat, 0, 0.06, 0);
    // flukes (curved arms)
    const armGeo = new THREE.TorusGeometry(0.26, 0.055, 6, 12, Math.PI * 0.9);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, anchorMat);
      arm.position.set(-0.52, 0.1, s * 0.06);
      arm.rotation.set(Math.PI / 2, 0, s > 0 ? 0.3 : -0.3 + Math.PI * 0.1);
      arm.castShadow = true; an.add(arm);
    }
    // ring at crown end
    torus(an, 0.09, 0.028, anchorMat, 0.52, 0.09, 0, { rx: Math.PI / 2 });
    // chain from quay wall anchor point to anchor ring
    const chainMat = toon(0x6a7276);
    const start = V(-3.9, -0.9, -5.2), end = V(0.95, floorY(0.9, -5.5) + 0.08, -5.5);
    const N = 26;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = V(lerp(start.x, end.x, t), lerp(start.y, end.y, t) - Math.sin(t * Math.PI) * 0.12, lerp(start.z, end.z, t));
      const link = torus(g, 0.055, 0.018, chainMat, p.x, p.y, p.z, { rx: Math.PI / 2, ry: i % 2 ? Math.PI / 2 : 0, rz: i * 0.12, rseg: 5, tseg: 8, cast: false });
    }
  }

  // ---- small anchor block / mooring weight on seabed near breakwater ----
  {
    const x = 3.4, z = -8.0;
    box(g, 0.5, 0.26, 0.4, toon(0xb5bdb8), x, floorY(x, z) + 0.12, z, { ry: 0.6 });
    torus(g, 0.08, 0.025, toon(0x5c686c), x + 0.28, floorY(x, z) + 0.2, z, { rx: Math.PI / 2, ry: 0.4, cast: false });
  }

  return g;
}
