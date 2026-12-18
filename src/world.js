// Diorama base, L-shaped quay, basin walls, stairs, slipway, breakwater,
// red-and-white lighthouse, tetrapods and the underwater seabed.
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, glassMat, glowMat, box, boxB, cyl, sphere, torus, tube, plane,
  groundRect, grp, sprite, cable, addBeam, setLayer, canvasTex, repeatTex, mulberry32, clamp, lerp, smoothstep, TAU,
} from './core.js';
import * as T from './textures.js';
import { LAYOUT } from './layout.js';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

const B = LAYOUT.base;
const Y = B.topY;
const WY = B.waterY;
const BOT = B.bottomY;

// ---------------------------------------------------------------- small helpers
export function addFoamSprite(ctx, x, z, scale = 1, opacity = 0.55, y = 0.06) {
  const mat = new THREE.SpriteMaterial({
    map: ctx.foamTex || (ctx.foamTex = T.texFoam()),
    color: 0xf6fdf7, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: true,
  });
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.set(scale, scale * 0.66, 1);
  s.layers.set(LAYER.FX);
  s.renderOrder = 4;
  if (ctx.scene) ctx.scene.add(s);
  ctx.foamSprites = ctx.foamSprites || [];
  ctx.foamSprites.push({ sprite: s, baseX: x, baseZ: z, baseScale: scale, baseOpacity: opacity, phase: x * 1.7 + z * 0.83 + (ctx.foamSprites.length * 0.37), y });
  return s;
}
export function attachFoam(ctx, parent) {
  if (!ctx.foamSprites) return;
  for (const f of ctx.foamSprites) {
    if (!f.sprite.parent) parent.add(f.sprite);
  }
}

function wallPlane(parent, tex, w, h, x, y, z, ry, repeatX, opts = {}) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    toon(0xd8dfd9, { map: repeatTex(tex, repeatX, opts.repeatY || 1), side: THREE.DoubleSide, grad: opts.grad || 'soft' })
  );
  m.position.set(x, y, z); m.rotation.y = ry;
  m.receiveShadow = opts.recv !== false; m.castShadow = !!opts.cast;
  parent.add(m);
  return m;
}

function hazardRunX(parent, x0, x1, z, opts = {}) {
  const len = x1 - x0;
  const hz = opts.tex;
  const tex = repeatTex(hz, len / 0.9, 1);
  const mat = toon(0xffffff, { map: tex, grad: 'soft' });
  const y = opts.y ?? Y;
  const h = opts.h ?? 0.115, w = opts.w ?? 0.23;
  const m = box(parent, len, h, w, mat, (x0 + x1) / 2, y + h / 2, z);
  m.castShadow = true;
  // worn bolt heads
  const iron = toon(PAL.ironMid, { grad: 'deep' });
  for (let x = x0 + 0.35; x < x1 - 0.15; x += 1.05) sphere(parent, 0.022, iron, x, y + h + 0.004, z, { ws: 6, hs: 4, cast: false, sy: 0.5 });
  return m;
}
function hazardRunZ(parent, z0, z1, x, opts = {}) {
  const len = z1 - z0;
  const hz = opts.tex;
  const tex = repeatTex(hz, 1, len / 0.9);
  const mat = toon(0xffffff, { map: tex, grad: 'soft' });
  const y = opts.y ?? Y;
  const h = opts.h ?? 0.115, w = opts.w ?? 0.23;
  const m = box(parent, w, h, len, mat, x, y + h / 2, (z0 + z1) / 2);
  const iron = toon(PAL.ironMid, { grad: 'deep' });
  for (let z = z0 + 0.4; z < z1 - 0.15; z += 1.1) sphere(parent, 0.022, iron, x, y + h + 0.004, z, { ws: 6, hs: 4, cast: false, sy: 0.5 });
  return m;
}

function makeLadder(parent, x, yTop, z, facing, height = 2.15, width = 0.44, mat) {
  const g = grp(parent, x, yTop, z);
  // local: ladder descends from y=0, faces local +Z
  const railMat = mat || toon(0x9a5b3c, { grad: 'deep' });
  const hi = toon(0xc18058, { grad: 'soft' });
  for (const sx of [-1, 1]) {
    box(g, 0.045, height, 0.045, railMat, sx * width / 2, -height / 2, 0.05);
    box(g, 0.014, height * 0.96, 0.014, hi, sx * width / 2 - Math.sign(sx) * 0.024, -height / 2, 0.077, { cast: false });
  }
  for (let y = -0.16; y > -height + 0.08; y -= 0.27) {
    box(g, width - 0.02, 0.035, 0.04, railMat, 0, y, 0.075);
    box(g, width - 0.06, 0.011, 0.013, hi, 0, y + 0.022, 0.099, { cast: false });
  }
  // hooks over the cap
  for (const sx of [-1, 1]) {
    box(g, 0.05, 0.09, 0.25, railMat, sx * width / 2, 0.0, -0.07);
    box(g, 0.07, 0.045, 0.06, hi, sx * width / 2, 0.02, 0.08);
  }
  if (facing === 'x') g.rotation.y = Math.PI / 2;
  if (facing === 'negz') g.rotation.y = Math.PI;
  return g;
}

function makeMooringRing(parent, x, y, z, facing, mat) {
  const g = grp(parent, x, y, z);
  const iron = mat || toon(0x675b50, { grad: 'deep' });
  box(g, 0.22, 0.22, 0.035, toon(0x718b87, { grad: 'soft' }), 0, 0, 0.015);
  torus(g, 0.105, 0.032, iron, 0, -0.02, 0.07, { rseg: 8, tseg: 20 });
  if (facing === 'x') g.rotation.y = Math.PI / 2;
  if (facing === 'negz') g.rotation.y = Math.PI;
  return g;
}

