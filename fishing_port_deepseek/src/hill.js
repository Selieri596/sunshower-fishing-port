// The far-corner hillside village: grassy terrain, tiled-roof houses, a tiny shop,
// wind-swayed trees, hydrangeas, shoreline boulders and a stone lantern.
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, box, roundedBox, cyl, sphere, torus, tube, plane, grp, sprite,
  canvasTex, roundRectPath, FONT, repeatTex, mulberry32, clamp, lerp, smoothstep, TAU,
} from './core.js';
import * as T from './textures.js';
import { LAYOUT } from './layout.js';

const HX = LAYOUT.hill.x0;
const HZ = LAYOUT.hill.z1;

export function terrainH(x, z) {
  const d = Math.min(x - HX, HZ - z);
  if (d <= 0) return -0.46;
  const shore = smoothstep(0, 1.55, d);
  const rise = smoothstep(0.7, 4.55, d);
  let h = -0.46 + shore * 1.12 + rise * 2.55;
  const bumps = Math.sin(x * 1.15 + z * 0.6) * 0.16 + Math.sin(z * 1.85 - x * 0.55) * 0.12 + Math.sin(x * 2.1 + z * 1.7) * 0.06;
  h += bumps * smoothstep(0.3, 1.8, d) * (0.55 + 0.65 * rise);
  h += 0.32 * smoothstep(8.8, 12, x) * smoothstep(-10.5, -7, z);
  return h;
}

function tri(parent, a, b, c, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeTerrain(scene, ctx) {
  const NX = 46, NZ = 68;
  const pos = [], uv = [], idx = [];
  for (let iz = 0; iz <= NZ; iz++) {
    const z = lerp(-12, HZ, iz / NZ);
    for (let ix = 0; ix <= NX; ix++) {
      const x = lerp(HX, 12, ix / NX);
      pos.push(x, terrainH(x, z) + 0.015, z);
      uv.push((x - HX) / 2.6, (z + 12) / 2.6);
    }
  }
  for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) {
    const a = iz * (NX + 1) + ix, b = a + 1, c = a + NX + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = toon(0xffffff, { map: T.texGrass(), grad: 'foliage' });
  const terrain = new THREE.Mesh(geo, mat);
  terrain.castShadow = true; terrain.receiveShadow = true;
  scene.add(terrain);

  // earth cut faces at the east and north outer edges of the base
  const earthTex = T.texEarth();
  function skirt(edge) {
    const p = [], u = [], ix = [];
    const count = edge === 'east' ? 60 : 40;
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      let x, z;
      if (edge === 'east') { x = 12; z = lerp(-12, HZ, f); } else { z = -12; x = lerp(HX, 12, f); }
      const top = terrainH(x, z) + 0.02;
      // two vertices: bottom at base bottom, top at terrain height
      if (edge === 'east') {
        p.push(12.004, LAYOUT.base.bottomY, z, 12.004, top, z);
        u.push(f * 3.2, 0, f * 3.2, 1);
      } else {
        p.push(x, LAYOUT.base.bottomY, -12.004, x, top, -12.004);
        u.push(f * 2.6, 0, f * 2.6, 1);
      }
      if (i < count) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, toon(0xffffff, { map: earthTex, side: THREE.DoubleSide, grad: 'soft' }));
    m.receiveShadow = true; m.castShadow = false; scene.add(m);
  }
  skirt('east'); skirt('north');

  // mossy cap stones on the cut rim
  for (let i = 0; i < 24; i++) {
    const z = lerp(-11.6, HZ + 0.4, i / 23);
    const x = 12.0;
    const y = terrainH(x, z);
    const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + (i % 3) * 0.045, 1), toon(i % 3 ? 0x79a166 : 0x8b9b77, { grad: 'foliage' }));
    g.position.set(12.02, y + 0.04, z); g.scale.set(0.7, 0.5, 1.3); g.castShadow = false; g.receiveShadow = true; scene.add(g);
  }
}

// ---------------------------------------------------------------- houses
function makeAwningTex() {
  return canvasTex(256, 128, (ctx, w, h) => {
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#f2e9d2' : '#3c878b'; ctx.fillRect(i * w / 8, 0, w / 8 + 1, h); }
    ctx.fillStyle = 'rgba(255,250,224,0.22)'; ctx.fillRect(0, 0, w, 16);
    for (let i = 0; i < 18; i++) { ctx.fillStyle = 'rgba(122,103,74,0.16)'; ctx.fillRect((i * 43) % w, (i * 29) % h, 7 + i % 7, 2 + i % 3); }
  }, { name: 'awning-stripes' });
}

