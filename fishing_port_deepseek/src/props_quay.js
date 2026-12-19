// Quay-side working furniture: bollards & ropes, ring-headed lamps & wires,
// fish crates, the drying frame & nets, windsock, winch, derrick, sign, and vending machine.
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, glassMat, glowMat, box, boxB, roundedBox, cyl, sphere, torus, tube, plane,
  grp, sprite, cable, addBeam, canvasTex, roundRectPath, FONT, repeatTex, mulberry32, clamp, lerp, smoothstep, TAU,
} from './core.js';
import * as T from './textures.js';
import { LAYOUT } from './layout.js';
import { windAt, windDirAt } from './sim.js';
import { terrainH } from './hill.js';
import { addFoamSprite } from './world.js';

const Y = LAYOUT.base.topY;
const UP = new THREE.Vector3(0, 1, 0);

export const BOLLARDS = [
  { id: 'b0', x: -2.55, z: 4.69 },
  { id: 'b1', x: 0.85, z: 4.69 },
  { id: 'b2', x: 6.62, z: 4.69 },
  { id: 'b3', x: 8.82, z: 4.69 },
  { id: 'b4', x: 11.43, z: 4.68 },
  { id: 'b5', x: -3.16, z: 2.92 },
  { id: 'b6', x: -3.16, z: 0.28 },
  { id: 'b7', x: -3.16, z: -2.36 },
  { id: 'b8', x: -3.16, z: -4.9 },
];

export const LAMPS = [
  { id: 'L0', x: -4.95, z: 5.16 },
  { id: 'L1', x: 0.76, z: 5.43 },
  { id: 'L2', x: 8.34, z: 5.33 },
  { id: 'L3', x: -4.24, z: -6.55 },
];

// ------------------------------------------------------------------ rope helpers
let _ropeTex, _ropeMat, _ropeWetMat;
export function ropeMaterial(wet = false) {
  if (!_ropeTex) {
    _ropeTex = canvasTex(64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#cc8d54'; ctx.fillRect(0, 0, w, h);
      for (let i = -h; i < w + h; i += 12) {
        ctx.strokeStyle = 'rgba(102,64,38,0.48)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
        ctx.strokeStyle = 'rgba(247,204,151,0.35)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(i + 3, 0); ctx.lineTo(i + 3 + h, h); ctx.stroke();
      }
      for (let i = 0; i < 20; i++) { ctx.fillStyle = 'rgba(93,62,38,0.16)'; ctx.fillRect((i * 29) % w, (i * 17) % h, 4, 2); }
    }, { wrap: true, name: 'rope' });
  }
  if (!_ropeMat) {
    _ropeMat = toon(0xffffff, { map: repeatTex(_ropeTex, 3.5, 1), grad: 'soft' });
    _ropeWetMat = toon(0x6f5e4b, { map: repeatTex(_ropeTex, 3.5, 1), grad: 'deep' });
  }
  return wet ? _ropeWetMat : _ropeMat;
}
function ropePath(parent, pts, radius = 0.035, wetAfter = 999) {
  const dry = pts.slice(0, Math.min(pts.length, wetAfter + 1));
  const wet = pts.slice(Math.max(0, wetAfter));
  if (dry.length > 1) tube(parent, dry, radius, ropeMaterial(false), { seg: Math.max(16, dry.length * 9), rseg: 5 });
  if (wet.length > 1) tube(parent, wet, radius * 0.97, ropeMaterial(true), { seg: Math.max(12, wet.length * 8), rseg: 5 });
}

// ------------------------------------------------------------------ bollards
export function buildBollards(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const iron = toon(0x263238, { grad: 'deep' });
  const ironHi = toon(0x3e545c, { grad: 'standard' });
  const ironSoft = toon(0x35484d, { grad: 'standard' });
  BOLLARDS.forEach((b, bi) => {
    const p = grp(g, b.x, Y, b.z);
    // cast base flange, waisted body, mushroom head
    cyl(p, 0.23, 0.28, 0.085, 18, ironSoft, 0, 0.043, 0);
    cyl(p, 0.168, 0.2, 0.29, 16, iron, 0, 0.22, 0);
    torus(p, 0.175, 0.022, ironHi, 0, 0.315, 0, { rx: Math.PI / 2, rseg: 6, tseg: 20 });
    cyl(p, 0.228, 0.17, 0.105, 18, ironSoft, 0, 0.41, 0);
    torus(p, 0.226, 0.03, iron, 0, 0.463, 0, { rx: Math.PI / 2, rseg: 6, tseg: 22 });
    sphere(p, 0.218, iron, 0, 0.5, 0, { ws: 18, hs: 10, sy: 0.47 });
    // little arc of daylight on the crown
    torus(p, 0.165, 0.012, ironHi, 0, 0.532, 0, { rx: Math.PI / 2 - 0.18, arc: Math.PI * 0.86, rz: 2.38, cast: false });
    // rust freckles near foot
    for (let k = 0; k < 4; k++) {
      const a = k * 1.8 + bi;
      sphere(p, 0.025 + (k % 2) * 0.012, toon(0x9e6648, { grad: 'standard' }), Math.cos(a) * 0.2, 0.07 + k * 0.018, Math.sin(a) * 0.2, { cast: false, ws: 6, hs: 4, sy: 0.6 });
    }
    // wrapped mooring rope
    const coilCount = [3, 4, 3, 3, 3, 3, 3, 3, 2][bi];
    for (let k = 0; k < coilCount; k++) {
      const r = 0.176 + (k % 2) * 0.015;
      torus(p, r, 0.039, ropeMaterial(false), 0, 0.275 + k * 0.058, 0, { rx: Math.PI / 2 + (k % 2 ? 0.055 : -0.03), ry: 0.25 * k, rz: 0.04 * k, rseg: 7, tseg: 22 });
    }
    // a short loose tail curling on the deck
    if (bi !== 3 && bi !== 7) {
      const tail = grp(p, 0.12, 0, 0.05);
      tail.rotation.y = 0.8 + bi * 0.61;
      torus(tail, 0.27, 0.036, ropeMaterial(false), 0.27, 0.04, 0.05, { rx: Math.PI / 2, rz: 0.3, rseg: 6, tseg: 22 });
      tube(tail, [[0.06, 0.08, 0.06], [0.2, 0.05, 0.12], [0.38, 0.04, 0.02], [0.45, 0.035, -0.12]], 0.036, ropeMaterial(false), { seg: 12, rseg: 5 });
    }
  });

  // ropes trailing from a few bollards over the quay lip into the basin
  ropePath(g, [[-2.5, 1.78, 4.66], [-2.45, 1.63, 4.38], [-2.4, 1.25, 4.09], [-2.36, 0.68, 3.94], [-2.38, 0.16, 3.87], [-2.44, -0.28, 3.84]], 0.043, 4);
  ropePath(g, [[11.47, 1.73, 4.61], [11.5, 1.62, 4.35], [11.56, 1.15, 4.07], [11.61, 0.42, 3.95], [11.64, -0.3, 3.89]], 0.038, 3);
  ropePath(g, [[-3.16, 1.71, -4.97], [-3.31, 1.58, -4.99], [-3.55, 1.56, -4.96], [-3.84, 1.12, -4.93], [-4.03, 0.43, -4.9], [-4.1, -0.24, -4.87]], 0.041, 3);
  ropePath(g, [[0.93, 1.7, 4.74], [1.06, 1.53, 4.82], [1.22, 1.46, 4.7], [1.38, 1.47, 4.46], [1.48, 1.42, 4.25]], 0.036, 9);

  // a wicker/straw fender ball tied by the platform
  sphere(g, 0.155, toon(0xcba56f, { grad: 'soft' }), 6.23, 1.83, 4.09, { ws: 12, hs: 8 });
  for (let k = 0; k < 3; k++) torus(g, 0.155, 0.012, ropeMaterial(false), 6.23, 1.83, 4.09, { ry: k * 1.0, rx: 0.5, rseg: 5, tseg: 18, cast: false });

  ctx.bollards = BOLLARDS;
}