// ---------------------------------------------------------------- base, L-quay, walls
export function buildBaseAndQuay(scene, ctx) {
  ctx.scene = scene;
  ctx.foamSprites = [];
  ctx.swayKelp = [];
  ctx.tetrapods = [];
  const topTex = T.texConcreteTop();
  const wallTex = T.texQuayWall();
  const hazardTex = T.texHazard();

  // --- base plinth & bottom
  box(scene, 24.22, 0.16, 24.22, toon(PAL.tealDark, { grad: 'deep' }), 0, BOT - 0.07, 0, { cast: false });
  box(scene, 24.06, 0.05, 24.06, toon(0x8b7d60, { grad: 'deep' }), 0, BOT + 0.02, 0, { cast: false });
  // thin brass line just above the plinth on the two camera-facing sides
  const brass = toon(PAL.brass, { grad: 'soft' });
  box(scene, 24.04, 0.028, 0.035, brass, 0, BOT + 0.12, 12.015, { cast: false });
  box(scene, 0.035, 0.028, 24.04, brass, 12.015, BOT + 0.12, 0, { cast: false });

  // --- quay deck (two slabs forming the L)
  const topMat = toon(0xd0dbd5, { map: topTex, grad: 'bright' });
  const southDeck = groundRect(scene, -12, 12, LAYOUT.southEdge, 12, Y + 0.002, topMat, { tile: 4.65 });
  southDeck.receiveShadow = true;
  const westDeck = groundRect(scene, -12, LAYOUT.westEdge, -12, LAYOUT.southEdge, Y + 0.002, topMat, { tile: 4.65 });
  westDeck.receiveShadow = true;

  // --- outer base side walls
  const H = Y - BOT, CY = (Y + BOT) / 2;
  wallPlane(scene, wallTex, 24, H, 0, CY, B.maxZ + 0.006, 0, 4);
  wallPlane(scene, wallTex, 24, H, -12.006, CY, 0, -Math.PI / 2, 4);
  wallPlane(scene, wallTex, 7.8, H, 12.006, CY, 8.1, Math.PI / 2, 2.6);
  wallPlane(scene, wallTex, 8.4, H, -7.8, CY, -12.006, Math.PI, 2.6);
  // thin wet basement course
  for (const [w, h, d, x, y, z] of [
    [24.025, 0.1, 0.04, 0, BOT + 0.11, 12.03], [0.04, 0.1, 24.025, 12.03, BOT + 0.11, 0],
    [0.04, 0.1, 24.025, -12.03, BOT + 0.11, 0], [24.025, 0.1, 0.04, 0, BOT + 0.11, -12.03],
  ]) box(scene, w, h, d, toon(0x54716d, { grad: 'deep' }), x, y, z, { cast: false });

  // --- inner quay basin walls
  wallPlane(scene, wallTex, 15.6, H, 4.2, CY, LAYOUT.southEdge - 0.006, Math.PI, 2.7);
  wallPlane(scene, wallTex, 16.2, H, LAYOUT.westEdge - 0.006, CY, -3.9, Math.PI / 2, 2.8);

  // --- brass builder's plaque on the south face
  const plaqueMat = toon(0xffffff, { map: T.texPlaque(), grad: 'soft', emissive: 0x3a2a15, emissiveIntensity: 0.14 });
  const plaque = plane(scene, 2.55, 0.64, plaqueMat, 1.9, -0.48, 12.026);
  plaque.receiveShadow = true;
  for (const [dx, dy] of [[-1.1, 0.24], [1.1, 0.24], [-1.1, -0.24], [1.1, -0.24]]) {
    sphere(scene, 0.032, toon(0x6d5029, { grad: 'deep' }), 1.9 + dx, -0.48 + dy, 12.045, { ws: 7, hs: 5, sy: 0.4 });
  }

  // --- hazard-striped wheel-guard curbs along the water edge
  hazardRunX(scene, -3.6, 1.72, LAYOUT.southEdge + 0.11, { tex: hazardTex });
  hazardRunX(scene, 3.42, 4.02, LAYOUT.southEdge + 0.11, { tex: hazardTex });
  hazardRunX(scene, 6.02, 9.22, LAYOUT.southEdge + 0.11, { tex: hazardTex });
  hazardRunX(scene, 11.17, 11.98, LAYOUT.southEdge + 0.11, { tex: hazardTex });
  hazardRunZ(scene, -11.98, 4.12, LAYOUT.westEdge + 0.11, { tex: hazardTex });

  // --- ladders / rings
  makeLadder(scene, LAYOUT.westEdge + 0.055, 1.28, -6.15, 'x', 2.15, 0.44);
  makeLadder(scene, -1.62, 1.36, LAYOUT.breakwater.z + LAYOUT.breakwater.halfW + 0.055, 'z', 2.1, 0.42);
  makeMooringRing(scene, LAYOUT.westEdge + 0.05, 0.78, -3.45, 'x');
  makeMooringRing(scene, LAYOUT.westEdge + 0.05, 0.64, 3.25, 'x');
  makeMooringRing(scene, 7.1, 0.68, LAYOUT.southEdge - 0.05, 'negz');
  makeMooringRing(scene, 0.15, 0.8, LAYOUT.breakwater.z + LAYOUT.breakwater.halfW + 0.04, 'z');

  // --- barnacles & oysters clustered near the waterline
  const bMats = [toon(0xe9ead9, { grad: 'soft' }), toon(0xc9cebb, { grad: 'soft' }), toon(0x7e8270, { grad: 'deep' }), toon(0x9db5a0, { grad: 'soft' })];
  const addBarnacles = (mode, fixed, a0, a1, n, seed) => {
    const rng = mulberry32(seed);
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, rng());
      const yy = -0.36 + Math.pow(rng(), 1.8) * 0.72;
      const r = 0.022 + rng() * 0.055;
      const mat = bMats[(rng() * bMats.length) | 0];
      if (mode === 'x+') {
        const m = sphere(scene, r, mat, fixed + 0.012 + rng() * 0.032, yy, a, { ws: 6, hs: 4, cast: false, sy: 0.68, sx: 0.8 });
        m.rotation.z = -0.45 + rng() * 0.7;
      } else if (mode === 'z+') {
        const m = sphere(scene, r, mat, a, yy, fixed + 0.012 + rng() * 0.032, { ws: 6, hs: 4, cast: false, sy: 0.68, sx: 0.8 });
        m.rotation.x = 0.3 + rng() * 0.5;
      }
    }
  };
  addBarnacles('x+', LAYOUT.westEdge - 0.03, -6.8, -3.8, 36, 201);
  addBarnacles('x+', LAYOUT.westEdge - 0.03, 0.4, 3.9, 42, 202);
  addBarnacles('x+', LAYOUT.westEdge - 0.03, -2.6, 0.2, 24, 203);
  addBarnacles('z+', LAYOUT.breakwater.z + LAYOUT.breakwater.halfW - 0.02, -3.4, 0.3, 44, 204);
  addBarnacles('z+', LAYOUT.southEdge - 0.03 - 0.0001, 6.2, 9.1, 26, 205);

  // --- small kelp skirts on the walls
  const kelpGeo = new THREE.PlaneGeometry(0.085, 1, 1, 4);
  kelpGeo.translate(0, -0.5, 0);
  const kelpMats = [toon(0x3d8a63, { grad: 'foliage', side: THREE.DoubleSide }), toon(0x5ca674, { grad: 'foliage', side: THREE.DoubleSide }), toon(0x2f7560, { grad: 'foliage', side: THREE.DoubleSide })];
  const addKelp = (x, z, normal, n, seed, maxLen = 0.95) => {
    const rng = mulberry32(seed);
    for (let i = 0; i < n; i++) {
      const len = maxLen * (0.55 + rng() * 0.55);
      const pivot = grp(scene, x + (rng() - 0.5) * 0.32, 0.18 + rng() * 0.15, z + (rng() - 0.5) * 0.32);
      const mesh = new THREE.Mesh(kelpGeo, kelpMats[(rng() * kelpMats.length) | 0]);
      mesh.scale.set(0.8 + rng() * 0.8, len, 1);
      mesh.rotation.y = normal === 'x' ? Math.PI / 2 : 0;
      mesh.castShadow = false; mesh.receiveShadow = true;
      pivot.add(mesh);
      const axis = normal === 'x' ? 'z' : 'x';
      ctx.swayKelp.push({ pivot, axis, base: normal === 'x' ? 0.14 : 0.1, amp: 0.13 + rng() * 0.12, phase: rng() * TAU, speed: 0.9 + rng() * 0.7 });
    }
  };
  addKelp(LAYOUT.westEdge + 0.07, -5.1, 'x', 5, 301, 0.95);
  addKelp(LAYOUT.westEdge + 0.07, -1.1, 'x', 4, 302, 0.85);
  addKelp(LAYOUT.westEdge + 0.07, 2.35, 'x', 5, 303, 0.9);
  addKelp(LAYOUT.breakwater.z + LAYOUT.breakwater.halfW + 0.04, -0.85, 'z', 5, 304, 0.82);
  addKelp(LAYOUT.breakwater.z + LAYOUT.breakwater.halfW + 0.04, 0.05, 'z', 4, 305, 0.68);

  // --- small rusted wall fittings near the warehouse
  for (const [x, z] of [[-4.1, -0.9], [-4.1, 0.1], [-4.1, 1.1]]) {
    box(scene, 0.08, 0.22, 0.12, toon(0x82583f, { grad: 'deep' }), x, Y + 0.28, z, { cast: false });
  }

  ctx.updaters = ctx.updaters || [];
  ctx.updaters.push((t, env) => {
    const w = clamp(env?.windDock ?? 0.25, 0, 1.6);
    for (const k of ctx.swayKelp) {
      k.pivot.rotation[k.axis] = k.base + Math.sin(t * k.speed + k.phase) * k.amp * (0.75 + 0.35 * w) + Math.sin(t * 2.1 + k.phase * 2.1) * 0.04;
    }
  });
}