function buildHouse(scene, ctx, cfg) {
  const {
    x, z, ry = 0, w = 2.2, d = 1.9, wallH = 1.45, roofH = 0.9, ridgeAlongZ = false,
    wallTint = '#efecdd', woodTone = '#a27f58', roofSeed = 1, roofBase = '#55777b',
    front = 'window', seed = 1, shop = false, name = '', scale = 1,
  } = cfg;
  const rng = mulberry32(seed * 31 + 7);
  // base height = highest corner, so the house sits into the slope
  const c = Math.cos(ry), s = Math.sin(ry);
  let baseY = -99;
  for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, 0]]) {
    const wx = x + lx * c + lz * s, wz = z - lx * s + lz * c;
    baseY = Math.max(baseY, terrainH(wx, wz));
  }
  baseY += 0.1;
  const g = grp(scene, x, baseY, z, ry);
  const wallMap = T.texPlaster(wallTint, 0.55, seed * 7 + 3);
  const wallMat = toon(0xffffff, { map: wallMap, grad: 'soft' });
  const gableMat = toon(0xffffff, { map: wallMap, grad: 'soft', side: THREE.DoubleSide });
  const woodMap = T.texWoodPlanks(seed * 5 + 11, woodTone, '#6e5438');
  const woodMat = toon(0xffffff, { map: woodMap, grad: 'soft' });
  const darkWood = toon(0x5f4835, { grad: 'standard' });
  const roofMat = toon(0xffffff, { map: repeatTex(T.texRoofTiles(roofSeed, roofBase), 2.6, 1.8), grad: 'soft' });
  const ridgeMat = toon(0x2f4f57, { grad: 'standard' });
  const trimMat = toon(0x3f696d, { grad: 'standard' });
  const stoneMat = toon(0xa9b0a1, { grad: 'soft' });
  const warmBasic = basic(0xffffff, { map: T.texWindow(true, seed + 3) });
  const coolBasic = toon(0xffffff, { map: T.texWindow(false, seed + 4), grad: 'soft', emissive: 0x7ca6a8, emissiveIntensity: 0.15 });

  // foundation: goes down into the hill until it finds support
  const foundH = 2.4;
  box(g, w + 0.3, foundH, d + 0.3, stoneMat, 0, -foundH / 2 + 0.03, 0, { cast: false });
  for (let i = 0; i < 12; i++) {
    const fx = (rng() - 0.5) * (w + 0.2), fz = (rng() > 0.5 ? 1 : -1) * (d / 2 + 0.16);
    const m = sphere(g, 0.1 + rng() * 0.14, toon(rng() > 0.5 ? 0x758b70 : 0xb7b7a4, { grad: 'foliage' }), fx, -0.2 - rng() * 0.7, fz, { ws: 7, hs: 5, cast: false, sy: 0.6 });
    m.rotation.z = rng() * 2;
  }

  // main walls & lower timbered band
  box(g, w, wallH, d, wallMat, 0, wallH / 2, 0);
  box(g, w + 0.025, 0.53, d + 0.025, woodMat, 0, 0.265, 0);
  box(g, w + 0.07, 0.09, d + 0.07, darkWood, 0, 0.56, 0);
  // corner timbers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(g, 0.09, wallH, 0.09, darkWood, sx * (w / 2 - 0.015), wallH / 2, sz * (d / 2 - 0.015), { cast: false });
  }
  // eave beam
  box(g, w + 0.26, 0.1, d + 0.26, darkWood, 0, wallH - 0.055, 0);

  // ----- roof
  const over = 0.3;
  if (ridgeAlongZ) {
    const hs = w / 2 + over, rise = roofH, slopeLen = Math.hypot(hs, rise), ang = Math.atan2(rise, hs);
    const ry0 = wallH;
    box(g, slopeLen, 0.1, d + 0.44, roofMat, hs / 2, ry0 + rise - rise / 2, 0, { rz: -ang });
    box(g, slopeLen, 0.1, d + 0.44, roofMat, -hs / 2, ry0 + rise - rise / 2, 0, { rz: ang });
    // ridge cap
    box(g, 0.14, 0.11, d + 0.52, ridgeMat, 0, ry0 + rise + 0.035, 0);
    for (const zz of [-d / 2 + 0.1, 0, d / 2 - 0.1]) {
      box(g, 0.22, 0.08, 0.16, ridgeMat, 0, ry0 + rise + 0.1, zz, { cast: false });
      sphere(g, 0.065, toon(0xc8b581, { grad: 'soft' }), 0, ry0 + rise + 0.16, zz, { ws: 7, hs: 5, cast: false });
    }
    // gable wall triangles
    for (const zz of [d / 2 + 0.004, -d / 2 - 0.004]) {
      tri(g, [-w / 2, wallH, zz], [w / 2, wallH, zz], [0, wallH + rise, zz], gableMat);
      // little gable vent/window on the front
      if (zz > 0) {
        box(g, 0.36, 0.44, 0.05, darkWood, 0, wallH + rise * 0.38, zz + 0.01, { cast: false });
        plane(g, 0.26, 0.32, warmBasic, 0, wallH + rise * 0.39, zz + 0.04);
        box(g, 0.035, 0.36, 0.04, darkWood, 0, wallH + rise * 0.39, zz + 0.06, { cast: false });
        box(g, 0.3, 0.035, 0.04, darkWood, 0, wallH + rise * 0.39, zz + 0.06, { cast: false });
      }
    }
  } else {
    const hs = d / 2 + over, rise = roofH, slopeLen = Math.hypot(hs, rise), ang = Math.atan2(rise, hs);
    const ry0 = wallH;
    box(g, w + 0.48, 0.1, slopeLen, roofMat, 0, ry0 + rise - rise / 2, hs / 2, { rx: ang });
    box(g, w + 0.48, 0.1, slopeLen, roofMat, 0, ry0 + rise - rise / 2, -hs / 2, { rx: -ang });
    box(g, w + 0.56, 0.11, 0.14, ridgeMat, 0, ry0 + rise + 0.035, 0);
    for (const xx of [-w / 2 + 0.1, 0, w / 2 - 0.1]) {
      box(g, 0.17, 0.08, 0.2, ridgeMat, xx, ry0 + rise + 0.1, 0, { cast: false });
      sphere(g, 0.065, toon(0xc8b581, { grad: 'soft' }), xx, ry0 + rise + 0.16, 0, { ws: 7, hs: 5, cast: false });
    }
    for (const xx of [w / 2 + 0.004, -w / 2 - 0.004]) {
      tri(g, [xx, wallH, -d / 2], [xx, wallH, d / 2], [xx, wallH + rise, 0], gableMat);
    }
  }

  // ----- front facade (local +Z)
  const fz = d / 2 + 0.035;
  const addWindow = (wx, wy, ww, wh, lit = true, frameCol = darkWood) => {
    box(g, ww + 0.14, wh + 0.14, 0.075, frameCol, wx, wy, fz - 0.02, { cast: false });
    plane(g, ww, wh, lit ? warmBasic : coolBasic, wx, wy, fz + 0.025);
    box(g, 0.035, wh, 0.04, frameCol, wx, wy, fz + 0.052, { cast: false });
    box(g, ww, 0.035, 0.04, frameCol, wx, wy, fz + 0.052, { cast: false });
    // sill
    box(g, ww + 0.2, 0.055, 0.12, frameCol, wx, wy - wh / 2 - 0.085, fz + 0.01);
    // little flower box
    if (lit && wy > wallH * 0.5) {
      box(g, ww * 0.86, 0.1, 0.13, toon(0x8a6747, { grad: 'soft' }), wx, wy - wh / 2 - 0.17, fz + 0.09);
      for (let k = 0; k < 5; k++) {
        const fx = wx - ww * 0.35 + k * ww * 0.175;
        sphere(g, 0.055, toon(k % 2 ? 0xe98b7c : 0xf3d37c, { grad: 'soft' }), fx, wy - wh / 2 - 0.08, fz + 0.11, { ws: 6, hs: 4, cast: false });
        sphere(g, 0.04, toon(0x66a56a, { grad: 'foliage' }), fx + 0.035, wy - wh / 2 - 0.105, fz + 0.11, { ws: 5, hs: 4, cast: false });
      }
    }
  };
  const addDoor = (dx, withAwning) => {
    const dw = 0.52, dh = 1.02;
    box(g, dw + 0.12, dh + 0.08, 0.06, darkWood, dx, dh / 2 + 0.03, fz - 0.02, { cast: false });
    box(g, dw, dh, 0.05, toon(0x35646a, { grad: 'standard' }), dx, dh / 2 + 0.03, fz + 0.012);
    // glass upper panel
    plane(g, dw - 0.15, dh * 0.42, basic(0xffe9b6), dx, dh * 0.65, fz + 0.042);
    box(g, 0.035, dh * 0.55, 0.045, darkWood, dx, dh * 0.55, fz + 0.065, { cast: false });
    sphere(g, 0.035, toon(0xddb96d, { grad: 'soft' }), dx + 0.14, dh * 0.48, fz + 0.062, { ws: 6, hs: 5, cast: false });
    // step
    box(g, dw + 0.35, 0.11, 0.36, stoneMat, dx, 0.03, fz + 0.18);
    box(g, dw + 0.44, 0.07, 0.2, stoneMat, dx, -0.05, fz + 0.42, { cast: false });
  };

  if (shop) {
    // ----- little shopfront: awning, sliding door, display window and sign
    addWindow(-w * 0.23, 1.02, 0.94, 0.58, true);
    addDoor(w * 0.27, true);
    // striped cloth awning, tilted out
    const awMat = toon(0xffffff, { map: makeAwningTex(), grad: 'soft', side: THREE.DoubleSide });
    const aw = plane(g, 1.75, 0.62, awMat, 0.05, 1.44, fz + 0.37, { rx: -0.5 });
    aw.castShadow = true; aw.receiveShadow = false;
    for (const ax of [-0.82, 0.92]) box(g, 0.04, 0.04, 0.58, darkWood, ax, 1.44, fz + 0.26, { rx: -0.5, cast: false });
    // scalloped valance
    for (let i = 0; i < 8; i++) {
      const vx = -0.82 + i * 0.25;
      box(g, 0.23, 0.13, 0.025, toon(i % 2 ? 0xf0e6ce : 0x3c878b, { grad: 'soft' }), vx, 1.16, fz + 0.54, { cast: false });
    }
    // hanging shop sign, slightly askew
    const sg = grp(g, -0.06, 1.94, fz + 0.16);
    sg.rotation.z = -0.035;
    box(sg, 1.52, 0.49, 0.07, darkWood, 0, 0, 0);
    plane(sg, 1.42, 0.4, toon(0xffffff, { map: T.texShopSign(), grad: 'soft' }), 0, 0, 0.042);
    for (const hx of [-0.58, 0.58]) cyl(sg, 0.012, 0.012, 0.16, 5, toon(0x3b3a31, { grad: 'deep' }), hx, 0.3, 0);
    // a bench and a potted hydrangea by the door
    box(g, 0.64, 0.06, 0.28, woodMat, -0.07, 0.35, fz + 0.72);
    for (const bx of [-0.34, 0.28]) { box(g, 0.06, 0.31, 0.05, darkWood, bx, 0.18, fz + 0.68, { cast: false }); box(g, 0.06, 0.31, 0.05, darkWood, bx, 0.18, fz + 0.9, { cast: false }); }
    box(g, 0.06, 0.36, 0.05, darkWood, 0.27, 0.57, fz + 0.88, { cast: false });
    cyl(g, 0.15, 0.11, 0.22, 12, toon(0xbc8e66, { grad: 'soft' }), 0.92, 0.12, fz + 0.62);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, rr = 0.12 + (i % 3) * 0.04;
      sphere(g, 0.11 + (i % 2) * 0.025, toon(i % 3 ? 0x8a8ec6 : 0xb3a4d4, { grad: 'foliage' }), 0.92 + Math.cos(a) * rr, 0.36 + (i % 3) * 0.07, fz + 0.62 + Math.sin(a) * rr * 0.6, { ws: 7, hs: 5, sy: 0.8, cast: false });
    }
    for (let i = 0; i < 14; i++) {
      const a = rng() * TAU, rr = 0.19 * rng();
      sphere(g, 0.06 + rng() * 0.035, toon(i % 2 ? 0x67a86b : 0x83bd78, { grad: 'foliage' }), 0.92 + Math.cos(a) * rr, 0.27 + rng() * 0.14, fz + 0.62 + Math.sin(a) * rr * 0.6, { ws: 7, hs: 5, sy: 0.55, cast: false });
    }
    // small produce crate & a bottle
    const cr = grp(g, 0.95, 0, fz + 0.35);
    cr.rotation.y = 0.15;
    box(cr, 0.42, 0.26, 0.3, toon(0xffffff, { map: T.texCrate('white', 41), grad: 'soft' }), 0, 0.14, 0);
    for (let i = 0; i < 5; i++) sphere(cr, 0.06, toon(i % 2 ? 0xec9e52 : 0xf2c25d, { grad: 'soft' }), -0.14 + i * 0.07, 0.28 + (i % 2) * 0.03, 0, { ws: 7, hs: 5, cast: false });
    // small red post box at the corner of the path
    const pb = grp(g, -0.97, 0.0, fz + 0.52);
    cyl(pb, 0.1, 0.115, 0.5, 10, toon(0xc45643, { grad: 'standard' }), 0, 0.3, 0);
    sphere(pb, 0.115, toon(0xc45643, { grad: 'standard' }), 0, 0.55, 0, { ws: 12, hs: 7, sy: 0.55 });
    box(pb, 0.17, 0.035, 0.02, toon(0x263b3e, { grad: 'deep' }), 0, 0.47, 0.113, { cast: false });
    box(pb, 0.045, 0.12, 0.045, toon(0x344b4f, { grad: 'standard' }), 0, 0.04, 0);
  } else {
    if (front === 'window') {
      addWindow(-w * 0.2, wallH * 0.62, 0.76, 0.64, true);
      addWindow(w * 0.27, wallH * 0.62, 0.46, 0.58, seed % 2 === 0);
      addDoor(-w * 0.33, false);
    } else if (front === 'door') {
      addDoor(-w * 0.19, false);
      addWindow(w * 0.24, wallH * 0.62, 0.68, 0.62, true);
    } else {
      addWindow(-w * 0.25, wallH * 0.62, 0.58, 0.6, true);
      addWindow(w * 0.22, wallH * 0.62, 0.58, 0.6, true);
    }
    // tiny entrance canopy over a door
    if (front !== 'windows') {
      const cx = front === 'window' ? -w * 0.33 : -w * 0.19;
      box(g, 0.78, 0.06, 0.38, roofMat, cx, 1.16, fz + 0.18, { rx: 0.22 });
    }
    // side window on the east wall
    plane(g, 0.43, 0.45, warmBasic, w / 2 + 0.035, wallH * 0.63, -d * 0.16, { ry: Math.PI / 2 });
    box(g, 0.055, 0.55, 0.55, darkWood, w / 2 + 0.01, wallH * 0.63, -d * 0.16, { cast: false });
    // small wooden balcony / flower shelf
    box(g, 0.42, 0.055, 0.44, darkWood, w / 2 + 0.12, wallH * 0.38, d * 0.16, { cast: false });
    for (let k = 0; k < 4; k++) {
      sphere(g, 0.075, toon(k % 2 ? 0xe27f75 : 0xf0cc75, { grad: 'soft' }), w / 2 + 0.1, wallH * 0.38 + 0.105, d * 0.16 - 0.14 + k * 0.09, { ws: 6, hs: 4, cast: false });
      sphere(g, 0.05, toon(0x6da96b, { grad: 'foliage' }), w / 2 + 0.1, wallH * 0.38 + 0.07, d * 0.16 - 0.11 + k * 0.08, { ws: 6, hs: 4, cast: false });
    }
  }

  // chimney
  if (cfg.chimney !== false) {
    const ch = grp(g, w * 0.26, wallH + roofH * 0.52, -d * 0.23);
    box(ch, 0.25, 0.78, 0.25, toon(0x9d6b53, { grad: 'soft' }), 0, 0.25, 0);
    box(ch, 0.33, 0.08, 0.33, darkWood, 0, 0.67, 0);
    box(ch, 0.14, 0.12, 0.14, darkWood, 0, 0.77, 0, { cast: false });
  }

  // base stone retaining wall segment under the front, to ground the house on the slope
  box(g, w + 0.4, 0.38, d + 0.4, stoneMat, 0, -0.22, 0, { cast: false });
  for (let i = 0; i < 14; i++) {
    const fx = -w / 2 - 0.1 + rng() * (w + 0.2);
    sphere(g, 0.17 + rng() * 0.15, toon(rng() > 0.5 ? 0x8b9a85 : 0xb6b8a5, { grad: 'soft' }), fx, -0.13 - rng() * 0.32, d / 2 + 0.21, { ws: 7, hs: 5, cast: false });
    if (rng() > 0.4) sphere(g, 0.12, toon(0x699a66, { grad: 'foliage' }), fx + 0.12, -0.12 - rng() * 0.25, d / 2 + 0.25, { ws: 6, hs: 4, cast: false, sy: 0.55 });
  }

  return { group: g, baseY, frontZ: fz };
}