// ------------------------------------------------------------------ lamps & overhead wires
export function buildLamps(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const pole = toon(0x31575c, { grad: 'standard' });
  const poleHi = toon(0x4c7b7f, { grad: 'soft' });
  const poleDark = toon(0x223f45, { grad: 'deep' });
  const bulbMat = toon(0xffedc0, { grad: 'bright', emissive: 0xffcc78, emissiveIntensity: 1.25 });
  ctx.lamps = [];
  LAMPS.forEach((l, i) => {
    const p = grp(g, l.x, Y, l.z);
    // stepped foot & collar
    cyl(p, 0.25, 0.3, 0.11, 16, poleDark, 0, 0.055, 0);
    cyl(p, 0.19, 0.24, 0.14, 16, pole, 0, 0.17, 0);
    torus(p, 0.215, 0.024, poleHi, 0, 0.23, 0, { rx: Math.PI / 2, rseg: 5, tseg: 20 });
    // gently tapered mast
    cyl(p, 0.046, 0.086, 3.95, 12, pole, 0, 2.24, 0);
    for (const yy of [0.56, 1.62, 3.47]) torus(p, 0.066 - yy * 0.006, 0.021, poleHi, 0, yy, 0, { rx: Math.PI / 2, rseg: 5, tseg: 18 });
    // curved arm near the top
    tube(p, [[0, 4.05, 0], [0.08, 4.25, 0.06], [0.19, 4.36, 0.1], [0.31, 4.33, 0.1]], 0.034, poleDark, { seg: 14, rseg: 6 });
    // ring lamp head
    const hy = 4.47;
    const head = grp(p, 0.34, hy, 0.1);
    torus(head, 0.39, 0.057, poleDark, 0, 0.1, 0, { rx: Math.PI / 2, rseg: 7, tseg: 28 });
    torus(head, 0.39, 0.024, poleHi, 0, 0.135, 0, { rx: Math.PI / 2, rseg: 5, tseg: 28, cast: false });
    // frosted glowing bowl
    const bowl = cyl(head, 0.3, 0.24, 0.055, 24, bulbMat, 0, 0.088, 0, { cast: false });
    bowl.receiveShadow = false;
    torus(head, 0.3, 0.023, pole, 0, 0.062, 0, { rx: Math.PI / 2, rseg: 5, tseg: 24 });
    // four tiny hangers from mast arm
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + Math.PI / 4;
      tube(head, [[0, 0.16, 0], [Math.cos(a) * 0.24, 0.16, Math.sin(a) * 0.24], [Math.cos(a) * 0.39, 0.1, Math.sin(a) * 0.39]], 0.018, poleDark, { seg: 8, rseg: 5 });
    }
    // cap finial
    sphere(head, 0.075, poleHi, 0, 0.2, 0, { ws: 10, hs: 6, sy: 0.7 });
    cyl(head, 0.018, 0.032, 0.16, 6, poleDark, 0, 0.28, 0);
    sphere(head, 0.038, toon(0xd9b56e, { grad: 'soft' }), 0, 0.375, 0, { ws: 7, hs: 5 });
    const halo = sprite(head, 0xffd58a, 1.9, 0, 0.09, 0, 0.33, true);
    halo.material.depthTest = true;
    // little paper notice wrapped round the mast
    box(p, 0.19, 0.28, 0.025, toon(0xece4c9, { grad: 'soft' }), 0, 2.32, 0.092);
    box(p, 0.15, 0.11, 0.01, toon(0xd96d54, { grad: 'soft' }), 0, 2.37, 0.108, { cast: false });
    for (let k = 0; k < 3; k++) box(p, 0.11 - k * 0.02, 0.011, 0.008, toon(0x4e6e6c, { grad: 'soft' }), 0, 2.31 - k * 0.038, 0.108, { cast: false });
    // cable hook
    torus(p, 0.045, 0.015, poleDark, 0.08, 4.2, 0.06, { rx: Math.PI / 2, rseg: 5, tseg: 14, cast: false });
    ctx.lamps.push({ x: l.x + 0.34, z: l.z + 0.1, topY: Y + hy + 0.12, bulbMat, halo, mastX: l.x, mastZ: l.z, mastTop: Y + 4.15 });
  });

  // thin overhead wires sweep across the sky between the lampposts
  const wire = toon(0x294247, { grad: 'deep' });
  const top = (i) => [LAMPS[i].x, Y + 4.2, LAMPS[i].z];
  cable(g, top(0), top(1), 0.42, 0.014, wire, { seg: 16, rseg: 4 });
  cable(g, top(1), top(2), 0.5, 0.014, wire, { seg: 16, rseg: 4 });
  cable(g, top(0), top(3), 0.55, 0.014, wire, { seg: 16, rseg: 4 });
  cable(g, top(0), [-6.9, Y + 3.55, -1.45], 0.28, 0.013, wire, { seg: 12, rseg: 4 });
  cable(g, top(1), [-6.7, Y + 3.62, -1.45], 0.36, 0.012, wire, { seg: 12, rseg: 4 });
  // a second, lower service wire
  cable(g, top(0), top(1), 0.62, 0.011, wire, { seg: 16, rseg: 4 });
  cable(g, top(1), top(2), 0.68, 0.011, wire, { seg: 16, rseg: 4 });

  // three little paper lanterns hanging from the long wire between L0 and L1
  ctx.lanterns = [];
  for (let i = 0; i < 3; i++) {
    const f = 0.28 + i * 0.22;
    const a = [LAMPS[0].x, Y + 4.2, LAMPS[0].z], b = [LAMPS[1].x, Y + 4.2, LAMPS[1].z];
    const sag = 0.42;
    const wx = lerp(a[0], b[0], f), wz = lerp(a[2], b[2], f);
    const wy = lerp(a[1], b[1], f) - 4 * sag * f * (1 - f);
    const p = grp(g, wx, wy, wz);
    tube(p, [[0, 0, 0], [0.02, -0.15, 0.01]], 0.012, wire, { seg: 5, rseg: 4 });
    const col = i === 1 ? 0xe17f57 : 0xf1e7c8;
    const bodyMat = toon(col, { grad: 'bright', emissive: i === 1 ? 0xa2412a : 0xd3a85e, emissiveIntensity: 0.35 });
    sphere(p, 0.11, bodyMat, 0.025, -0.32, 0.012, { ws: 12, hs: 8, sy: 1.35 });
    torus(p, 0.064, 0.018, toon(0x2e4144, { grad: 'deep' }), 0.025, -0.185, 0.012, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
    torus(p, 0.06, 0.018, toon(0x2e4144, { grad: 'deep' }), 0.025, -0.455, 0.012, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
    // two brush strokes suggesting a festival mark
    box(p, 0.06, 0.018, 0.008, toon(0x8f4534, { grad: 'soft' }), 0.025, -0.315, 0.135, { cast: false });
    box(p, 0.032, 0.018, 0.008, toon(0x8f4534, { grad: 'soft' }), 0.025, -0.36, 0.135, { cast: false });
    ctx.lanterns.push({ group: p, phase: i * 1.7 + 0.5, x: wx, z: wz });
  }

  // utility pole on the hill edge with a wire from the quay
  {
    const hx = 8.12, hz = -5.08;
    const hy = terrainH(hx, hz);
    const p = grp(g, hx, hy, hz);
    cyl(p, 0.07, 0.105, 4.2, 8, toon(0x7e6952, { grad: 'soft' }), 0, 2.1, 0);
    box(p, 1.28, 0.085, 0.09, toon(0x604f3d, { grad: 'standard' }), 0, 3.72, 0, { ry: 0.2 });
    box(p, 0.92, 0.075, 0.08, toon(0x604f3d, { grad: 'standard' }), 0, 3.35, 0, { ry: 0.2 });
    for (const dx of [-0.54, -0.22, 0.22, 0.54]) {
      const ix = dx * Math.cos(0.2), iz = dx * Math.sin(0.2);
      cyl(p, 0.045, 0.055, 0.12, 7, toon(0xe4e5d5, { grad: 'soft' }), ix, 3.82, iz);
      sphere(p, 0.035, toon(0x6d8b89, { grad: 'standard' }), ix, 3.9, iz, { ws: 6, hs: 4 });
    }
    // wire to L2 and down the hill to the shop
    const pTop = [hx, hy + 3.9, hz];
    cable(g, [LAMPS[2].x, Y + 4.2, LAMPS[2].z], pTop, 0.68, 0.012, wire, { seg: 14, rseg: 4 });
    cable(g, pTop, [10.16, hy + 2.4, -7.15], 0.56, 0.012, wire, { seg: 12, rseg: 4 });
    // little transformer canister
    cyl(p, 0.13, 0.13, 0.34, 10, toon(0x566d6c, { grad: 'standard' }), 0.15, 3.02, 0.09);
    // ground brace
    box(p, 0.05, 0.05, 0.65, toon(0x7e6952, { grad: 'soft' }), 0, 0.28, 0.28, { rx: -0.7, cast: false });
  }
  ctx.lampsInfo = LAMPS;
}

// ------------------------------------------------------------------ crates & baskets
export function makeCrate(scene, ctx, x, z, yBase, ry, kind, opts = {}) {
  const g = grp(scene, x, yBase, z, ry);
  const w = 0.66, h = 0.36, d = 0.44;
  const isBlue = kind === 'blue';
  const label = T.texCrate(kind, isBlue ? 91 : 83);
  const sideMat = toon(0xffffff, { map: label, grad: 'soft' });
  const topMat = toon(isBlue ? 0x3e8bae : 0xe9ede2, { grad: 'soft' });
  const bottomMat = toon(isBlue ? 0x2c657e : 0xb8c6bc, { grad: 'standard' });
  const mats = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];
  const body = box(g, w, h, d, mats, 0, h / 2, 0, { cast: true });
  // raised plastic rims
  const rimMat = toon(isBlue ? 0x2f7b9a : 0xd2dbd1, { grad: 'soft' });
  for (const sx of [-1, 1]) box(g, 0.04, 0.055, d + 0.025, rimMat, sx * (w / 2 - 0.03), h - 0.01, 0, { cast: false });
  for (const sz of [-1, 1]) box(g, w + 0.02, 0.055, 0.04, rimMat, 0, h - 0.01, sz * (d / 2 - 0.03), { cast: false });
  // moulded side hand-holds
  for (const sz of [-1, 1]) {
    box(g, 0.2, 0.075, 0.022, toon(isBlue ? 0x215e77 : 0xb3c3b9, { grad: 'deep' }), 0, h * 0.69, sz * (d / 2 + 0.008), { cast: false });
  }
  if (opts.cold) {
    // frost/ice dusting
    for (let i = 0; i < 5; i++) sphere(g, 0.04 + i * 0.01, basic(0xe6fbf4, { transparent: true, opacity: 0.55 }), -0.23 + i * 0.1, h + 0.03, -0.09 + (i % 2) * 0.16, { ws: 6, hs: 4, cast: false, sy: 0.5 });
  }
  if (opts.open) {
    // open basket with fish and shaved ice
    box(g, w - 0.08, 0.018, d - 0.08, basic(0x245866), 0, h - 0.044, 0, { cast: false });
    for (let i = 0; i < 5; i++) {
      const fx = -0.19 + i * 0.095, fz = -0.07 + (i % 2) * 0.11;
      const fishMat = toon([0xb8dce3, 0x8cc4d3, 0xe1d8b7, 0xaecbd1][i % 4], { grad: 'bright' });
      const fg = grp(g, fx, h - 0.01 + (i % 2) * 0.025, fz, 0.3 + i * 0.8);
      sphere(fg, 1, fishMat, 0, 0, 0, { ws: 8, hs: 5, sx: 0.095, sy: 0.038, sz: 0.038 });
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.075, 4), fishMat);
      tail.rotation.z = Math.PI / 2; tail.position.x = -0.11; tail.scale.z = 0.45; fg.add(tail);
      sphere(fg, 0.012, basic(0x203335), 0.068, 0.012, 0.022, { ws: 5, hs: 4, cast: false });
    }
    for (let i = 0; i < 4; i++) sphere(g, 0.045, basic(0xe5fbf5, { transparent: true, opacity: 0.6 }), -0.2 + i * 0.12, h + 0.02, 0.1 - (i % 2) * 0.06, { ws: 6, hs: 4, cast: false, sy: 0.6 });
  }
  return g;
}