// ---------------------------------------------------------------- stairs, boarding platform, slipway
export function buildStairsAndSlipway(scene, ctx) {
  const topMat = toon(0xd9e2da, { grad: 'bright' });
  const sideMat = toon(0xaebfba, { grad: 'standard' });
  const darkMat = toon(0x8aa6a1, { grad: 'standard' });
  const iron = toon(PAL.ironMid, { grad: 'deep' });
  const teal = toon(PAL.tealDark, { grad: 'standard' });

  // --- five shallow steps descending into the basin
  const steps = [
    [1.23, 3.93, 4.205], [1.01, 3.68, 3.93], [0.79, 3.43, 3.68], [0.57, 3.18, 3.43], [0.37, 2.93, 3.18], [0.19, 2.69, 2.93],
  ];
  const sx0 = LAYOUT.stairs.x0, sx1 = LAYOUT.stairs.x1;
  steps.forEach(([top, z0, z1], i) => {
    const wet = i > 2;
    const m = box(scene, sx1 - sx0, top - (-0.35), z1 - z0, wet ? darkMat : sideMat, (sx0 + sx1) / 2, (top - 0.35) / 2, (z0 + z1) / 2, { cast: i < 3 });
    // bright wet top nosing
    box(scene, sx1 - sx0 - 0.03, 0.035, z1 - z0 - 0.03, wet ? toon(0x9dbab5, { grad: 'bright' }) : topMat, (sx0 + sx1) / 2, top + 0.012, (z0 + z1) / 2, { cast: false });
    // hazard nosing stripe on the top two steps only, worn
    if (i < 2) {
      const stripe = box(scene, sx1 - sx0 - 0.16, 0.012, 0.075, toon(0xd9bc54, { grad: 'soft' }), (sx0 + sx1) / 2, top + 0.036, z1 - 0.08, { cast: false });
    }
  });
  // stair cheeks
  for (const x of [sx0 - 0.05, sx1 + 0.05]) {
    const g = grp(scene, x, 0, 3.44);
    box(g, 0.1, 0.7, 1.55, sideMat, 0, 0.16, 0, { rx: 0.62, cast: true });
  }
  // simple teal pipe handrail either side
  for (const x of [sx0 - 0.09, sx1 + 0.09]) {
    const pts = [[x, 1.9, 4.05], [x, 1.62, 3.65], [x, 1.25, 3.2], [x, 0.95, 2.88]];
    tube(scene, pts, 0.028, teal, { seg: 22, rseg: 6 });
    for (const [px, py, pz] of [[x, 1.5, 4.05], [x, 1.22, 3.55], [x, 0.9, 3.02]]) {
      cyl(scene, 0.03, 0.04, py - 0.75, 7, teal, px, (py + 0.75) / 2, pz);
    }
  }
  addFoamSprite(ctx, 2.58, 2.67, 1.5, 0.6);
  addFoamSprite(ctx, 2.1, 2.82, 0.8, 0.44);
  addFoamSprite(ctx, 3.12, 2.86, 0.72, 0.4);

  // --- low boarding platform next to the steps
  const P = LAYOUT.platform;
  const px = (P.x0 + P.x1) / 2, pz = (P.z0 + P.z1) / 2;
  // main slab
  box(scene, P.x1 - P.x0, 0.16, 1.02, sideMat, px, P.y - 0.06, 3.27);
  box(scene, P.x1 - P.x0 - 0.12, 0.03, 0.95, topMat, px, P.y + 0.025, 3.27, { cast: false });
  // step up to the quay
  box(scene, 1.36, 0.52, 0.42, sideMat, px, P.y + 0.11, 3.98);
  box(scene, 1.38, 0.035, 0.4, topMat, px, P.y + 0.39, 3.98, { cast: false });
  box(scene, 1.22, 0.014, 0.065, toon(0xd9bc54, { grad: 'soft' }), px, P.y + 0.416, 4.13, { cast: false });
  // support stilts and cross-braces
  for (const [sx, sz] of [[P.x0 + 0.12, 2.96], [P.x1 - 0.12, 2.96], [P.x0 + 0.12, 3.72], [P.x1 - 0.12, 3.72]]) {
    cyl(scene, 0.065, 0.075, 0.95, 8, darkMat, sx, 0.28, sz);
    sphere(scene, 0.075, toon(PAL.iron, { grad: 'deep' }), sx, 0.76, sz, { ws: 8, hs: 5 });
  }
  box(scene, 0.055, 0.06, 0.86, toon(0x70533b, { grad: 'deep' }), P.x0 + 0.15, 0.14, 3.34);
  // painted edge & cleats
  const hz2 = repeatTex(T.texHazard(), 1.9, 1);
  box(scene, P.x1 - P.x0, 0.085, 0.13, toon(0xffffff, { map: hz2, grad: 'soft' }), px, P.y + 0.01, P.z0 + 0.065);
  for (const sx of [P.x0 + 0.18, P.x1 - 0.18]) {
    const cleat = grp(scene, sx, P.y + 0.04, P.z0 + 0.16);
    box(cleat, 0.08, 0.06, 0.24, iron, 0, 0.03, 0);
    box(cleat, 0.36, 0.055, 0.07, iron, 0, 0.105, 0);
    for (const dx of [-0.13, 0.13]) cyl(cleat, 0.028, 0.036, 0.11, 6, iron, dx, 0.05, 0);
  }
  // old tire fender hanging off the platform edge
  const tireMat = toon(0x2c3d3f, { grad: 'deep' });
  const ft = torus(scene, 0.22, 0.09, tireMat, P.x0 + 0.32, 0.33, P.z0 - 0.12, { rseg: 8, tseg: 20 });
  ft.rotation.x = 0.25; ft.rotation.z = 0.1;
  cable(scene, [P.x0 + 0.32, P.y - 0.05, P.z0 + 0.12], [P.x0 + 0.32, 0.56, P.z0 - 0.12], 0.02, 0.022, toon(0xb27c4d, { grad: 'soft' }), { seg: 6 });
  // coiled rope on the platform
  for (let i = 0; i < 4; i++) torus(scene, 0.17 - i * 0.012, 0.026, toon(0xc98a51, { grad: 'soft' }), P.x1 - 0.4, P.y + 0.055 + i * 0.032, 3.28, { rx: Math.PI / 2, rz: 0.02 * i, cast: false });
  addFoamSprite(ctx, 4.65, 2.72, 1.15, 0.5);
  addFoamSprite(ctx, 5.34, 2.7, 0.95, 0.46);

  // --- concrete slipway ramp (スロープ) descending to the water
  const S = LAYOUT.slipway;
  const rampAngle = Math.atan2(S.yTop - S.yLow, S.z1 - S.z0);
  const slopeLen = Math.hypot(S.yTop - S.yLow, S.z1 - S.z0);
  const rampTex = repeatTex(T.texConcreteTop(8), 0.9, 0.85);
  const rampMat = toon(0xffffff, { map: rampTex, grad: 'bright' });
  const ramp = box(scene, S.x1 - S.x0, 0.17, slopeLen, rampMat, (S.x0 + S.x1) / 2, (S.yTop + S.yLow) / 2 - 0.07, (S.z0 + S.z1) / 2, { rx: rampAngle, cast: true });
  // textured side skirting, follows the ramp
  for (const sx of [S.x0 - 0.01, S.x1 + 0.01]) {
    const sk = grp(scene, sx, 0.34, 3.52);
    box(sk, 0.16, 0.72, slopeLen, sideMat, 0, 0, 0, { rx: rampAngle, cast: true });
    // yellow-black warning edge along the ramp
    box(sk, 0.09, 0.035, slopeLen - 0.08, toon(0xe2c143, { grad: 'soft' }), 0.02, 0.45, 0, { rx: rampAngle, cast: false });
  }
  // wet, darker lower half / algae streak
  plane(scene, S.x1 - S.x0 - 0.22, 0.68, new THREE.MeshBasicMaterial({ color: 0x4e8e8a, transparent: true, opacity: 0.18, depthWrite: false }), (S.x0 + S.x1) / 2, 0.43, 3.06, { rx: -Math.PI / 2 + rampAngle, ry: 0, cast: false });
  // drainage grooves across the ramp
  for (let i = 0; i < 4; i++) {
    box(scene, S.x1 - S.x0 - 0.36, 0.016, 0.035, darkMat, (S.x0 + S.x1) / 2, 0.86 - i * 0.2, 3.98 - i * 0.29, { rx: rampAngle, cast: false });
  }
  // posts at foot of ramp
  for (const x of [S.x0 + 0.16, S.x1 - 0.16]) {
    cyl(scene, 0.055, 0.06, 1.1, 8, toon(0xe9e4cf, { grad: 'soft' }), x, 0.48, 2.77);
    sphere(scene, 0.065, toon(PAL.coral, { grad: 'standard' }), x, 1.045, 2.77, { ws: 8, hs: 5 });
  }
  addFoamSprite(ctx, 10.2, 2.66, 1.5, 0.58);
  addFoamSprite(ctx, 9.55, 2.82, 0.72, 0.4);
  addFoamSprite(ctx, 10.92, 2.86, 0.7, 0.38);

  // hazard bollard at ramp head
  hazardRunX(scene, 9.25, 9.42, 4.28, { tex: T.texHazard(), w: 0.2 });
  hazardRunX(scene, 11.04, 11.18, 4.28, { tex: T.texHazard(), w: 0.2 });
}