// ---------------------------------------------------------------- vegetation & props
function makeBroadleaf(scene, ctx, x, z, scale, seed, kind = 'round') {
  const rng = mulberry32(seed);
  const baseY = terrainH(x, z);
  const g = grp(scene, x, baseY, z);
  const trunkH = (1.05 + rng() * 0.35) * scale;
  const trunkMat = toon(0x80694e, { grad: 'soft' });
  const trunk = cyl(g, 0.06 * scale, 0.105 * scale, trunkH, 7, trunkMat, 0, trunkH / 2, 0, { cast: true });
  // two little leaning branches
  for (let i = 0; i < 2; i++) {
    const ang = rng() * TAU;
    cyl(g, 0.025 * scale, 0.04 * scale, trunkH * 0.6, 5, trunkMat, Math.cos(ang) * 0.15 * scale, trunkH * 0.76, Math.sin(ang) * 0.15 * scale, { rz: 0.5 * Math.cos(ang), rx: 0.5 * Math.sin(ang) });
  }
  const crown = grp(g, 0, trunkH * 0.92, 0);
  const mats = [
    toon(0x64b36d, { grad: 'foliage' }), toon(0x4f9b62, { grad: 'foliage' }),
    toon(0x80c57d, { grad: 'foliage' }), toon(0x58a66d, { grad: 'foliage' }),
  ];
  if (kind === 'pine') {
    const mat = toon(0x3e7d64, { grad: 'foliage' });
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((0.62 - i * 0.13) * scale, 0.88 * scale, 9, 1, false), mat);
      cone.position.y = (0.18 + i * 0.46) * scale; cone.castShadow = true; cone.receiveShadow = true; crown.add(cone);
    }
    sphere(crown, 0.3 * scale, mat, 0, 0.9 * scale, 0, { ws: 8, hs: 6, sy: 0.8 });
  } else {
    const blobs = 6;
    for (let i = 0; i < blobs; i++) {
      const a = i / blobs * TAU + rng() * 0.4, rr = (i === 0 ? 0 : 0.32 + rng() * 0.22) * scale;
      const r = (i === 0 ? 0.5 : 0.32 + rng() * 0.18) * scale;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mats[i % mats.length]);
      m.position.set(Math.cos(a) * rr, (i === 0 ? 0.48 : 0.22 + rng() * 0.34) * scale, Math.sin(a) * rr * 0.72);
      m.scale.y = 0.86 + rng() * 0.15;
      m.castShadow = true; m.receiveShadow = true; crown.add(m);
    }
    // lighter sun-kissed tufts
    for (let i = 0; i < 3; i++) {
      const a = rng() * TAU, rr = 0.2 * scale;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19 * scale, 1), mats[2]);
      m.position.set(Math.cos(a) * rr, (0.56 + rng() * 0.25) * scale, Math.sin(a) * rr * 0.6); m.castShadow = false; crown.add(m);
    }
  }
  ctx.swayTrees = ctx.swayTrees || [];
  ctx.swayTrees.push({ crown, x, z, phase: rng() * TAU });
  return g;
}