export function buildCrates(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  // near the cooperative warehouse (left-back)
  makeCrate(g, ctx, -4.68, -0.78, Y, 0.08, 'white');
  makeCrate(g, ctx, -4.64, -0.76, Y + 0.365, -0.04, 'white', { cold: true });
  makeCrate(g, ctx, -4.02, -0.6, Y, -0.12, 'blue');
  makeCrate(g, ctx, -4.64, -0.2, Y, 0.2, 'white', { cold: true });
  makeCrate(g, ctx, -4.0, -0.19, Y + 0.365, 0.1, 'blue', { cold: true });
  makeCrate(g, ctx, -4.0, -0.19, Y, 0.1, 'white');
  // by the waiting room / vending corner
  makeCrate(g, ctx, -5.43, 6.3, Y, 0.12, 'blue');
  makeCrate(g, ctx, -5.4, 6.32, Y + 0.365, 0.02, 'white', { cold: true });
  makeCrate(g, ctx, -4.72, 6.08, Y, -0.16, 'white');
  makeCrate(g, ctx, -4.68, 6.1, Y + 0.365, -0.08, 'blue');
  // by the ramp and skiff (front-right)
  makeCrate(g, ctx, 11.3, 5.2, Y, 0.1, 'white', { cold: true });
  makeCrate(g, ctx, 11.27, 5.18, Y + 0.365, -0.06, 'blue');
  makeCrate(g, ctx, 8.25, 8.05, Y, -0.2, 'blue', { open: true });
  makeCrate(g, ctx, 7.45, 6.62, Y, 0.12, 'white');
  // a stray lid leaning against the platform
  box(g, 0.6, 0.045, 0.42, toon(0xe4e9dd, { grad: 'soft' }), 5.98, Y + 0.2, 4.28, { rx: -0.38, rz: 0.12, ry: 0.4 });
  // a little rope around the warehouse stack
  tube(g, [[-5.02, Y + 0.4, -0.97], [-4.88, Y + 0.55, -0.57], [-4.42, Y + 0.56, -0.39], [-4.1, Y + 0.43, -0.22]], 0.024, ropeMaterial(false), { seg: 14, rseg: 5 });
}