// ---------------------------------------------------------------- tetrapods
let _tetraGeo = null;
function tetrapodGeometry() {
  if (_tetraGeo) return _tetraGeo;
  const dirs = [
    new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, -1, -1),
    new THREE.Vector3(-1, 1, -1), new THREE.Vector3(-1, -1, 1),
  ].map(v => v.normalize());
  const geos = [];
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4();
  for (const dir of dirs) {
    const leg = new THREE.CylinderGeometry(0.15, 0.25, 0.95, 7, 2);
    leg.translate(0, 0.44, 0);
    q.setFromUnitVectors(up, dir);
    m.makeRotationFromQuaternion(q);
    leg.applyMatrix4(m);
    geos.push(leg);
  }
  geos.push(new THREE.SphereGeometry(0.29, 9, 7));
  const merged = mergeGeometries(geos, false);
  merged.computeVertexNormals();
  _tetraGeo = merged;
  return merged;
}

function placeTetrapods(scene, ctx) {
  const geo = tetrapodGeometry();
  const mat = toon(0x9fb4ae, { grad: 'soft' });
  const matWet = toon(0x7d9994, { grad: 'standard' });
  const spots = [
    [2.34, -6.88, 0.86, 0.4, 0.12, 0], [2.56, -7.56, 0.94, 1.2, 0.18, 1], [2.52, -8.38, 0.88, 2.2, 0.1, 0],
    [2.62, -9.22, 0.8, 3.12, 0.2, 1], [2.05, -9.66, 0.76, 0.7, 0.1, 0], [1.2, -9.35, 0.7, 1.9, 0.13, 1],
    [0.35, -9.36, 0.66, 2.8, 0.14, 0], [-0.55, -9.2, 0.6, 1.35, 0.12, 0],
    [7.44, -4.02, 0.58, 0.5, 0.15, 0], [6.95, -4.22, 0.5, 2.0, 0.18, 1],
  ];
  for (const [x, z, sc, ry, tilt, wet] of spots) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo, wet ? matWet : mat);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    g.position.set(x, 0.0 + Math.sin(x * 2.1) * 0.035, z);
    g.rotation.set(tilt, ry, tilt * 0.5 + 0.06);
    g.scale.setScalar(sc);
    scene.add(g);
    ctx.tetrapods.push({ group: g, baseY: g.position.y, phase: x * 1.4 + z * 2.2 });
    addFoamSprite(ctx, x + 0.25 * Math.sign(x + 0.1), z + 0.22, 1.25 * sc + 0.55, 0.58);
    addFoamSprite(ctx, x - 0.25, z - 0.18, 0.78 * sc + 0.42, 0.42);
  }
}