function makeBush(scene, x, z, r, seed, colors = [0x68ad6b, 0x85c27f, 0x4d9563]) {
  const rng = mulberry32(seed);
  const y = terrainH(x, z);
  for (let i = 0; i < 5; i++) {
    const a = rng() * TAU, rr = rng() * r * 0.6;
    sphere(scene, r * (0.45 + rng() * 0.3), toon(colors[i % colors.length], { grad: 'foliage' }), x + Math.cos(a) * rr, y + r * 0.38 + rng() * 0.1, z + Math.sin(a) * rr, { ws: 8, hs: 6, sy: 0.72 });
  }
}

function makeHydrangea(scene, x, z, scale, seed) {
  const rng = mulberry32(seed);
  const y = terrainH(x, z);
  const g = grp(scene, x, y, z);
  for (let i = 0; i < 7; i++) {
    const a = rng() * TAU, rr = rng() * 0.3 * scale;
    sphere(g, 0.21 * scale * (0.7 + rng() * 0.4), toon(i % 3 === 0 ? 0x8a8ec8 : (i % 3 === 1 ? 0xaaa3d8 : 0x718cc1), { grad: 'foliage' }), Math.cos(a) * rr, 0.33 * scale + rng() * 0.16 * scale, Math.sin(a) * rr, { ws: 9, hs: 7, sy: 0.8 });
  }
  for (let i = 0; i < 16; i++) {
    const a = rng() * TAU, rr = 0.35 * scale * rng();
    sphere(g, 0.045 * scale, toon(i % 2 ? 0xf2e4b6 : 0xd6c4ef, { grad: 'bright' }), Math.cos(a) * rr, 0.5 * scale + rng() * 0.15 * scale, Math.sin(a) * rr, { ws: 5, hs: 4, cast: false });
  }
  for (let i = 0; i < 8; i++) {
    const a = rng() * TAU, rr = 0.3 * scale;
    sphere(g, 0.17 * scale, toon(0x5b9c67, { grad: 'foliage' }), Math.cos(a) * rr * 1.2, 0.16 * scale + rng() * 0.08, Math.sin(a) * rr, { ws: 8, hs: 5, sy: 0.5 });
  }
  return g;
}