// ------------------------------------------------------------------ drying rack, nets, floats
export function buildDryingRack(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const R = LAYOUT.dryingRack;
  const frame = toon(0x2f5a60, { grad: 'standard' });
  const frameHi = toon(0x568587, { grad: 'soft' });
  // two A-frame trestles
  const xL = R.x - 1.02, xR = R.x + 1.02;
  for (const [xx, dir] of [[xL, 1], [xR, -1]]) {
    for (const sz of [-0.34, 0.34]) {
      const zz = R.z + sz;
      tube(g, [[xx, Y, zz], [xx + dir * 0.07, Y + 1.0, zz + sz * 0.35], [xx, Y + 2.02, R.z + 0.05]], 0.038, frame, { seg: 14, rseg: 6 });
    }
    box(g, 0.13, 0.07, 0.92, frame, xx, Y + 0.04, R.z, { ry: 0.05 });
    // rusted foot plates
    for (const sz of [-1, 1]) box(g, 0.18, 0.035, 0.18, toon(0x8d5c41, { grad: 'deep' }), xx, Y + 0.025, R.z + sz * 0.36);
    // diagonal brace
    tube(g, [[xx, Y + 0.25, R.z - 0.3], [xx, Y + 1.32, R.z + 0.05], [xx, Y + 0.25, R.z + 0.36]], 0.026, frameHi, { seg: 12, rseg: 5 });
  }
  // long horizontal bars
  tube(g, [[xL - 0.06, Y + 2.03, R.z + 0.05], [0, Y + 2.09, R.z + 0.05], [xR + 0.06, Y + 2.03, R.z + 0.05]], 0.044, frame, { seg: 22, rseg: 6 });
  tube(g, [[xL, Y + 1.32, R.z - 0.28], [xR, Y + 1.32, R.z - 0.28]], 0.032, frameHi, { seg: 14, rseg: 5 });
  tube(g, [[xL, Y + 1.32, R.z + 0.33], [xR, Y + 1.32, R.z + 0.33]], 0.032, frame, { seg: 14, rseg: 5 });
  // little pegs
  for (const px of [-0.7, -0.2, 0.34, 0.82]) cyl(g, 0.022, 0.028, 0.11, 6, toon(0xb98d5b, { grad: 'soft' }), R.x + px, Y + 2.06, R.z + 0.05, { rz: 0.3 });

  // ----- hanging fishing net (sways in the gust)
  const netTex = repeatTex(T.texNet(), 2.8, 2.2);
  const netMat = toon(0xffffff, { map: netTex, grad: 'soft', side: THREE.DoubleSide, transparent: true, alphaTest: 0.08, depthWrite: false });
  const netW = 2.06, netH = 1.48;
  const netGeo = new THREE.PlaneGeometry(netW, netH, 22, 12);
  const net = new THREE.Mesh(netGeo, netMat);
  net.position.set(R.x, Y + 2.04 - netH / 2, R.z + 0.06);
  net.layers.set(LAYER.FX);
  net.renderOrder = 3;
  net.castShadow = false; net.receiveShadow = false;
  g.add(net);
  const base = netGeo.attributes.position.array.slice();
  // weights along the bottom edge of the net
  const weightMat = toon(0x55696a, { grad: 'standard' });
  const weights = [];
  for (let i = 0; i < 7; i++) {
    const wx = -netW / 2 + 0.12 + i * (netW - 0.24) / 6;
    const m = sphere(g, 0.036, weightMat, R.x + wx, Y + 2.04 - netH - 0.02 + Math.sin(i * 1.7) * 0.025, R.z + 0.06, { ws: 7, hs: 5, sy: 1.2, cast: false });
    weights.push({ mesh: m, x: wx, phase: i * 0.8 });
  }
  // ----- float rope hanging from the rack
  const floatLine = grp(g, R.x, Y + 2.07, R.z + 0.18);
  const floatPts = [];
  for (let i = 0; i <= 12; i++) {
    const f = i / 12;
    floatPts.push(new THREE.Vector3(lerp(-0.98, 0.98, f), -0.04 - 0.46 * Math.sin(Math.PI * f) - 0.06 * Math.sin(f * 7.0), 0.08 + 0.12 * Math.sin(Math.PI * f)));
  }
  tube(floatLine, floatPts, 0.018, ropeMaterial(false), { seg: 26, rseg: 5, cast: false });
  const floatCols = [0xee8641, 0xf2ebd5, 0x4ca5ad, 0xee8641, 0xf3cc63, 0xf2ebd5, 0xee8641, 0x4ca5ad, 0xf2ebd5, 0xee8641, 0xf3cc63];
  for (let i = 0; i < 11; i++) {
    const f = (i + 0.6) / 12;
    const p = new THREE.Vector3(lerp(-0.98, 0.98, f), -0.04 - 0.46 * Math.sin(Math.PI * f), 0.08 + 0.12 * Math.sin(Math.PI * f));
    const fl = sphere(floatLine, 0.062 + (i % 3) * 0.008, toon(floatCols[i % floatCols.length], { grad: 'bright' }), p.x, p.y, p.z, { ws: 10, hs: 8, sy: 1.12 });
    torus(floatLine, 0.036, 0.011, toon(0x516b6c, { grad: 'deep' }), p.x, p.y + 0.074, p.z, { rx: Math.PI / 2, rseg: 5, tseg: 12, cast: false });
  }
  // a short string of dried fish / orange floats hanging at the left post
  const floatString = grp(g, xL, Y + 2.04, R.z + 0.16);
  tube(floatString, [[0, 0, 0], [-0.07, -0.28, 0.08], [0.01, -0.58, 0.1], [0.04, -0.84, 0.04]], 0.016, ropeMaterial(false), { seg: 12, rseg: 5, cast: false });
  for (const [fx, fy, fc] of [[-0.045, -0.27, 0xee8641], [0.0, -0.48, 0xf2ebd5], [0.04, -0.68, 0x4ca5ad], [0.035, -0.87, 0xee8641]]) {
    sphere(floatString, 0.066, toon(fc, { grad: 'bright' }), fx, fy, 0.09, { ws: 10, hs: 7 });
  }
  // another net folded over the back bar (denser, darker mesh)
  const foldedMat = toon(0x4d7776, { map: repeatTex(T.texNet(), 2.0, 0.7), grad: 'soft', side: THREE.DoubleSide, transparent: true, alphaTest: 0.1, depthWrite: false });
  const folded = plane(g, 1.35, 0.5, foldedMat, R.x + 0.15, Y + 1.85, R.z - 0.25, { rx: 0.46 });
  folded.layers.set(LAYER.FX); folded.renderOrder = 3;

  // little orange buoy and a basket near the rack foot
  sphere(g, 0.13, toon(PAL.orange, { grad: 'bright' }), R.x + 1.18, Y + 0.15, R.z + 0.5, { ws: 12, hs: 8, sy: 0.72 });
  torus(g, 0.07, 0.02, toon(0x3c5152, { grad: 'deep' }), R.x + 1.18, Y + 0.25, R.z + 0.5, { rx: Math.PI / 2, rseg: 5, tseg: 14 });
  sphere(g, 0.14, toon(0x4e9297, { grad: 'standard' }), R.x - 1.16, Y + 0.12, R.z + 0.33, { ws: 12, hs: 8, sy: 0.8 });
  ctx.netRack = { net, base, weights, floatLine, floatString, center: [R.x, R.z] };

  ctx.updaters = ctx.updaters || [];
  ctx.updaters.push((t, env) => {
    const wind = clamp(windAt(R.x, R.z, t), 0, 1.5);
    const gust = clamp((wind - 0.35) * 1.3, 0, 1);
    const arr = netGeo.attributes.position.array;
    const w = 1.0 + gust * 0.9;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = base[i], by = base[i + 1];
      const f = clamp(0.5 - by / netH, 0, 1); // 0 at top bar, 1 at lower hem
      const ff = Math.pow(f, 1.35);
      arr[i] = bx + (Math.sin(t * 1.1 + bx * 1.7 + f * 2.0) * 0.025 + gust * 0.12) * ff;
      arr[i + 1] = by - Math.pow(f, 2.0) * (0.04 + gust * 0.1) + Math.sin(t * 2.3 + bx * 2.7) * 0.025 * ff * w;
      arr[i + 2] = Math.sin(t * 1.55 + bx * 1.3 + f * 3.4) * 0.075 * ff * w + Math.sin(t * 3.2 + bx * 4.0 + f * 5.0) * 0.032 * ff * w + gust * 0.17 * ff;
    }
    netGeo.attributes.position.needsUpdate = true;
    netGeo.computeVertexNormals();
    // weights follow the hem
    for (const wt of weights) { wt.mesh.position.z = R.z + 0.06 + Math.sin(t * 1.55 + wt.x * 1.3 + 3.4) * 0.075 * w + Math.sin(t * 3.2 + wt.x * 4.0 + 5.0) * 0.032 * w + gust * 0.17; }
    floatLine.rotation.z = Math.sin(t * 1.3 + 0.5) * 0.06 * w + gust * 0.08;
    floatLine.rotation.x = Math.sin(t * 1.7 + 1.2) * 0.12 * w + gust * 0.17;
    floatString.rotation.z = Math.sin(t * 1.9 + 0.3) * 0.11 * w + gust * 0.2;
    floatString.rotation.x = Math.sin(t * 1.4 + 2.1) * 0.1 * w + gust * 0.12;
    // a couple of drops falling from the net edge in strong gusts
    if (ctx.netDrip) { /* handled by drip system in life.js */ }
  });
}