// ---------------------------------------------------------------- breakwater + lighthouse
export function buildBreakwaterAndLighthouse(scene, ctx) {
  const BW = LAYOUT.breakwater, LH = LAYOUT.lighthouse;
  const wallTex = T.texQuayWall();
  const topTex = T.texConcreteTop(12);
  const hazardTex = T.texHazard();
  const topMat = toon(0xd9e1dc, { map: topTex, grad: 'bright' });
  const H = BW.topY - BOT, CY = (BW.topY + BOT) / 2;
  const bodyTop = 1.462;

  // ----- breakwater body
  const bx0 = BW.x0, bx1 = BW.x1, bz = BW.z, hw = BW.halfW;
  wallPlane(scene, wallTex, bx1 - bx0, H, (bx0 + bx1) / 2, CY, bz + hw + 0.005, 0, 1.9);
  wallPlane(scene, wallTex, bx1 - bx0, H, (bx0 + bx1) / 2, CY, bz - hw - 0.005, Math.PI, 1.9);
  groundRect(scene, bx0, bx1 + 0.08, bz - hw, bz + hw, bodyTop, topMat, { tile: 3.8 });
  box(scene, bx1 - bx0, 0.02, hw * 2 - 0.02, toon(0xa9bcb7, { grad: 'soft' }), (bx0 + bx1) / 2, bodyTop + 0.002, bz, { cast: false, recv: false });
  hazardRunX(scene, bx0 + 0.3, bx1 - 0.18, bz + hw - 0.12, { y: BW.topY, h: 0.1, w: 0.18, tex: hazardTex });

  // ----- round head
  const headTex = repeatTex(wallTex, 2.6, 1);
  const headSide = new THREE.Mesh(
    new THREE.CylinderGeometry(BW.headR - 0.02, BW.headR, H, 44, 1, true),
    toon(0xffffff, { map: headTex, side: THREE.DoubleSide, grad: 'soft' })
  );
  headSide.position.set(BW.headX, CY, BW.headZ);
  headSide.castShadow = true; headSide.receiveShadow = true;
  scene.add(headSide);
  const headTopGeo = new THREE.CircleGeometry(BW.headR, 44);
  headTopGeo.rotateX(-Math.PI / 2);
  const headTop = new THREE.Mesh(headTopGeo, toon(0xdae2dd, { map: repeatTex(topTex, 0.85, 0.85), grad: 'bright' }));
  headTop.position.set(BW.headX, bodyTop + 0.006, BW.headZ);
  headTop.receiveShadow = true; scene.add(headTop);
  // a low parapet / curb ring around the seaward half of the head
  for (let i = 0; i < 15; i++) {
    const a = -0.35 + i * 0.22;
    const x = BW.headX + Math.cos(a) * (BW.headR - 0.11), z = BW.headZ + Math.sin(a) * (BW.headR - 0.11);
    box(scene, 0.28, 0.16, 0.16, toon(0xaabdb8, { grad: 'soft' }), x, bodyTop + 0.09, z, { ry: -a + Math.PI / 2, cast: false });
  }
  // low bollard and a coiled rope at the landing
  const iron = toon(PAL.iron, { grad: 'deep' });
  cyl(scene, 0.11, 0.15, 0.45, 12, iron, -0.05, bodyTop + 0.23, bz - 0.22);
  sphere(scene, 0.15, iron, -0.05, bodyTop + 0.48, bz - 0.22, { ws: 12, hs: 8, sy: 0.7 });
  for (let i = 0; i < 4; i++) torus(scene, 0.18 - i * 0.01, 0.03, toon(0xc28a54, { grad: 'soft' }), 0.22, bodyTop + 0.05 + i * 0.036, bz - 0.05, { rx: Math.PI / 2, cast: false });

  // lifebuoy on the parapet post
  {
    const g = grp(scene, 0.62, bodyTop, bz - 0.56);
    cyl(g, 0.028, 0.038, 0.82, 8, toon(PAL.tealDark, { grad: 'standard' }), 0, 0.41, 0);
    const ring = torus(g, 0.21, 0.065, toon(PAL.orange, { grad: 'standard' }), 0, 0.88, 0.055, { rseg: 8, tseg: 24 });
    for (const ang of [0.35, 1.9, 3.5, 5.1]) {
      const arc = torus(g, 0.21, 0.069, toon(0xf5f0df, { grad: 'bright' }), 0, 0.88, 0.055, { rseg: 8, tseg: 8, arc: 0.52, rz: ang });
    }
    torus(g, 0.263, 0.013, toon(0xd8c496, { grad: 'soft' }), 0, 0.88, 0.055, { rseg: 5, tseg: 24, cast: false });
  }

  // ----- lighthouse
  const lhx = LH.x, lhz = LH.z, baseY = LH.baseY;
  // stepped circular plinth
  cyl(scene, 0.82, 0.94, 0.22, 28, toon(0xd2dcd5, { grad: 'soft' }), lhx, baseY + 0.11, lhz);
  cyl(scene, 0.68, 0.76, 0.16, 28, toon(0xe5e9dd, { grad: 'bright' }), lhx, baseY + 0.3, lhz);
  // tower shaft with painted stripes
  const towerPivot = grp(scene, lhx, baseY + 0.38, lhz);
  const towerH = LH.height;
  const towerMat = toon(0xffffff, { map: T.texLighthouse(), grad: 'soft' });
  const tower = cyl(towerPivot, 0.31, 0.53, towerH, 28, towerMat, 0, towerH / 2, 0, { cast: true });
  // plinth collar
  torus(towerPivot, 0.535, 0.045, toon(0xd6dfd8, { grad: 'soft' }), 0, 0.12, 0, { rx: Math.PI / 2, rseg: 8, tseg: 28 });
  // little sea-green door facing the quay
  const door = roundedDoor(towerPivot, lhx, baseY + 0.38, lhz, 0.55);
  // a tiny round window and a warm light over the door
  sphere(towerPivot, 0.075, toon(0x2b626a, { grad: 'deep' }), 0.0, 1.06, 0.47, { ws: 10, hs: 8, sy: 1.1, sx: 0.8, cast: false });
  torus(towerPivot, 0.09, 0.022, toon(0xe3ddc2, { grad: 'soft' }), 0, 1.06, 0.48, { rseg: 6, tseg: 18 });
  // painted registration band near the top
  torus(towerPivot, 0.34, 0.04, toon(0x2e5d63, { grad: 'standard' }), 0, 2.35, 0, { rx: Math.PI / 2, rseg: 6, tseg: 28 });

  const gy = baseY + 0.38 + towerH + 0.1;
  const galleryMat = toon(PAL.tealDark, { grad: 'standard' });
  const galleryLight = toon(0x3e7b80, { grad: 'soft' });
  cyl(scene, 0.64, 0.7, 0.14, 28, galleryMat, lhx, gy, lhz);
  // corbels under gallery
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU + 0.15;
    box(scene, 0.09, 0.17, 0.17, galleryLight, lhx + Math.cos(a) * 0.42, gy - 0.15, lhz + Math.sin(a) * 0.42, { ry: -a, rz: 0.25 });
  }
  // railing posts and rings
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    cyl(scene, 0.018, 0.024, 0.48, 6, galleryMat, lhx + Math.cos(a) * 0.58, gy + 0.31, lhz + Math.sin(a) * 0.58);
  }
  torus(scene, 0.58, 0.028, galleryMat, lhx, gy + 0.55, lhz, { rx: Math.PI / 2, rseg: 6, tseg: 32 });
  torus(scene, 0.58, 0.018, galleryMat, lhx, gy + 0.33, lhz, { rx: Math.PI / 2, rseg: 6, tseg: 32 });

  // lantern room
  const ly = gy + 0.37;
  const glassCyl = cyl(scene, 0.31, 0.31, 0.5, 20, glassMat(0xffedbe, 0.32), lhx, ly, lhz, { cast: false });
  glassCyl.layers.set(LAYER.GLASS);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    box(scene, 0.035, 0.52, 0.035, galleryMat, lhx + Math.cos(a) * 0.315, ly, lhz + Math.sin(a) * 0.315, { cast: false });
  }
  torus(scene, 0.335, 0.035, galleryMat, lhx, ly - 0.26, lhz, { rx: Math.PI / 2, rseg: 6, tseg: 24 });
  torus(scene, 0.335, 0.035, galleryMat, lhx, ly + 0.26, lhz, { rx: Math.PI / 2, rseg: 6, tseg: 24 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1c7, emissive: 0xffc66d, emissiveIntensity: 0.45, roughness: 0.35 });
  sphere(scene, 0.135, lampMat, lhx, ly + 0.01, lhz, { ws: 14, hs: 10, cast: false });
  // lamp pedestal
  cyl(scene, 0.06, 0.09, 0.15, 10, toon(0x3c4f4e, { grad: 'deep' }), lhx, ly - 0.16, lhz);
  const halo = sprite(scene, 0xffdf9d, 1.55, lhx, ly + 0.02, lhz, 0, true);
  halo.layers.set(LAYER.FX);

  // roof and finial
  const roofY = ly + 0.34;
  cyl(scene, 0.37, 0.4, 0.065, 24, toon(PAL.brickRed || 0xc94e43, { grad: 'soft' }), lhx, roofY, lhz);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.44, 24, 1, false), toon(0xc64a40, { grad: 'standard' }));
  roof.position.set(lhx, roofY + 0.235, lhz); roof.castShadow = true; scene.add(roof);
  cyl(scene, 0.028, 0.055, 0.19, 8, toon(0x315f62, { grad: 'standard' }), lhx, roofY + 0.54, lhz);
  sphere(scene, 0.07, toon(0xd8b36d, { grad: 'soft' }), lhx, roofY + 0.65, lhz, { ws: 10, hs: 8, sy: 1.1 });
  cyl(scene, 0.012, 0.012, 0.2, 5, iron, lhx, roofY + 0.79, lhz, { cast: false });

  // rotating beams (only visible when the lighthouse wakes in cloud shadow)
  const beamGroup = grp(scene, lhx, ly + 0.01, lhz);
  // soft feathered light beams built from two crossed, fading quads (no hard cone walls)
  const beamTex = canvasTex(256, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(255,238,190,0.95)'); g.addColorStop(0.16, 'rgba(255,234,179,0.62)');
    g.addColorStop(0.55, 'rgba(255,229,168,0.24)'); g.addColorStop(1, 'rgba(255,225,160,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const gy = ctx.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.42, 'rgba(0,0,0,1)'); gy.addColorStop(0.58, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = gy; ctx.fillRect(0, 0, w, h);
  }, { srgb: false, name: 'lighthouse-beam' });
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex, color: 0xffe9ba, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
  });
  const beamGeo = (() => {
    const pos = [], uv = [], idx = [];
    const x0 = 0.1, x1 = 5.8, w0 = 0.07, w1 = 0.92;
    const addPlane = (axis) => {
      const base = pos.length / 3;
      const pts = axis === 'z'
        ? [[x0, 0, -w0], [x0, 0, w0], [x1, 0, w1], [x1, 0, -w1]]
        : [[x0, -w0, 0], [x0, w0, 0], [x1, w1, 0], [x1, -w1, 0]];
      pts.forEach((p) => pos.push(...p));
      uv.push(0, 0, 0, 1, 1, 1, 1, 0);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    addPlane('z'); addPlane('y');
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  })();
  const beam1 = new THREE.Mesh(beamGeo, beamMat); beam1.layers.set(LAYER.FX); beam1.renderOrder = 7;
  const beam2 = new THREE.Mesh(beamGeo, beamMat); beam2.rotation.y = Math.PI; beam2.layers.set(LAYER.FX); beam2.renderOrder = 7;
  beamGroup.add(beam1, beam2);
  beamGroup.visible = false;
  ctx.lighthouse = { lampMat, halo, beamMat, beam: beamGroup, beam1, beam2 };

  // a little warm door lamp
  const doorLamp = sphere(scene, 0.04, basic(0xffdb95), lhx, baseY + 1.16, lhz + 0.52, { cast: false, ws: 6, hs: 5 });
  sprite(scene, 0xffd58c, 0.6, lhx, baseY + 1.16, lhz + 0.56, 0.42, true);

  // a small weathered sign on the head
  plane(scene, 0.52, 0.25, toon(0xffffff, { map: toonSignTex('太陽雨灯台', 'TAIYOU-U LIGHT'), grad: 'soft' }), 0.1, 2.05, bz - 0.88, { rx: -0.3 });

  placeTetrapods(scene, ctx);

  // water lapping around the head
  addFoamSprite(ctx, 2.43, -8.1, 2.1, 0.5);
  addFoamSprite(ctx, 1.4, -6.72, 1.7, 0.46);
  addFoamSprite(ctx, -0.4, -7.15, 1.3, 0.38);
  addFoamSprite(ctx, 2.9, -9.3, 1.6, 0.42);

  // little wall lamp on the breakwater + cable from the lighthouse
  box(scene, 0.06, 0.07, 0.06, toon(0x3b5b5d, { grad: 'deep' }), 0.05, bodyTop + 0.62, bz - 0.76, { cast: false });
  cable(scene, [0.05, bodyTop + 0.62, bz - 0.78], [lhx, baseY + 0.9, lhz + 0.5], 0.12, 0.02, toon(0x2e4448, { grad: 'deep' }), { seg: 8 });
}