function makeStoneLantern(scene, x, z, scale = 1) {
  const y = terrainH(x, z);
  const g = grp(scene, x, y, z);
  const stone = toon(0xa7b0a1, { grad: 'soft' });
  const stoneD = toon(0x7e9085, { grad: 'standard' });
  cyl(g, 0.18 * scale, 0.24 * scale, 0.14 * scale, 8, stoneD, 0, 0.07 * scale, 0);
  cyl(g, 0.095 * scale, 0.12 * scale, 0.62 * scale, 8, stone, 0, 0.42 * scale, 0);
  cyl(g, 0.2 * scale, 0.16 * scale, 0.12 * scale, 8, stone, 0, 0.78 * scale, 0);
  box(g, 0.28 * scale, 0.3 * scale, 0.28 * scale, stone, 0, 0.98 * scale, 0);
  plane(g, 0.17 * scale, 0.18 * scale, basic(0xffe4a2), 0, 0.98 * scale, 0.146 * scale);
  for (const sx of [-1, 1]) { box(g, 0.05 * scale, 0.3 * scale, 0.05 * scale, stoneD, sx * 0.13 * scale, 0.98 * scale, 0.145 * scale, { cast: false }); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 0.22 * scale, 8), stoneD);
  roof.position.y = 1.23 * scale; roof.castShadow = true; g.add(roof);
  sphere(g, 0.055 * scale, stoneD, 0, 1.36 * scale, 0, { ws: 7, hs: 5 });
  sprite(scene, 0xffda92, 0.55 * scale, x, y + 0.99 * scale, z + 0.2, 0.4, true);
  return g;
}