// ------------------------------------------------------------------ windsock & bunting
export function buildWindsock(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const px = -3.28, pz = 6.24;
  const pole = toon(0x42696d, { grad: 'standard' });
  const poleHi = toon(0x719596, { grad: 'soft' });
  const base = grp(g, px, Y, pz);
  cyl(base, 0.22, 0.27, 0.12, 14, toon(0x2c464c, { grad: 'deep' }), 0, 0.06, 0);
  cyl(base, 0.045, 0.065, 3.62, 10, pole, 0, 1.88, 0);
  for (const yy of [0.44, 1.9, 3.37]) torus(base, 0.062, 0.018, poleHi, 0, yy, 0, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
  sphere(base, 0.075, toon(0xd8b36c, { grad: 'soft' }), 0, 3.73, 0, { ws: 9, hs: 6 });
  cyl(base, 0.012, 0.018, 0.22, 5, pole, 0, 3.9, 0);
  // a small faded flag at the top
  const topFlag = grp(base, 0.02, 3.49, 0.02);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0.22); flagShape.lineTo(0.48, 0.17); flagShape.lineTo(0.42, 0.03); flagShape.lineTo(0.47, -0.09); flagShape.lineTo(0, 0.02); flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape, 8);
  const flagMat = toon(0xe8c56d, { grad: 'bright', side: THREE.DoubleSide, emissive: 0x8e602b, emissiveIntensity: 0.18 });
  const topFlagMesh = new THREE.Mesh(flagGeo, flagMat);
  topFlagMesh.position.set(0.02, 0.02, 0); topFlagMesh.castShadow = true; topFlag.add(topFlagMesh);
  // windsock: four alternating cloth segments
  const sock = grp(base, 0.08, 3.28, 0.06);
  const cols = [0xf18b45, 0xf5ecd5, 0xf18b45, 0xf5ecd5];
  const radii = [0.205, 0.17, 0.135, 0.1, 0.065];
  const sockSegs = [];
  const totalLen = 1.38;
  for (let i = 0; i < 4; i++) {
    const len = totalLen / 4;
    const geo = new THREE.CylinderGeometry(radii[i + 1], radii[i], len, 14, 2, true);
    geo.rotateZ(-Math.PI / 2);
    geo.translate((i + 0.5) * len + 0.02, 0, 0);
    const mat = toon(cols[i], { grad: 'bright', side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
    sock.add(m); sockSegs.push(m);
  }
  // mouth hoop and thin white suspension lines
  const mouth = torus(sock, 0.208, 0.016, toon(0x3d5e62, { grad: 'standard' }), 0.02, 0, 0, { rx: Math.PI / 2, ry: 0, rseg: 6, tseg: 22 });
  mouth.rotation.set(0, 0, 0); mouth.rotation.y = Math.PI / 2;
  // swivel line from pole top to the hoop
  cyl(base, 0.014, 0.014, 0.33, 5, toon(0x3b5458, { grad: 'deep' }), 0.06, 3.45, 0.02, { rz: 0.35 });
  // little streamers off the mouth to catch the breeze
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * TAU + 0.3;
    tube(base, [[0.07, 3.28 + Math.sin(a) * 0.18, 0.06 + Math.cos(a) * 0.18], [0.2, 3.22 + Math.sin(a) * 0.17, 0.06 + Math.cos(a) * 0.17]], 0.015, toon([0xee8641, 0xf2e6c8, 0x4b9da3][k], { grad: 'soft' }), { seg: 5, rseg: 4, cast: false });
  }

  // bunting strung from the windsock pole across to the drying frame's right post
  const lineA = new THREE.Vector3(px, Y + 3.22, pz);
  const lineB = new THREE.Vector3(-0.62, Y + 2.05, 6.82);
  const linePts = [];
  for (let i = 0; i <= 16; i++) {
    const f = i / 16;
    linePts.push(new THREE.Vector3(lerp(lineA.x, lineB.x, f), lerp(lineA.y, lineB.y, f) - 0.48 * Math.sin(Math.PI * f), lerp(lineA.z, lineB.z, f)));
  }
  tube(g, linePts, 0.012, toon(0x385158, { grad: 'deep' }), { seg: 28, rseg: 4, cast: false });
  const flagCols = [0xe77f53, 0xf2d17a, 0x64aaa8, 0xf4ead4, 0xd56a4c, 0x5c9f9a, 0xf0c660];
  const bunting = [];
  for (let i = 0; i < 8; i++) {
    const f = 0.08 + i * 0.115;
    const bx = lerp(lineA.x, lineB.x, f), bz = lerp(lineA.z, lineB.z, f);
    const by = lerp(lineA.y, lineB.y, f) - 0.48 * Math.sin(Math.PI * f);
    const pivot = grp(g, bx, by, bz);
    const shape = new THREE.Shape();
    shape.moveTo(-0.105, 0); shape.lineTo(0.105, 0); shape.lineTo(0.015, -0.32); shape.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), toon(flagCols[i % flagCols.length], { grad: 'bright', side: THREE.DoubleSide, emissive: 0x6b4b2b, emissiveIntensity: 0.12 }));
    m.castShadow = true; pivot.add(m);
    bunting.push({ pivot, phase: i * 0.7 + 0.3 });
  }
  // tiny striped pennant at the mound by the ramp
  const stake = grp(g, 10.78, Y, 4.62);
  cyl(stake, 0.028, 0.038, 1.45, 6, toon(0x6e5b45, { grad: 'soft' }), 0, 0.72, 0);
  const miniFlag = grp(stake, 0.02, 1.18, 0);
  const mfShape = new THREE.Shape();
  mfShape.moveTo(0, 0); mfShape.lineTo(0.48, 0.08); mfShape.lineTo(0.14, -0.24); mfShape.closePath();
  const mf = new THREE.Mesh(new THREE.ShapeGeometry(mfShape), toon(0xd96148, { grad: 'bright', side: THREE.DoubleSide }));
  mf.castShadow = true; miniFlag.add(mf);

  ctx.windsock = { sock, topFlag, bunting, miniFlag, px, pz, Y };
  ctx.updaters = ctx.updaters || [];
  ctx.updaters.push((t, env) => {
    const wind = clamp(windAt(px, pz, t), 0.05, 1.5);
    const dir = windDirAt(t);
    const yaw = Math.atan2(-dir.y, dir.x); // local +X points downwind
    sock.rotation.set(0, 0, 0);
    sock.rotation.y = yaw + Math.sin(t * 1.4) * 0.08 + Math.sin(t * 2.7) * 0.05 * wind;
    const lift = clamp((wind - 0.22) / 0.9, 0, 1);
    sock.rotation.z = lerp(-0.4, 0.08, lift) + Math.sin(t * 2.3 + 0.4) * 0.06 * wind;
    sock.rotation.x = Math.sin(t * 1.9) * 0.06 * wind;
    sock.scale.x = 0.86 + 0.16 * lift;
    // flutter the fabric bands slightly apart
    for (let i = 0; i < sockSegs.length; i++) {
      sockSegs[i].rotation.x = Math.sin(t * (4.2 + i * 0.8) + i * 1.4) * 0.06 * (0.35 + wind);
      sockSegs[i].rotation.z = Math.sin(t * (3.3 + i * 0.6) + i) * 0.04 * (0.3 + wind);
    }
    topFlag.rotation.y = yaw + 0.5 + Math.sin(t * 2.2) * 0.3;
    topFlag.rotation.z = Math.sin(t * 6.3 + 0.3) * 0.22 * wind + Math.sin(t * 2.5) * 0.08;
    topFlag.rotation.x = Math.sin(t * 4.1) * 0.12 * wind;
    for (const b of bunting) {
      b.pivot.rotation.x = Math.sin(t * 3.2 + b.phase) * 0.42 * (0.3 + wind) + Math.sin(t * 6.5 + b.phase) * 0.13 * wind;
      b.pivot.rotation.z = Math.sin(t * 2.7 + b.phase * 1.3) * 0.3 * (0.25 + wind);
      b.pivot.rotation.y = Math.sin(t * 1.7 + b.phase) * 0.25;
    }
    miniFlag.rotation.y = yaw + 0.4 + Math.sin(t * 2.1 + 1.2) * 0.32;
    miniFlag.rotation.z = Math.sin(t * 5.8 + 0.5) * 0.22 * wind + Math.sin(t * 2.2) * 0.1;
    // lanterns sway softly under the overhead wire
    if (ctx.lanterns) for (const l of ctx.lanterns) {
      l.group.rotation.z = Math.sin(t * 1.3 + l.phase) * 0.1 * (0.4 + wind);
      l.group.rotation.x = Math.sin(t * 1.8 + l.phase * 1.4) * 0.11 * (0.4 + wind);
    }
  });
}