function roundedDoor(parent, worldX, baseY, worldZ, zSurf) {
  // local door on the tower's south face; towerPivot is at (worldX, baseY, worldZ)
  const g = grp(parent, 0, 0.36, zSurf * 0 + 0.512);
  const mat = toon(0x275b63, { grad: 'standard' });
  const frame = toon(0xd6ddcf, { grad: 'soft' });
  box(g, 0.31, 0.47, 0.035, frame, 0, 0.24, 0.01);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.036, 18, 1, false, 0, Math.PI), frame);
  arch.rotation.x = Math.PI / 2; arch.rotation.z = Math.PI / 2; arch.position.set(0, 0.475, 0.013); arch.castShadow = false; g.add(arch);
  box(g, 0.24, 0.43, 0.045, mat, 0, 0.245, 0.025);
  const arch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.046, 18, 1, false, 0, Math.PI), mat);
  arch2.rotation.x = Math.PI / 2; arch2.rotation.z = Math.PI / 2; arch2.position.set(0, 0.46, 0.028); g.add(arch2);
  sphere(g, 0.022, toon(0xd8b36d, { grad: 'soft' }), 0.075, 0.25, 0.052, { ws: 6, hs: 5, cast: false });
  // little lintel lamp & step
  box(g, 0.32, 0.06, 0.14, toon(0xc3cec5, { grad: 'soft' }), 0, 0.0, 0.05);
  return g;
}