export function buildHill(scene, ctx) {
  makeTerrain(scene, ctx);
  ctx.swayTrees = ctx.swayTrees || [];

  // ----- the three hillside homes
  buildHouse(scene, ctx, {
    x: 10.22, z: -7.18, ry: -0.1, w: 2.48, d: 1.96, wallH: 1.46, roofH: 0.92, ridgeAlongZ: true,
    wallTint: '#f1eddc', roofSeed: 5, roofBase: '#55777b', shop: true, seed: 11,
  });
  buildHouse(scene, ctx, {
    x: 8.22, z: -9.65, ry: 0.2, w: 1.8, d: 1.72, wallH: 1.35, roofH: 0.82,
    wallTint: '#e9e6d2', roofSeed: 8, roofBase: '#476873', front: 'window', seed: 23,
  });
  buildHouse(scene, ctx, {
    x: 10.55, z: -10.55, ry: -0.25, w: 1.88, d: 1.68, wallH: 1.42, roofH: 0.86,
    wallTint: '#f2e9d5', roofSeed: 12, roofBase: '#5e7673', front: 'door', seed: 37,
  });

  // ----- trees & shrubs
  const trees = [
    [8.12, -6.45, 0.95, 'round', 101], [11.52, -6.3, 0.9, 'round', 102], [11.6, -8.95, 1.05, 'round', 103],
    [11.35, -11.25, 0.82, 'pine', 104], [8.05, -11.05, 0.98, 'round', 105], [9.45, -10.95, 0.8, 'round', 106],
    [7.8, -8.15, 0.82, 'round', 107], [9.25, -8.45, 0.82, 'pine', 108], [8.92, -11.35, 0.84, 'round', 109],
    [11.55, -10.0, 0.72, 'round', 110], [9.85, -5.9, 0.68, 'round', 111],
  ];
  for (const [tx, tz, sc, kind, seed] of trees) makeBroadleaf(scene, ctx, tx, tz, sc, seed, kind);

  // bushes and hydrangeas tuck the houses into the hill
  for (const [bx, bz, br, seed, cols] of [
    [9.05, -6.25, 0.38, 201, [0x6aad70, 0x84c181, 0x4c9560]], [11.1, -7.9, 0.36, 202, [0x72b374, 0x4f9961]],
    [8.0, -8.6, 0.42, 203, [0x65aa6b, 0x86c37d, 0x4a9460]], [9.35, -10.4, 0.36, 204, [0x6aad70, 0x82bd7c]],
    [11.2, -8.5, 0.34, 205, [0x5fa469, 0x8bc381]], [9.05, -5.45, 0.3, 206, [0x6eae6e, 0x8cc582]],
  ]) makeBush(scene, bx, bz, br, seed, cols);
  makeHydrangea(scene, 9.42, -6.38, 0.95, 301);
  makeHydrangea(scene, 11.35, -7.42, 0.8, 302);
  makeHydrangea(scene, 7.86, -7.45, 0.85, 303);
  makeHydrangea(scene, 9.4, -10.15, 0.75, 304);

  // ----- stone path up to the shop
  const pathPts = [[9.52, -4.78], [9.48, -5.22], [9.58, -5.66], [9.45, -6.08], [9.64, -6.46], [9.93, -6.72], [10.22, -6.9]];
  const pathMat = toon(0xc9cbb8, { grad: 'soft' });
  pathPts.forEach(([px, pz], i) => {
    const py = terrainH(px, pz);
    const m = roundedBox(scene, 0.58 - (i % 2) * 0.08, 0.075, 0.34, 0.04, pathMat, px, py + 0.045, pz, { ry: 0.25 + (i % 3 - 1) * 0.18, rx: -0.12 });
  });
  // little fence beside the path
  const fenceMat = toon(0x6c5943, { grad: 'soft' });
  for (const [fx, fz] of [[8.8, -5.35], [8.62, -5.95], [8.56, -6.55], [8.64, -7.15]]) {
    const fy = terrainH(fx, fz);
    cyl(scene, 0.03, 0.04, 0.62, 6, fenceMat, fx, fy + 0.3, fz);
    box(scene, 0.7, 0.045, 0.04, fenceMat, fx + 0.5, fy + 0.34, fz, { ry: 0.3, cast: false });
    box(scene, 0.7, 0.04, 0.04, fenceMat, fx + 0.48, fy + 0.56, fz, { ry: 0.3, cast: false });
  }
  makeStoneLantern(scene, 9.05, -5.6, 0.95);

  // ----- shoreline boulders
  const rng = mulberry32(901);
  const rockMats = [toon(0x98a69d, { grad: 'soft' }), toon(0x7f908b, { grad: 'standard' }), toon(0xb0b4a3, { grad: 'soft' })];
  const rocks = [
    [7.42, -4.12, 0.44], [7.92, -4.34, 0.34], [8.74, -4.38, 0.3], [9.48, -4.52, 0.25], [10.2, -4.45, 0.34],
    [11.05, -4.5, 0.42], [11.62, -4.82, 0.48], [11.76, -5.6, 0.36], [7.36, -5.2, 0.26], [7.33, -6.12, 0.32],
    [7.46, -7.42, 0.3], [7.38, -8.36, 0.24], [7.38, -9.8, 0.3], [7.58, -10.86, 0.28], [11.72, -6.5, 0.3],
  ];
  for (const [rx, rz, rs] of rocks) {
    const geo = new THREE.IcosahedronGeometry(rs * (0.82 + rng() * 0.36), 1);
    geo.scale(1.15, 0.72 + rng() * 0.32, 1.0 + rng() * 0.3);
    const m = new THREE.Mesh(geo, rockMats[(rng() * rockMats.length) | 0]);
    m.position.set(rx, Math.max(terrainH(rx, rz), -0.15) + rs * 0.36, rz);
    m.rotation.set(rng() * 0.7, rng() * TAU, rng() * 0.6);
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    if (rng() > 0.45) {
      const moss = sphere(scene, rs * (0.3 + rng() * 0.2), toon(0x75a36a, { grad: 'foliage' }), rx + 0.06, m.position.y + rs * 0.3, rz, { ws: 7, hs: 5, sy: 0.45, cast: false });
    }
  }
  // tiny pale wildflowers scattered on the meadow
  for (let i = 0; i < 60; i++) {
    const fx = 7.45 + rng() * 4.2, fz = -11.5 + rng() * 6.6;
    if (terrainH(fx, fz) < 0.35) continue;
    const col = [0xfff2bc, 0xf8d1d0, 0xe8e3b8][(rng() * 3) | 0];
    sphere(scene, 0.035, toon(col, { grad: 'bright' }), fx, terrainH(fx, fz) + 0.09 + rng() * 0.08, fz, { ws: 5, hs: 4, cast: false });
  }
}