// ------------------------------------------------------------------ winch, derrick & dock work
export function buildWinchAndDerrick(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const rust = toon(0x99603f, { grad: 'standard' });
  const rustDark = toon(0x6b523d, { grad: 'deep' });
  const rustHi = toon(0xb67b54, { grad: 'soft' });
  const wood = toon(0xffffff, { map: T.texWoodPlanks(113, '#a9855e', '#705a41'), grad: 'soft' });
  const rope = ropeMaterial(false);

  // ----- hand-cranked winch
  const W = grp(g, -4.34, Y, 3.28, 0.12);
  box(W, 0.82, 0.09, 0.58, wood, 0, 0.06, 0);
  box(W, 0.86, 0.055, 0.62, rustDark, 0, 0.13, 0);
  // A-frame end plates
  for (const sx of [-0.31, 0.31]) {
    const plate = new THREE.Shape();
    plate.moveTo(-0.24, 0); plate.lineTo(0.24, 0); plate.lineTo(0.16, 0.58); plate.lineTo(-0.13, 0.58); plate.closePath();
    const geo = new THREE.ExtrudeGeometry(plate, { depth: 0.055, bevelEnabled: false });
    const m = new THREE.Mesh(geo, rust); m.rotation.y = Math.PI / 2; m.position.set(sx, 0.02, 0.24); m.castShadow = true; W.add(m);
    // rust mottling plate
    box(W, 0.075, 0.18, 0.36, rustDark, sx, 0.5, 0.0, { cast: false });
    sphere(W, 0.045, rustHi, sx, 0.56, 0.17, { ws: 7, hs: 5 });
  }
  // drum, side cheeks and rope windings
  cyl(W, 0.17, 0.17, 0.55, 16, toon(0x6e5743, { grad: 'standard' }), 0, 0.41, 0.05, { rz: Math.PI / 2 });
  for (const sx of [-0.34, 0.34]) cyl(W, 0.235, 0.235, 0.055, 18, rust, sx, 0.41, 0.05, { rz: Math.PI / 2 });
  for (let i = 0; i < 5; i++) torus(W, 0.178, 0.026, rope, -0.13 + i * 0.065, 0.41, 0.05, { rz: Math.PI / 2, rseg: 5, tseg: 18 });
  // crank: shaft, arm and wooden grip on +X side
  const crank = grp(W, 0.4, 0.41, 0.05);
  cyl(crank, 0.032, 0.04, 0.11, 8, rustHi, 0, 0, 0, { rz: Math.PI / 2 });
  box(crank, 0.05, 0.4, 0.06, rust, 0, -0.18, 0);
  cyl(crank, 0.036, 0.045, 0.22, 8, wood, 0, -0.38, 0.09, { rx: Math.PI / 2 });
  ctx.winchCrank = crank;
  // ratchet gear and pawl
  cyl(W, 0.155, 0.155, 0.03, 16, rustDark, 0.255, 0.41, 0.05, { rz: Math.PI / 2 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; box(W, 0.035, 0.035, 0.04, rustHi, 0.275, 0.41 + Math.sin(a) * 0.175, 0.05 + Math.cos(a) * 0.175, { rx: -a, cast: false }); }
  tube(W, [[0.24, 0.25, 0.24], [0.28, 0.34, 0.26], [0.27, 0.45, 0.24]], 0.026, rustDark, { seg: 8, rseg: 5 });
  // rusty chain leading from the drum over the quay edge into the water
  const chainMat = toon(0x756250, { grad: 'deep' });
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    torus(g, 0.055, 0.017, i % 2 ? chainMat : rust, lerp(-4.08, -3.55, t), Y + 0.35 - t * 1.45, lerp(3.38, 3.72, t), { ry: i * 1.1, rx: 0.3 + i * 0.1, rz: 0.2, rseg: 5, tseg: 9, cast: false });
  }

  // ----- small cargo derrick, jib reaching toward the water at the L-corner
  const D = grp(g, -4.78, Y, 2.42, 0.06);
  box(D, 0.7, 0.1, 0.7, toon(0x8b7861, { grad: 'soft' }), 0, 0.05, 0);
  for (const [bx, bz] of [[-0.24, 0.24], [0.24, 0.24], [-0.24, -0.24], [0.24, -0.24]]) {
    cyl(D, 0.035, 0.045, 0.28, 6, rustDark, bx, 0.08, bz);
    box(D, 0.075, 0.055, 0.075, rustHi, bx, 0.24, bz, { cast: false });
  }
  cyl(D, 0.075, 0.105, 3.25, 10, rust, 0, 1.68, 0);
  for (const yy of [0.55, 1.75, 2.95]) torus(D, 0.092, 0.022, rustDark, 0, yy, 0, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
  // diagonal braces
  tube(D, [[0, 0.6, 0], [-0.18, 1.32, 0.18], [-0.2, 1.92, 0.28]], 0.03, rustDark, { seg: 10, rseg: 5 });
  tube(D, [[0, 0.6, 0], [0.22, 1.2, -0.16], [0.22, 1.8, -0.22]], 0.028, rustDark, { seg: 10, rseg: 5 });
  // wooden jib boom
  const jibA = new THREE.Vector3(0.0, 3.12, 0.0), jibB = new THREE.Vector3(2.08, 3.62, 0.42);
  tube(D, [jibA, jibA.clone().lerp(jibB, 0.48).add(new THREE.Vector3(0, 0.09, 0.02)), jibB], 0.085, toon(0xb18b5d, { grad: 'soft' }), { seg: 14, rseg: 7 });
  // jib bands and end sheave
  for (const f of [0.18, 0.45, 0.78]) {
    const p = jibA.clone().lerp(jibB, f);
    torus(D, 0.095, 0.022, rustDark, p.x, p.y, p.z, { rx: Math.PI / 2, rz: 0.25, rseg: 5, tseg: 14 });
  }
  torus(D, 0.105, 0.036, rustDark, jibB.x, jibB.y - 0.08, jibB.z, { ry: 0.2, rseg: 6, tseg: 16 });
  cyl(D, 0.035, 0.035, 0.14, 8, rustHi, jibB.x, jibB.y - 0.08, jibB.z, { rx: 0.2, rz: Math.PI / 2 });
  // stay cable from mast head to jib
  cable(D, [0, 3.33, 0], [jibB.x * 0.84, jibB.y - 0.02, jibB.z * 0.84], 0.05, 0.02, toon(0x384e50, { grad: 'deep' }), { seg: 8, rseg: 4 });
  // hoist rope & hook hanging just above the basin
  cable(D, [jibB.x, jibB.y - 0.12, jibB.z], [jibB.x, Y + 0.78, jibB.z], 0.02, 0.023, rope, { seg: 10, rseg: 5 });
  torus(D, 0.09, 0.028, rustDark, jibB.x, Y + 0.72, jibB.z, { ry: 0.3, rseg: 6, tseg: 16 });
  tube(D, [[jibB.x, Y + 0.63, jibB.z], [jibB.x + 0.03, Y + 0.49, jibB.z + 0.02], [jibB.x + 0.01, Y + 0.38, jibB.z], [jibB.x - 0.09, Y + 0.35, jibB.z]], 0.028, rust, { seg: 10, rseg: 5 });
  // small warning bell on the mast
  sphere(D, 0.09, toon(0xd9b36c, { grad: 'soft' }), 0.02, 2.68, 0.11, { ws: 10, hs: 7, sy: 0.95 });
  torus(D, 0.05, 0.018, rustDark, 0.02, 2.77, 0.11, { rx: Math.PI / 2, rseg: 5, tseg: 12 });
  // hoisted wooden box on the jib hook? A small hanging lantern
  const lantern = grp(D, jibB.x, Y + 0.34, jibB.z);
  sphere(lantern, 0.105, toon(0xffdd93, { grad: 'bright', emissive: 0xffbd63, emissiveIntensity: 0.9 }), 0, 0, 0, { ws: 10, hs: 8, sy: 1.15 });
  torus(lantern, 0.074, 0.016, rustDark, 0, 0.125, 0, { rx: Math.PI / 2, rseg: 5, tseg: 14 });
  torus(lantern, 0.074, 0.016, rustDark, 0, -0.125, 0, { rx: Math.PI / 2, rseg: 5, tseg: 14 });
  sprite(lantern, 0xffc977, 0.7, 0, 0, 0, 0.35, true);
  ctx.derrickLantern = lantern;

  // stacked coiled ropes under the winch
  for (let i = 0; i < 4; i++) torus(g, 0.26 - i * 0.014, 0.042, rope, -3.86, Y + 0.045 + i * 0.065, 2.88, { rx: Math.PI / 2 + 0.02 * i, rseg: 6, tseg: 22 });
  // bucket on the quay by the derrick
  const bk = grp(g, -3.93, Y, 2.35);
  cyl(bk, 0.16, 0.13, 0.3, 14, toon(0x4c8c92, { grad: 'standard' }), 0, 0.16, 0, { open: true });
  torus(bk, 0.16, 0.018, toon(0x2c6067, { grad: 'deep' }), 0, 0.31, 0, { rx: Math.PI / 2, rseg: 5, tseg: 18 });
  tube(bk, [[-0.16, 0.3, 0], [-0.13, 0.43, 0.03], [0.1, 0.42, 0.02], [0.15, 0.3, 0]], 0.016, toon(0x3b575b, { grad: 'deep' }), { seg: 10, rseg: 4 });
  cyl(bk, 0.132, 0.115, 0.012, 14, basic(0x2f6570), 0, 0.24, 0, { cast: false });
  // small hanging life ring on the derrick post
  const ring = torus(g, 0.19, 0.058, toon(PAL.orange, { grad: 'standard' }), -4.78, Y + 1.55, 2.85, { rseg: 8, tseg: 22 });
  for (const ang of [0.4, 1.9, 3.55, 5.1]) torus(g, 0.19, 0.062, toon(0xf5f0df, { grad: 'bright' }), -4.78, Y + 1.55, 2.85, { rseg: 7, tseg: 7, arc: 0.5, rz: ang });
  for (const dx of [-0.11, 0.11]) tube(g, [[-4.78 + dx, Y + 1.74, 2.85], [-4.78 + dx, Y + 2.02, 2.68]], 0.013, rope, { seg: 5, rseg: 4, cast: false });
}

// ------------------------------------------------------------------ net & buckets leaning against the warehouse wall
export function buildWallProps(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const wood = toon(0xc9a35c, { grad: 'soft' });
  const woodD = toon(0x8a6d41, { grad: 'standard' });
  const teal = toon(PAL.tealDark, { grad: 'standard' });
  const tealHi = toon(0x5d8d8c, { grad: 'soft' });

  // long-handled landing net
  const netG = grp(g, -5.26, Y, -0.24, 0.18);
  netG.rotation.x = -0.36;
  netG.rotation.z = 0.08;
  cyl(netG, 0.03, 0.036, 1.75, 8, wood, 0, 0.875, 0);
  for (let k = 0; k < 3; k++) cyl(netG, 0.036, 0.036, 0.055, 8, toon(0x4f7474, { grad: 'standard' }), 0, 0.8 + k * 0.24, 0);
  cyl(netG, 0.038, 0.048, 0.3, 8, teal, 0, 1.87, 0);
  // hoop, facing the viewer
  const hoop = torus(netG, 0.235, 0.032, tealHi, 0, 2.23, 0, { rseg: 7, tseg: 28 });
  const hoopDark = torus(netG, 0.235, 0.014, teal, 0, 2.23, 0.024, { rseg: 5, tseg: 26, arc: Math.PI, rz: -0.4, cast: false });
  // net bag - wide at hoop, tapered below
  const bagMat = toon(0xffffff, { map: repeatTex(T.texNet(49), 1.8, 1.8), grad: 'soft', side: THREE.DoubleSide, transparent: true, alphaTest: 0.08, depthWrite: false });
  const bagGeo = new THREE.CylinderGeometry(0.215, 0.075, 0.58, 16, 4, true);
  bagGeo.rotateX(Math.PI); // wide rim at top
  const bag = new THREE.Mesh(bagGeo, bagMat);
  bag.position.set(0, 1.93, 0.0); bag.layers.set(LAYER.FX); bag.renderOrder = 3; bag.castShadow = false; netG.add(bag);
  // a blue float caught in the net
  sphere(netG, 0.07, toon(0x4ca7ad, { grad: 'bright' }), 0.06, 1.92, 0.08, { ws: 9, hs: 6, sy: 0.85 });
  // clamp
  box(netG, 0.085, 0.1, 0.08, teal, 0, 1.62, 0);

  // two buckets by the wall
  const bucket = (x, z, ry, col, colRim, y = Y) => {
    const b = grp(g, x, y, z, ry);
    cyl(b, 0.18, 0.142, 0.36, 16, toon(col, { grad: 'soft' }), 0, 0.18, 0, { open: true });
    cyl(b, 0.14, 0.13, 0.32, 16, toon(0x3c6269, { grad: 'deep' }), 0, 0.18, 0, { open: true, cast: false });
    torus(b, 0.185, 0.025, toon(colRim, { grad: 'standard' }), 0, 0.36, 0, { rx: Math.PI / 2, rseg: 6, tseg: 22 });
    torus(b, 0.145, 0.021, toon(colRim, { grad: 'standard' }), 0, 0.02, 0, { rx: Math.PI / 2, rseg: 6, tseg: 20 });
    // wire handle arch
    tube(b, [[-0.185, 0.34, 0], [-0.17, 0.55, 0.03], [0, 0.62, 0.06], [0.17, 0.55, 0.03], [0.185, 0.34, 0]], 0.017, toon(0x3e5558, { grad: 'deep' }), { seg: 12, rseg: 5 });
    // water glint inside
    ellipseWater(b, 0, 0.31, 0.142, 0.142, 0x5cb9bc, 0.5);
    for (let i = 0; i < 3; i++) ellipseWater(b, -0.04 + i * 0.05, 0.335, 0.03, 0.03, 0xf7f2c9, 0.55);
    return b;
  };
  bucket(-5.0, 0.06, 0.2, 0xe7e2ca, 0x5a8889);
  bucket(-4.62, 0.22, -0.35, 0x8faeb0, 0x3e6b70);
  // third small bucket stacked askew on top of the first
  bucket(-5.02, 0.03, 0.6, 0xd9d2b5, 0x537b7d, Y + 0.23);
  // a folded rag / harbour rag over the net foot
  box(g, 0.34, 0.06, 0.22, toon(0x6a9d9c, { grad: 'soft' }), -5.31, Y + 0.2, -0.08, { ry: 0.3, rx: 0.1 });

  // a couple of weathered posters pinned beside the warehouse corner
  plane(g, 0.46, 0.64, toon(0xffffff, { map: T.texPoster(109), grad: 'soft' }), -6.28, Y + 1.98, -1.325, { rx: -0.05, ry: 0.08 });
  plane(g, 0.38, 0.54, toon(0xffffff, { map: T.texPoster(111), grad: 'soft' }), -5.88, Y + 1.95, -1.316, { rx: -0.05, ry: 0.12 });
  // a small wooden wall shelf with a tin cup & jar
  box(g, 0.82, 0.055, 0.24, toon(0x9f805b, { grad: 'soft' }), -5.98, Y + 2.62, -1.23, { cast: true });
  for (const sx of [-0.32, 0.32]) box(g, 0.04, 0.2, 0.19, toon(0x746049, { grad: 'deep' }), -5.98 + sx, Y + 2.5, -1.27);
  cyl(g, 0.075, 0.065, 0.14, 10, toon(0xc6d3cf, { grad: 'soft' }), -6.26, Y + 2.72, -1.23);
  torus(g, 0.05, 0.012, toon(0x45666b, { grad: 'standard' }), -6.26, Y + 2.72, -1.15, { ry: Math.PI / 2, rseg: 5, tseg: 12 });
  cyl(g, 0.07, 0.08, 0.17, 10, toon(0xae8b62, { grad: 'soft' }), -5.99, Y + 2.735, -1.23);
  cyl(g, 0.06, 0.06, 0.025, 10, toon(0x735a3f, { grad: 'deep' }), -5.99, Y + 2.83, -1.23);
  box(g, 0.12, 0.1, 0.1, toon(0xa66f54, { grad: 'soft' }), -5.72, Y + 2.72, -1.23, { ry: 0.3 });

  // long thin gaff pole leaning at the warehouse's other corner
  tube(g, [[-5.47, Y + 0.1, -1.13], [-5.44, Y + 1.45, -1.18], [-5.38, Y + 2.58, -1.32]], 0.025, woodD, { seg: 12, rseg: 5 });
  torus(g, 0.1, 0.015, toon(0x52635f, { grad: 'deep' }), -5.38, Y + 2.6, -1.32, { ry: 0.2, rseg: 5, tseg: 12 });
}

function ellipseWater(parent, x, y, rx, rz, color, opacity) {
  const geo = new THREE.CircleGeometry(1, 18); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }));
  m.position.set(x, y, 0); m.scale.set(rx, 1, rz || rx); m.layers.set(LAYER.FX); parent.add(m);
  return m;
}