let _signCache = {};
export function toonSignTex(line1, line2) {
  const key = line1 + '|' + line2;
  if (_signCache[key]) return _signCache[key];
  _signCache[key] = canvasTex(384, 192, (ctx, w, h) => {
    ctx.fillStyle = '#e7dfc4'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#39686b'; ctx.lineWidth = 10; ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#2e5a60'; ctx.textAlign = 'center'; ctx.font = 'bold 54px "SimSun", serif';
    ctx.fillText(line1, w / 2, 91);
    ctx.font = 'bold 21px Consolas, monospace'; ctx.fillStyle = '#4d7474'; ctx.fillText(line2, w / 2, 134);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(123,85,55,0.23)'; ctx.fillRect(24 + i * 28, 24 + (i % 3) * 9, 4 + i % 5, 10 + i % 6); }
  }, { aniso: 8, name: 'small-sign' });
  return _signCache[key];
}

// ---------------------------------------------------------------- underwater seabed
export function buildSeabed(scene, ctx) {
  const sandMat = toon(0xffffff, { map: T.texSand(), grad: 'soft', color: 0xd7e0cf });
  groundRect(scene, LAYOUT.westEdge, 12, -12, LAYOUT.southEdge, -1.66, sandMat, { tile: 4.2 });
  // dark shadowed water-bottom band near the walls
  const edgeBand = new THREE.MeshBasicMaterial({ color: 0x3f7778, transparent: true, opacity: 0.18, depthWrite: false });
  groundRect(scene, LAYOUT.westEdge, 12, LAYOUT.southEdge - 0.65, LAYOUT.southEdge, -1.652, edgeBand);
  groundRect(scene, LAYOUT.westEdge, LAYOUT.westEdge + 0.7, -12, LAYOUT.southEdge, -1.652, edgeBand);

  const rng = mulberry32(411);
  const stoneMats = [
    toon(0x9ba99e, { grad: 'soft' }), toon(0xd6cfb5, { grad: 'soft' }), toon(0x6d8c8b, { grad: 'standard' }),
    toon(0xbfb59b, { grad: 'soft' }), toon(0x7d9690, { grad: 'standard' }),
  ];
  // hand-placed stones; extra density along the cutaway side
  const stones = [
    [11.0, 2.95, 0.2], [10.42, 2.22, 0.16], [9.72, 2.02, 0.25], [11.3, 1.15, 0.17], [10.9, -1.35, 0.22],
    [9.46, -2.25, 0.28], [10.55, -3.35, 0.21], [8.82, 3.58, 0.16], [8.2, -0.55, 0.2], [11.42, 3.35, 0.18],
    [7.1, 1.25, 0.16], [5.3, 3.45, 0.2], [4.3, -2.25, 0.16], [2.5, 0.55, 0.2], [6.3, -3.3, 0.15],
    [0.8, 0.25, 0.18], [1.2, -5.1, 0.2], [3.3, 3.1, 0.13], [-1.2, 1.7, 0.15], [6.6, 2.7, 0.1],
    [8.5, 0.55, 0.11], [9.22, 0.15, 0.1], [10.25, 1.32, 0.09], [11.1, -2.55, 0.12], [7.9, 2.8, 0.12],
  ];
  stones.forEach(([x, z, r], i) => {
    const g = new THREE.IcosahedronGeometry(r * (0.8 + rng() * 0.55), 1);
    g.scale(1.15, 0.64 + rng() * 0.3, 0.9 + rng() * 0.3);
    const m = new THREE.Mesh(g, stoneMats[i % stoneMats.length]);
    m.position.set(x, -1.6 + r * 0.28, z);
    m.rotation.set(rng() * 0.7, rng() * TAU, rng() * 0.7);
    m.castShadow = false; m.receiveShadow = true;
    scene.add(m);
  });
  for (let i = 0; i < 60; i++) {
    const x = -3 + rng() * 14.6, z = -3.5 + rng() * 7.3, r = 0.025 + rng() * 0.055;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), stoneMats[(rng() * stoneMats.length) | 0]);
    m.position.set(x, -1.64 + r * 0.3, z); m.scale.y = 0.6; m.rotation.y = rng() * TAU; m.castShadow = false; m.receiveShadow = true;
    scene.add(m);
  }

  // ----- old tire lying in the sand
  {
    const tireMat = toon(0x293c3d, { grad: 'deep' });
    const trimMat = toon(0x465b58, { grad: 'standard' });
    const g = grp(scene, 10.02, -1.41, 0.95);
    g.rotation.set(0.15, 0.55, 0.2);
    const tire = torus(g, 0.37, 0.155, tireMat, 0, 0, 0, { rx: Math.PI / 2, rseg: 10, tseg: 26, cast: false });
    const rim = torus(g, 0.23, 0.045, trimMat, 0, 0.01, 0, { rx: Math.PI / 2, rseg: 7, tseg: 24, cast: false });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      box(g, 0.13, 0.045, 0.075, tireMat, Math.cos(a) * 0.47, 0.08, Math.sin(a) * 0.47, { ry: -a, cast: false });
    }
    // a climbing strand of weed
    ellipseDecal(g, 0.5, 0.02, 0.3, 0.16, 0x5c9667, 0.35);
  }

  // ----- ancient anchor chain & anchor
  {
    const iron = toon(0x565c55, { grad: 'deep' });
    const rust = toon(0x925f43, { grad: 'standard' });
    const pts = [
      new THREE.Vector3(8.22, -1.55, 2.42), new THREE.Vector3(8.7, -1.58, 1.85), new THREE.Vector3(9.08, -1.58, 1.12),
      new THREE.Vector3(9.35, -1.59, 0.24), new THREE.Vector3(9.68, -1.58, -0.55), new THREE.Vector3(9.92, -1.59, -1.12),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const links = 25;
    for (let i = 0; i < links; i++) {
      const u = i / (links - 1);
      const p = curve.getPointAt(u), tan = curve.getTangentAt(u);
      const link = torus(scene, 0.075, 0.022, i % 3 === 0 ? rust : iron, p.x, p.y + 0.025 + Math.abs(Math.sin(i * 1.7)) * 0.025, p.z,
        { rx: Math.PI / 2 + (i % 2 ? 0.78 : 0.05), ry: Math.atan2(-tan.z, tan.x), rseg: 5, tseg: 10, cast: false });
    }
    // the anchor itself, half buried
    const g = grp(scene, 8.18, -1.48, 2.48);
    g.rotation.set(0.06, 0.55, 0.48);
    cyl(g, 0.042, 0.055, 0.86, 8, iron, 0, 0.06, 0, { rx: Math.PI / 2.2, cast: false });
    box(g, 0.52, 0.055, 0.08, rust, 0, 0.06, -0.33, { cast: false });
    torus(g, 0.28, 0.048, iron, 0, 0.0, 0.36, { rx: 0.05, arc: Math.PI, rz: Math.PI, rseg: 6, tseg: 16, cast: false });
    for (const sx of [-1, 1]) {
      const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 4), iron);
      fluke.position.set(sx * 0.28, 0.04, 0.37); fluke.rotation.set(0.2, 0, sx * 0.2); fluke.scale.z = 0.55; fluke.castShadow = false; g.add(fluke);
    }
    torus(g, 0.075, 0.025, rust, 0, 0.05, 0.42, { rx: 0.4, rseg: 5, tseg: 12, cast: false });
    // small encrusting pebbles on the anchor
    for (let i = 0; i < 6; i++) sphere(g, 0.035 + rng() * 0.025, stoneMats[i % stoneMats.length], (rng() - 0.5) * 0.3, 0.1, 0.2 + rng() * 0.25, { cast: false, ws: 5, hs: 4 });
  }

  // ----- half-buried sunken wooden crate
  {
    const g = grp(scene, 9.25, -1.54, -1.72);
    g.rotation.set(0.15, 0.35, 0.2);
    box(g, 0.55, 0.34, 0.42, toon(0xffffff, { map: repeatTex(T.texWoodPlanks(77, '#8e7251', '#5c4734'), 0.6, 0.5), grad: 'soft' }), 0, 0.02, 0, { cast: false });
    box(g, 0.59, 0.055, 0.46, toon(0x6d5137, { grad: 'deep' }), 0, 0.17, 0, { cast: false });
    box(g, 0.45, 0.055, 0.05, toon(0x6d5137, { grad: 'deep' }), 0, 0.22, 0, { ry: 0.2, cast: false });
    ellipseDecal(g, 0, 0.16, 0.38, 0.25, 0x6f9b72, 0.45);
  }

  // ----- starfish and shells
  const starMat = toon(0xe58454, { grad: 'standard' });
  const starPos = [[9.4, 2.9, 0.75], [10.72, 1.76, 0.55], [7.55, 0.35, 0.42], [10.55, -2.1, 0.58]];
  for (const [x, z, sc] of starPos) {
    const g = grp(scene, x, -1.6, z);
    g.rotation.y = x * 1.3;
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, r = (i % 2 ? 0.09 : 0.28) * sc;
      i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.045 * sc, bevelEnabled: true, bevelSize: 0.015 * sc, bevelThickness: 0.012 * sc, bevelSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, starMat); m.castShadow = false; m.receiveShadow = true; g.add(m);
    for (let i = 0; i < 5; i++) sphere(g, 0.018 * sc, toon(0xf7d69b, { grad: 'soft' }), Math.cos(i / 5 * TAU) * 0.12 * sc, 0.055 * sc, -Math.sin(i / 5 * TAU) * 0.12 * sc, { cast: false, ws: 5, hs: 4 });
  }
  // little shell fans
  for (let i = 0; i < 18; i++) {
    const x = 8.2 + rng() * 3.4, z = -3.6 + rng() * 6.8;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.045 + rng() * 0.03, 7, 4, 0, Math.PI), toon(rng() > 0.5 ? 0xeadcc0 : 0xcdbfa8, { grad: 'soft' }));
    m.position.set(x, -1.6, z); m.scale.set(1, 0.35, 0.9); m.rotation.y = rng() * TAU; m.castShadow = false; scene.add(m);
  }

  // ----- seagrass clusters (instanced-feel, but individually swayed)
  ctx.kelp = ctx.kelp || [];
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.055, 0); bladeShape.quadraticCurveTo(-0.075, 0.36, -0.02, 0.76);
  bladeShape.quadraticCurveTo(0.035, 0.95, 0.015, 1.06); bladeShape.quadraticCurveTo(0.07, 0.52, 0.065, 0);
  bladeShape.closePath();
  const bladeGeo = new THREE.ShapeGeometry(bladeShape, 5);
  bladeGeo.translate(0, 0, 0);
  const blades = [toon(0x4c9b68, { grad: 'foliage', side: THREE.DoubleSide }), toon(0x6eb579, { grad: 'foliage', side: THREE.DoubleSide }), toon(0x357e62, { grad: 'foliage', side: THREE.DoubleSide })];
  const clumps = [
    [10.55, 0.32, 7, 0.85, 0.24], [10.95, -1.15, 6, 0.72, 0.2], [9.62, -2.54, 8, 0.92, 0.3], [11.12, 2.85, 7, 0.78, 0.22],
    [8.75, 3.58, 6, 0.74, 0.3], [8.92, -2.88, 5, 0.65, 0.22], [5.9, 1.66, 6, 0.57, 0.28], [2.7, -2.5, 5, 0.5, 0.3],
    [4.75, -5.8, 4, 0.5, 0.3], [0.6, -5.1, 4, 0.48, 0.26],
  ];
  for (let ci = 0; ci < clumps.length; ci++) {
    const [cx, cz, n, h, spread] = clumps[ci];
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, rr = rng() * spread;
      const pivot = grp(scene, cx + Math.cos(a) * rr, -1.64, cz + Math.sin(a) * rr);
      const mesh = new THREE.Mesh(bladeGeo, blades[(rng() * blades.length) | 0]);
      mesh.scale.set((0.55 + rng() * 0.6) * (h / 0.8), h * (0.68 + rng() * 0.55), 1);
      mesh.rotation.y = rng() * TAU;
      mesh.castShadow = false; mesh.receiveShadow = true;
      pivot.add(mesh);
      ctx.kelp.push({ pivot, baseX: pivot.rotation.x, baseZ: pivot.rotation.z, phase: rng() * TAU, speed: 0.7 + rng() * 0.65, amp: 0.12 + rng() * 0.1 });
    }
  }

  // underwater particles / tiny bubbles to catch the light at the cutaway
  const bubGeo = new THREE.BufferGeometry();
  const bubPos = [];
  for (let i = 0; i < 32; i++) bubPos.push(8.3 + rng() * 3.4, -1.45 + rng() * 1.3, -3.2 + rng() * 6.2);
  bubGeo.setAttribute('position', new THREE.Float32BufferAttribute(bubPos, 3));
  const bubMat = new THREE.PointsMaterial({ color: 0xe4fbf2, size: 0.045, transparent: true, opacity: 0.42, depthWrite: false, sizeAttenuation: true, toneMapped: false });
  const bubbles = new THREE.Points(bubGeo, bubMat);
  bubbles.layers.set(LAYER.FX); scene.add(bubbles);

  ctx.updaters = ctx.updaters || [];
  ctx.updaters.push((t, env) => {
    for (const k of ctx.kelp) {
      k.pivot.rotation.z = k.baseZ + Math.sin(t * k.speed + k.phase) * k.amp;
      k.pivot.rotation.x = k.baseX + Math.cos(t * k.speed * 0.77 + k.phase) * k.amp * 0.8;
    }
    // gentle rise/fall of the sediment bubbles
    const p = bubGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 0.0009;
      p.setY(i, y > -0.16 ? -1.45 : y);
    }
    p.needsUpdate = true;
  });
}

// simple translucent oval decal used on underwater stones (a mossy patch)
function ellipseDecal(parent, x, y, rx, rz, color, opacity) {
  const geo = new THREE.CircleGeometry(1, 20);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  m.position.set(x, y, 0); m.scale.set(rx, 1, rz); m.layers.set(LAYER.FX); parent.add(m);
  return m;
}