// ------------------------------------------------------------------ signboard
export function buildSignboard(scene, ctx) {
  const S = LAYOUT.sign;
  const g = grp(scene, S.x, Y, S.z, -0.07);
  const wood = toon(0x8a6c4c, { grad: 'standard' });
  const woodD = toon(0x5f4d3c, { grad: 'deep' });
  // two posts set into small concrete footings
  for (const sx of [-0.73, 0.73]) {
    cyl(g, 0.055, 0.068, 2.22, 8, wood, sx, 1.11, 0);
    box(g, 0.17, 0.07, 0.17, toon(0x9caeaa, { grad: 'soft' }), sx, 0.035, 0);
    // weathering/rust bracket
    box(g, 0.13, 0.075, 0.045, toon(0x6d6250, { grad: 'deep' }), sx, 1.58, 0.066);
  }
  // back board + frame
  box(g, 2.05, 1.04, 0.085, wood, 0, 1.74, 0);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.985), toon(0xffffff, { map: T.texSignboard(), grad: 'soft', emissive: 0x554a36, emissiveIntensity: 0.09 }));
  board.position.set(0, 1.74, 0.046); board.castShadow = false; board.receiveShadow = true; g.add(board);
  // wooden frame strips & corner brackets
  for (const sy of [-1, 1]) box(g, 2.13, 0.08, 0.11, woodD, 0, 1.74 + sy * 0.52, 0.01);
  for (const sx of [-1, 1]) box(g, 0.08, 1.1, 0.11, woodD, sx * 1.04, 1.74, 0.01);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) sphere(g, 0.025, toon(0x9b9b87, { grad: 'soft' }), sx * 0.96, 1.74 + sy * 0.45, 0.115, { ws: 6, hs: 4, cast: false });
  // small solar lamp hood above
  const hood = grp(g, 0.62, 2.33, 0.06);
  box(hood, 0.42, 0.045, 0.28, toon(0x3c6064, { grad: 'standard' }), 0, 0.09, 0, { rx: 0.2 });
  box(hood, 0.34, 0.02, 0.21, toon(0x4b7f88, { grad: 'soft' }), 0, 0.115, 0.01, { rx: 0.2 });
  box(hood, 0.05, 0.1, 0.05, woodD, 0, 0.03, -0.03);
  // rust drips on posts
  for (const sx of [-0.73, 0.73]) {
    for (let k = 0; k < 4; k++) ellipseWater(g, sx + (k - 1.5) * 0.02, 0.5 + k * 0.17, 0.03, 0.03 + k * 0.01, 0x9a6849, 0.25);
  }
  ctx.signboard = { x: S.x, z: S.z, topY: 2.3 };
}

// ------------------------------------------------------------------ vending machine
export function buildVending(scene, ctx) {
  const V = LAYOUT.vending;
  const g = grp(scene, V.x, Y, V.z, 0.05);
  const bodyMat = toon(0xbad4ce, { grad: 'soft' });
  const bodyDark = toon(0x3c6c70, { grad: 'standard' });
  const cream = toon(0xe6e2c8, { grad: 'soft' });
  // plinth, cabinet
  box(g, 0.96, 0.09, 0.78, toon(0x3f6064, { grad: 'deep' }), 0, 0.045, 0);
  roundedBox(g, 0.88, 1.82, 0.68, 0.065, bodyMat, 0, 0.99, 0);
  // side grime panels / chips
  box(g, 0.9, 0.26, 0.7, bodyDark, 0, 0.19, 0);
  for (const sx of [-1, 1]) {
    plane(g, 0.58, 1.64, toon(0xd8e2d8, { grad: 'soft', map: repeatTex(T.texPlaster('#d8e2d8', 0.9, 15), 0.6, 0.9) }), sx * 0.443, 0.99, 0, { ry: sx * Math.PI / 2 });
    // rust at the bottom side
    for (let k = 0; k < 8; k++) ellipseWater(g, sx * 0.444, 0.16 + k * 0.06, 0.015, 0.1 + k * 0.02, 0x966444, 0.28);
  }
  // glowing front panel
  const frontMat = new THREE.MeshBasicMaterial({ map: T.texVending(), toneMapped: false });
  const front = plane(g, 0.79, 1.68, frontMat, 0, 1.0, 0.346);
  // glassy highlight
  plane(g, 0.12, 1.35, new THREE.MeshBasicMaterial({ color: 0xfffbe3, transparent: true, opacity: 0.09, depthWrite: false }), -0.27, 1.32, 0.352, { rz: -0.12 });
  // frame lip
  for (const sx of [-1, 1]) box(g, 0.055, 1.72, 0.07, bodyDark, sx * 0.425, 1.0, 0.335);
  box(g, 0.86, 0.055, 0.075, bodyDark, 0, 1.86, 0.34);
  box(g, 0.86, 0.07, 0.075, bodyDark, 0, 0.14, 0.34);
  // the warm lightbox glow, held above the machine
  const glowPlaneMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glowPlane = plane(g, 0.72, 0.2, glowPlaneMat, 0, 1.7, 0.36);
  glowPlane.layers.set(LAYER.FX);
  const halo = sprite(g, 0xffe3a0, 1.15, 0, 1.68, 0.48, 0.26, true);
  ctx.vendingGlow = glowPlaneMat;
  ctx.vendingHalo = halo;
  // rusty little rain canopy on brackets
  const canopy = grp(g, 0, 1.96, -0.02);
  const rustTex = repeatTex(T.texCorrugated('#96735c', 0.9, 44, false), 1.3, 0.8);
  const cm = box(canopy, 1.16, 0.065, 0.94, toon(0xffffff, { map: rustTex, grad: 'soft' }), 0, 0.04, 0.07, { rx: 0.1 });
  box(canopy, 1.19, 0.055, 0.07, toon(0x5b4e3e, { grad: 'deep' }), 0, 0.015, 0.53, { cast: false });
  for (const sx of [-0.44, 0.44]) tube(canopy, [[sx, -0.05, -0.25], [sx, 0.02, 0.02], [sx, 0.005, 0.36]], 0.022, toon(0x5f5141, { grad: 'standard' }), { seg: 9, rseg: 5 });
  // small rust drip stains on the wall behind
  // coin return lever and a little sticker
  const lever = grp(g, -0.35, 0.85, 0.38);
  cyl(lever, 0.025, 0.035, 0.12, 8, toon(0xa6b7b3, { grad: 'soft' }), 0, 0, 0, { rx: Math.PI / 2 });
  box(lever, 0.09, 0.035, 0.035, toon(0x3b5558, { grad: 'standard' }), 0, 0, 0.08);
  // a cigarette butt/leaf and damp foot stain
  ellipseWater(g, 0.2, 0.008, 0.34, 0.34, 0x4c7c7d, 0.2);
  // a small recycling crate beside the machine
  const bin = grp(g, 0.68, 0, 0.1, -0.12);
  box(bin, 0.38, 0.45, 0.34, toon(0x4b8ea2, { grad: 'standard' }), 0, 0.225, 0);
  box(bin, 0.41, 0.05, 0.37, toon(0x2f6b83, { grad: 'deep' }), 0, 0.46, 0);
  box(bin, 0.2, 0.035, 0.025, basic(0x1c3f50), 0, 0.325, 0.178, { cast: false });
  for (let k = 0; k < 3; k++) sphere(bin, 0.035, basic([0xe5f2ec, 0xf0cf6e, 0xedf2e0][k], { transparent: true, opacity: 0.8 }), -0.1 + k * 0.08, 0.49, 0.02 + (k % 2) * 0.06, { ws: 6, hs: 4, cast: false });
}
