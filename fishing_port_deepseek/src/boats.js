// Four moored fishing craft: lofted white hulls, canvas-topped cabins, working
// decks and fully dressed wheelhouses (helm, radar, fish-finder, charts, flask,
// enamel mug, hanging oilskin, lucky charm and a catch photograph).
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, glassMat, glowMat, box, roundedBox, cyl, sphere, torus, tube, plane, grp,
  sprite, cable, addBeam, canvasTex, repeatTex, mulberry32, clamp, lerp, smoothstep, TAU,
} from './core.js';
import * as T from './textures.js';
import { BOATS, LAYOUT } from './layout.js';
import { buildHull, buildGunwale, halfBeam, gunwaleY } from './hull.js';
import { ropeMaterial } from './props_quay.js';

const Y = LAYOUT.base.topY;

// ------------------------------------------------------------------ shared little fittings
function cleat(parent, x, y, z, s = 1, mat) {
  const m = mat || toon(0x35484d, { grad: 'standard' });
  const g = grp(parent, x, y, z);
  box(g, 0.09 * s, 0.055 * s, 0.28 * s, m, 0, 0.03 * s, 0);
  box(g, 0.32 * s, 0.06 * s, 0.075 * s, m, 0, 0.105 * s, 0);
  for (const dx of [-0.11 * s, 0.11 * s]) cyl(g, 0.026 * s, 0.032 * s, 0.1 * s, 6, m, dx, 0.055 * s, 0);
  return g;
}

function lifeRing(parent, x, y, z, scale = 1, ry = 0) {
  const g = grp(parent, x, y, z, ry);
  const orange = toon(PAL.orange, { grad: 'standard' });
  const cream = toon(0xf5f0df, { grad: 'bright' });
  torus(g, 0.17 * scale, 0.058 * scale, orange, 0, 0, 0, { rseg: 8, tseg: 22 });
  for (const a of [0.35, 1.9, 3.5, 5.1]) torus(g, 0.17 * scale, 0.061 * scale, cream, 0, 0, 0, { rseg: 7, tseg: 7, arc: 0.5, rz: a });
  for (const a of [0.35, 1.9, 3.5, 5.1]) torus(g, 0.17 * scale, 0.064 * scale, toon(0xe8e0c5, { grad: 'soft' }), 0, 0, 0, { rseg: 5, tseg: 7, arc: 0.55, rz: a + 0.5, cast: false });
  torus(g, 0.228 * scale, 0.012 * scale, toon(0xd5c08d, { grad: 'soft' }), 0, 0, 0, { rseg: 4, tseg: 22, cast: false });
  return g;
}

function tireFender(parent, x, y, z, s = 1, side = 1) {
  const g = grp(parent, x, y, z, 0.2 * side);
  const tire = toon(0x2c393b, { grad: 'deep' });
  const hi = toon(0x485b59, { grad: 'standard' });
  torus(g, 0.16 * s, 0.062 * s, tire, 0, 0, 0, { rx: 0.08 * side, ry: 0, rz: 0.1 * side, rseg: 8, tseg: 20 });
  torus(g, 0.098 * s, 0.02 * s, hi, 0, 0, 0.045 * s, { rseg: 5, tseg: 16, cast: false });
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; box(g, 0.08 * s, 0.032 * s, 0.055 * s, tire, Math.cos(a) * 0.175 * s, Math.sin(a) * 0.175 * s, 0.04 * s, { rz: a, cast: false }); }
  // rope up to the rail
  tube(parent, [[x - 0.02, y + 0.16 * s, z + 0.02], [x - 0.01, y + 0.32 * s, z - 0.03], [x + 0.02, y + 0.42 * s, z - 0.1 * side]], 0.022, ropeMaterial(false), { seg: 8, rseg: 5, cast: false });
  return g;
}

function radome(parent, x, y, z, phase = 0) {
  const g = grp(parent, x, y, z, 0);
  cyl(g, 0.06, 0.075, 0.12, 10, toon(0x3c6064, { grad: 'standard' }), 0, 0.06, 0);
  const spin = grp(g, 0, 0.18, 0);
  const white = toon(0xf0f0e3, { grad: 'bright' });
  cyl(spin, 0.13, 0.14, 0.09, 16, white, 0, 0, 0);
  sphere(spin, 0.14, white, 0, 0.04, 0, { ws: 16, hs: 8, sy: 0.62 });
  torus(spin, 0.132, 0.014, toon(0x8ba6a4, { grad: 'soft' }), 0, -0.035, 0, { rx: Math.PI / 2, rseg: 5, tseg: 18, cast: false });
  box(spin, 0.09, 0.05, 0.03, toon(PAL.coral, { grad: 'standard' }), 0.02, 0.07, 0.105, { rz: 0.25, cast: false });
  return { group: g, spin, phase };
}

// ------------------------------------------------------------------ cabin wall glass
function pane(parent, w, h, x, y, z, ry, mat, optics = {}) {
  const m = plane(parent, w, h, mat, x, y, z, { ry });
  m.layers.set(LAYER.GLASS);
  m.renderOrder = optics.renderOrder || 7;
  m.castShadow = false; m.receiveShadow = false;
  return m;
}

function glassShine(parent, w, h, x, y, z, ry, rz, opacity = 0.12) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const m = plane(parent, w, h, mat, x, y, z, { ry, rz });
  m.layers.set(LAYER.GLASS); m.renderOrder = 8; m.castShadow = false; m.receiveShadow = false;
  return m;
}

// ------------------------------------------------------------------ interior
function buildWheelhouse(g, p, ctx, idx) {
  const { L, beam, deckY, cabRear, cabFront, cabW, roofY, floorC, accent, style } = p;
  const teal = toon(0x2d5f67, { grad: 'standard' });
  const tealHi = toon(0x5d8b8c, { grad: 'soft' });
  const cream = toon(0xf1eedc, { grad: 'soft' });
  const cabinWhite = toon(0xf7f6eb, { grad: 'bright' });
  const woodDark = toon(0x654d38, { grad: 'standard' });
  const woodMat = toon(0xffffff, { map: repeatTex(T.texWoodPlanks(65 + idx, '#c9a77c', '#957857'), 1.5, 0.6), grad: 'soft' });
  const glass = glassMat(0xd8f5f1, 0.125);
  const rng = mulberry32(700 + idx * 37);

  const lowerH = 0.6, winTop = roofY - 0.19, winBot = deckY + 0.63;
  const doorEnd = cabRear + 0.5;
  const frontX = cabFront, rearX = cabRear;
  const hw = cabW / 2;
  const cabLen = cabFront - cabRear;

  // ----- floor
  box(g, cabLen - 0.05, 0.045, cabW - 0.06, toon(0xbfc9b9, { grad: 'standard' }), (cabRear + cabFront) / 2, floorC - 0.02, 0);
  // little non-slip runner down the centre of the cabin
  box(g, cabLen - 0.24, 0.014, 0.3, toon(0x7f9d96, { grad: 'soft' }), (cabRear + cabFront) / 2, floorC + 0.007, 0.01);

  // ----- lower painted walls
  // port (full), starboard (from door front edge), front, rear
  box(g, cabLen, lowerH, 0.052, cabinWhite, (cabRear + cabFront) / 2, deckY + 0.02 + lowerH / 2, -hw + 0.026);
  box(g, cabFront - doorEnd, lowerH, 0.052, cabinWhite, (doorEnd + cabFront) / 2, deckY + 0.02 + lowerH / 2, hw - 0.026);
  box(g, 0.052, lowerH, cabW, cabinWhite, frontX - 0.026, deckY + 0.02 + lowerH / 2, 0);
  box(g, 0.052, lowerH, cabW, cabinWhite, rearX + 0.026, deckY + 0.02 + lowerH / 2, 0);
  // painted belt & scuffed lower trim
  for (const [w, d, x, z] of [[cabLen + 0.006, 0.058, (cabRear + cabFront) / 2, -hw + 0.026], [cabFront - doorEnd + 0.006, 0.058, (doorEnd + cabFront) / 2, hw - 0.026]]) {
    box(g, w, 0.085, d, accent, x, deckY + 0.28, z, { cast: false });
    box(g, w, 0.035, d + 0.01, teal, x, deckY + 0.105, z, { cast: false });
  }
  box(g, 0.058, 0.085, cabW + 0.006, accent, frontX - 0.026, deckY + 0.28, 0, { cast: false });
  box(g, 0.058, 0.085, cabW + 0.006, accent, rearX + 0.026, deckY + 0.28, 0, { cast: false });
  box(g, 0.058, 0.035, cabW + 0.01, teal, frontX - 0.026, deckY + 0.105, 0, { cast: false });
  box(g, 0.058, 0.035, cabW + 0.01, teal, rearX + 0.026, deckY + 0.105, 0, { cast: false });

  // ----- framing posts
  const postW = 0.07;
  const posts = [
    // port side
    [rearX + 0.035, -hw + 0.032], [cabRear + 0.53, -hw + 0.032], [Math.min(cabRear + 0.9, frontX - 0.35), -hw + 0.032], [frontX - 0.035, -hw + 0.032],
    // starboard
    [frontX - 0.035, hw - 0.032], [doorEnd - 0.025, hw - 0.032], [cabRear + 0.55, hw - 0.032], [rearX + 0.035, hw - 0.032],
    // corners front/back
    [frontX - 0.035, 0], [rearX + 0.035, 0],
  ];
  // front / rear corner posts separately
  for (const [px, pz] of posts) {
    if (pz === 0) continue;
    box(g, postW, roofY - deckY - 0.02, postW, teal, px, (roofY + deckY) / 2, pz);
    box(g, postW - 0.02, roofY - deckY - 0.05, 0.018, tealHi, px, (roofY + deckY) / 2, pz + Math.sign(pz) * (postW / 2 + 0.006), { cast: false });
  }
  // front corner posts
  for (const sx of [-1, 1]) {
    box(g, 0.066, roofY - deckY - 0.02, 0.066, teal, frontX - 0.032, (roofY + deckY) / 2, sx * (hw - 0.04));
    box(g, 0.066, roofY - deckY - 0.02, 0.066, teal, rearX + 0.032, (roofY + deckY) / 2, sx * (hw - 0.04));
  }
  // header beams / sills on the starboard side around door+window
  box(g, cabLen + 0.02, 0.11, 0.075, teal, (cabRear + cabFront) / 2, roofY - 0.055, hw - 0.032);
  box(g, cabFront - doorEnd, 0.07, 0.065, teal, (doorEnd + cabFront) / 2, winBot - 0.035, hw - 0.032);
  box(g, cabFront - cabRear, 0.11, 0.075, teal, (cabRear + cabFront) / 2, roofY - 0.055, -hw + 0.032);
  box(g, cabLen, 0.065, 0.065, teal, (cabRear + cabFront) / 2, winBot - 0.035, -hw + 0.032);
  box(g, 0.08, 0.11, cabW + 0.02, teal, frontX - 0.032, roofY - 0.055, 0);
  box(g, 0.08, 0.11, cabW + 0.02, teal, rearX + 0.032, roofY - 0.055, 0);
  box(g, cabW, 0.07, 0.08, teal, frontX - 0.032, winBot - 0.035, 0);
  box(g, cabW, 0.07, 0.08, teal, rearX + 0.032, winBot - 0.035, 0);

  // ----- glass panes
  const shH = winTop - winBot;
  // starboard long window (between doorEnd and front)
  {
    const x0 = doorEnd + 0.07, x1 = frontX - 0.09;
    pane(g, x1 - x0, shH, (x0 + x1) / 2, (winTop + winBot) / 2, hw - 0.045, 0, glass);
    glassShine(g, 0.15, shH * 0.8, (x0 + x1) / 2 - 0.12, (winTop + winBot) / 2 + 0.05, hw - 0.039, 0, -0.18, 0.13);
    // sliding vent division
    box(g, 0.036, shH + 0.02, 0.055, teal, (x0 + x1) / 2 + 0.12, (winTop + winBot) / 2, hw - 0.036);
  }
  // port windows: two panes
  {
    const sections = [[rearX + 0.11, cabRear + 0.49], [cabRear + 0.58, frontX - 0.11]];
    for (const [x0, x1] of sections) {
      pane(g, x1 - x0, shH, (x0 + x1) / 2, (winTop + winBot) / 2, -hw + 0.045, 0, glassMat(0xd8f5f1, 0.09));
      glassShine(g, 0.13, shH * 0.8, (x0 + x1) / 2 + 0.1, (winTop + winBot) / 2 + 0.04, -hw + 0.039, Math.PI, -0.16, 0.1);
    }
    box(g, 0.042, shH + 0.04, 0.06, teal, cabRear + 0.54, (winTop + winBot) / 2, -hw + 0.036);
  }
  // front windscreen with centre mullion
  {
    const w = cabW - 0.23;
    pane(g, w, shH, frontX - 0.045, (winTop + winBot) / 2, 0, Math.PI / 2, glass);
    box(g, 0.06, shH + 0.02, 0.036, teal, frontX - 0.036, (winTop + winBot) / 2, 0);
    glassShine(g, 0.12, shH * 0.8, frontX - 0.039, (winTop + winBot) / 2 + 0.05, -0.12, Math.PI / 2, -0.18, 0.13);
  }
  // rear window
  {
    const w = cabW - 0.32;
    pane(g, w, shH * 0.9, rearX + 0.045, (winTop + winBot) / 2, 0, Math.PI / 2, glassMat(0xd8f5f1, 0.1));
    box(g, 0.06, shH, 0.036, teal, rearX + 0.036, (winTop + winBot) / 2, 0);
  }
  // handle on the inside of the starboard doorway & latch
  box(g, 0.035, 0.2, 0.055, toon(0xcbd2c4, { grad: 'soft' }), doorEnd + 0.05, deckY + 0.81, hw - 0.036);
  // small doorway threshold strip
  box(g, 0.46, 0.035, 0.085, tealHi, cabRear + 0.26, floorC + 0.02, hw - 0.03);

  // ----- roof slab
  roundedBox(g, cabLen + 0.2, 0.075, cabW + 0.19, 0.035, cabinWhite, (cabRear + cabFront) / 2, roofY + 0.045, 0, { segments: 3 });
  for (const sz of [-1, 1]) box(g, cabLen + 0.2, 0.04, 0.045, accent, (cabRear + cabFront) / 2, roofY + 0.085, sz * (hw + 0.093), { cast: false });
  box(g, 0.045, 0.04, cabW + 0.19, accent, cabRear - 0.078, roofY + 0.085, 0, { cast: false });
  box(g, 0.045, 0.04, cabW + 0.19, accent, cabFront + 0.078, roofY + 0.085, 0, { cast: false });
  // small roof hatch / vent and handrails
  roundedBox(g, 0.36, 0.055, 0.34, 0.04, toon(0xe4e6d5, { grad: 'soft' }), cabRear + 0.4, roofY + 0.11, 0, { segments: 2 });
  for (const sz of [-1, 1]) {
    tube(g, [[cabRear + 0.42, roofY + 0.19, sz * (hw - 0.06)], [cabRear + 0.48, roofY + 0.19, sz * (hw - 0.06)]], 0.016, teal, { seg: 4, rseg: 5, cast: false });
    tube(g, [[cabRear + 0.26, roofY + 0.19, sz * (hw - 0.06)], [cabFront - 0.2, roofY + 0.19, sz * (hw - 0.06)]], 0.022, teal, { seg: 14, rseg: 5 });
    for (const xx of [cabRear + 0.26, cabFront - 0.2]) cyl(g, 0.022, 0.026, 0.14, 6, teal, xx, roofY + 0.125, sz * (hw - 0.06));
  }

  // ----- ceiling & indoor caustic shimmer
  plane(g, cabLen - 0.05, cabW - 0.05, toon(0xe7e4d1, { grad: 'soft' }), (cabRear + cabFront) / 2, roofY - 0.025, 0, { rx: Math.PI / 2 });
  {
    const ct = repeatTex(T.texCaustic(127), 0.65, 0.55);
    const cmat = new THREE.MeshBasicMaterial({ map: ct, color: 0xffe8b2, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const cm = plane(g, cabLen * 0.9, cabW * 0.82, cmat, (cabRear + cabFront) / 2, roofY - 0.065, 0, { rx: Math.PI / 2 });
    cm.layers.set(LAYER.FX); cm.renderOrder = 5;
    ctx.causticMats = ctx.causticMats || [];
    ctx.causticMats.push({ mat: cmat, tex: ct, base: 0.35, phase: idx * 1.7 + 0.4 });
  }
  // little warm dome light in the ceiling
  {
    const ly = roofY - 0.085;
    cyl(g, 0.105, 0.13, 0.05, 14, cream, -0.04, ly, 0.0);
    const bm = toon(0xffedc0, { grad: 'bright', emissive: 0xffcd7c, emissiveIntensity: 1.4 });
    sphere(g, 0.07, bm, -0.04, ly - 0.035, 0.0, { ws: 10, hs: 6, sy: 0.95, cast: false });
    sprite(g, 0xffd78c, 0.62, -0.04, ly - 0.04, 0.0, 0.34, true);
  }

  // ----- helm console (cream, dark wood cap)
  {
    const cxp = frontX - 0.21, czp = 0.0;
    roundedBox(g, 0.36, 0.62, 0.55, 0.035, cream, cxp, floorC + 0.31, czp, { segments: 3 });
    // dark wood top, slightly proud
    roundedBox(g, 0.41, 0.055, 0.59, 0.025, woodMat, cxp - 0.01, floorC + 0.64, czp, { segments: 2 });
    // little raised instrument cowl, angled slightly
    const cowl = roundedBox(g, 0.11, 0.24, 0.56, 0.025, toon(0xdfe4d4, { grad: 'soft' }), cxp + 0.14, floorC + 0.77, czp, { segments: 2 });
    // foot kickspace shadow
    box(g, 0.3, 0.05, 0.5, toon(0x536e6c, { grad: 'deep' }), cxp, floorC + 0.025, czp, { cast: false });
    // shallow pull-out drawer, brass knob
    box(g, 0.03, 0.17, 0.36, toon(0xe3dfca, { grad: 'soft' }), cxp - 0.18, floorC + 0.38, 0.02);
    sphere(g, 0.024, toon(0xc7a35e, { grad: 'soft' }), cxp - 0.2, floorC + 0.38, 0.02, { ws: 7, hs: 5, cast: false });

    // ----- helm wheel on a short column, facing the helmsman
    const wx = cxp - 0.32, wy = floorC + 0.62, wz = 0.01;
    cyl(g, 0.035, 0.045, 0.3, 10, toon(0x7b8f8d, { grad: 'standard' }), wx + 0.14, wy, wz, { rz: Math.PI / 2 });
    const wheel = grp(g, wx, wy, wz);
    const rimMat = toon(0x5c4736, { grad: 'standard' });
    torus(wheel, 0.15, 0.028, rimMat, 0, 0, 0, { ry: Math.PI / 2, rseg: 8, tseg: 24 });
    torus(wheel, 0.128, 0.028, toon(0xd7b376, { grad: 'soft' }), 0, 0, 0, { ry: Math.PI / 2, rseg: 6, tseg: 22 });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU;
      cyl(wheel, 0.016, 0.018, 0.29, 6, toon(0xc59d61, { grad: 'soft' }), 0, Math.sin(a) * 0.075, Math.cos(a) * 0.075, { rx: a, cast: false });
      sphere(wheel, 0.024, toon(0xc59d61, { grad: 'soft' }), 0, Math.sin(a) * 0.15, Math.cos(a) * 0.15, { ws: 8, hs: 5, cast: false });
    }
    sphere(wheel, 0.058, toon(0x8f6e48, { grad: 'soft' }), 0, 0, 0, { ws: 12, hs: 8, sx: 0.75 });
    cyl(wheel, 0.028, 0.028, 0.06, 8, toon(0xc7a35e, { grad: 'soft' }), 0, 0, 0, { rz: Math.PI / 2 });

    // ----- throttle & compass
    const throttle = grp(g, cxp - 0.07, floorC + 0.67, 0.17);
    cyl(throttle, 0.045, 0.055, 0.035, 10, toon(0x36595e, { grad: 'standard' }), 0, 0.015, 0);
    tube(throttle, [[0, 0.03, 0], [0.015, 0.15, 0.02], [0.03, 0.24, 0.035]], 0.018, toon(0x3d4e50, { grad: 'standard' }), { seg: 8, rseg: 5 });
    sphere(throttle, 0.042, toon(0xca5d45, { grad: 'soft' }), 0.033, 0.255, 0.038, { ws: 10, hs: 7 });
    // compass binnacle
    const compass = grp(g, cxp + 0.04, floorC + 0.685, -0.19);
    cyl(compass, 0.07, 0.085, 0.095, 14, toon(0x6e5e46, { grad: 'soft' }), 0, 0.048, 0);
    sphere(compass, 0.062, toon(0xf0e8c5, { grad: 'bright' }), 0, 0.115, 0, { ws: 12, hs: 7, sy: 0.65 });
    torus(compass, 0.068, 0.016, toon(0xc49c5b, { grad: 'soft' }), 0, 0.105, 0, { rx: Math.PI / 2, rseg: 5, tseg: 18 });
    box(compass, 0.014, 0.008, 0.09, basic(0xc25440), 0, 0.16, 0, { cast: false });
  }

  // ----- radar display & fish-finder on the starboard instrument face
  {
    const fz = 0.22;
    const rx = frontX - 0.31, fry = floorC + 0.78;
    // shared dark panel behind the two units
    roundedBox(g, 0.47, 0.29, 0.06, 0.022, toon(0x325257, { grad: 'standard' }), frontX - 0.2, floorC + 0.77, fz + 0.026, { segments: 2 });
    // radar unit
    roundedBox(g, 0.255, 0.23, 0.095, 0.022, toon(0x273c40, { grad: 'deep' }), rx, fry + 0.02, fz + 0.06, { segments: 2 });
    const radarMat = basic(0xffffff, { map: T.texRadar(), toneMapped: false });
    const radar = plane(g, 0.213, 0.16, radarMat, rx, fry + 0.03, fz + 0.11);
    radar.layers.set(LAYER.FX);
    // green glow spilling from the screen
    const rg = plane(g, 0.3, 0.22, new THREE.MeshBasicMaterial({ color: 0x6dffb2, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), rx, fry + 0.03, fz + 0.115);
    rg.layers.set(LAYER.FX);
    sprite(g, 0x88ffbc, 0.55, rx, fry + 0.04, fz + 0.16, 0.22, true);
    for (const [bx, by, bw, bh] of [[-0.12, 0.02, 0.035, 0.035], [0.12, 0.02, 0.035, 0.035], [-0.1, -0.105, 0.06, 0.025], [0.09, -0.105, 0.06, 0.025]]) sphere(g, 0.015, toon(0x7d928b, { grad: 'soft' }), rx + bx, fry + by, fz + 0.112, { ws: 6, hs: 4, cast: false, sy: 0.7 });
    // fish-finder beside it
    const ffx = frontX - 0.075, ffy = fry - 0.005;
    roundedBox(g, 0.18, 0.195, 0.085, 0.018, toon(0x273c40, { grad: 'deep' }), ffx, ffy + 0.01, fz + 0.058, { segments: 2 });
    const ff = plane(g, 0.15, 0.12, basic(0xffffff, { map: T.texFishfinder(), toneMapped: false }), ffx, ffy + 0.012, fz + 0.105);
    ff.layers.set(LAYER.FX);
    sphere(g, 0.013, toon(0xe5b85d, { grad: 'soft' }), ffx - 0.065, ffy - 0.075, fz + 0.108, { ws: 6, hs: 4, cast: false });
    sphere(g, 0.013, toon(0x73b5b2, { grad: 'soft' }), ffx - 0.03, ffy - 0.075, fz + 0.108, { ws: 6, hs: 4, cast: false });
  }

  // ----- thermos flask and enamel mug on a tray, at the port end of the console top
  {
    const topY = floorC + 0.675;
    box(g, 0.3, 0.018, 0.25, toon(0x8f6d4e, { grad: 'standard' }), frontX - 0.31, topY + 0.01, -0.18, { cast: false });
    const th = grp(g, frontX - 0.36, topY + 0.02, -0.17);
    cyl(th, 0.062, 0.072, 0.23, 14, toon(0xe9e5cf, { grad: 'bright' }), 0, 0.125, 0);
    cyl(th, 0.066, 0.072, 0.055, 14, toon(0xc65f48, { grad: 'standard' }), 0, 0.11, 0);
    cyl(th, 0.05, 0.063, 0.045, 14, toon(0x3b5558, { grad: 'standard' }), 0, 0.265, 0);
    sphere(th, 0.04, toon(0x3b5558, { grad: 'standard' }), 0, 0.3, 0, { ws: 10, hs: 6, sy: 0.55 });
    tube(th, [[0.05, 0.21, 0.015], [0.12, 0.2, 0.035], [0.135, 0.12, 0.035], [0.095, 0.085, 0.035]], 0.018, toon(0x3b5558, { grad: 'standard' }), { seg: 9, rseg: 5 });
    // enamel mug beside it
    const mg = grp(g, frontX - 0.13, topY + 0.015, -0.18);
    cyl(mg, 0.045, 0.04, 0.085, 12, toon(0xf3efdc, { grad: 'soft' }), 0, 0.045, 0, { open: true });
    torus(mg, 0.046, 0.009, toon(0x3d7e86, { grad: 'standard' }), 0, 0.088, 0, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
    torus(mg, 0.031, 0.009, toon(0xf3efdc, { grad: 'soft' }), 0.052, 0.046, 0, { rseg: 5, tseg: 12, arc: Math.PI * 1.3, rz: -0.7 });
    cyl(mg, 0.038, 0.038, 0.006, 12, basic(0x6c5d45), 0, 0.068, 0, { cast: false });
    // folded cloth
    roundedBox(g, 0.13, 0.025, 0.11, 0.012, toon(0x7da4a0, { grad: 'soft' }), frontX - 0.11, topY + 0.04, -0.02, { segments: 2, cast: false });
  }

  // ----- PORT WALL: chart, tide table, catch photo, charm, and the yellow oilskin
  {
    const wz = -hw + 0.062;
    const wallY = floorC;
    // clipboard with nautical chart
    const chg = grp(g, cabRear + 0.72, wallY + 0.7, wz, 0.06);
    chg.rotation.z = 0.035;
    roundedBox(chg, 0.32, 0.42, 0.028, 0.02, toon(0xab8960, { grad: 'soft' }), 0, 0, 0.0, { segments: 2, rx: -0.06 });
    plane(chg, 0.27, 0.36, toon(0xffffff, { map: T.texChart(), grad: 'soft' }), 0, 0.01, 0.026, { rx: -0.06 });
    box(chg, 0.11, 0.045, 0.034, toon(0x7d8780, { grad: 'standard' }), 0, 0.19, 0.035, { rx: -0.06, cast: false });
    // tide table taped beside it
    const tdg = grp(g, cabRear + 0.99, wallY + 0.68, wz, -0.05);
    tdg.rotation.z = -0.065;
    plane(tdg, 0.185, 0.255, toon(0xffffff, { map: T.texTideTable(), grad: 'soft' }), 0, 0, 0.004);
    for (const [tx, ty] of [[-0.07, 0.12], [0.07, 0.12]]) box(tdg, 0.055, 0.024, 0.01, toon(0xe0d1a7, { grad: 'soft' }), tx, ty, 0.013, { rz: tx * 2, cast: false });
    // catch photo pinned above
    const phg = grp(g, cabRear + 0.82, wallY + 1.0, wz, 0.04);
    phg.rotation.z = 0.07;
    plane(phg, 0.24, 0.19, toon(0xffffff, { map: T.texPhoto(97), grad: 'soft' }), 0, 0, 0.006);
    sphere(phg, 0.024, toon(0xc15743, { grad: 'soft' }), 0.03, 0.085, 0.02, { ws: 6, hs: 4, cast: false });
    // omamori charm hanging from a little hook
    const amg = grp(g, cabRear + 1.06, wallY + 1.03, wz + 0.004);
    amg.rotation.z = -0.045;
    plane(amg, 0.115, 0.145, basic(0xffffff, { map: T.texAmulet(), transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, toneMapped: false }), 0, -0.09, 0.012);
    tube(amg, [[0, 0.035, 0.004], [0.008, 0.01, 0.01], [0, -0.02, 0.01]], 0.011, toon(0xd9bf77, { grad: 'soft' }), { seg: 6, rseg: 4, cast: false });
    sphere(amg, 0.022, toon(0x6a5d4a, { grad: 'deep' }), 0, 0.04, 0.005, { ws: 7, hs: 5, cast: false });

    // ----- yellow oilskin raincoat hanging by the doorway
    const rg = grp(g, cabRear + 0.25, wallY + 0.94, wz + 0.025);
    rg.rotation.z = 0.035;
    // hook
    tube(rg, [[0, 0.14, -0.02], [0.01, 0.09, 0.02], [0.02, 0.03, 0.02]], 0.014, toon(0x3e5052, { grad: 'deep' }), { seg: 6, rseg: 4, cast: false });
    const yellow = toon(0xf2c43f, { grad: 'bright' });
    const yellowD = toon(0xc99d2d, { grad: 'standard' });
    const coat = new THREE.Shape();
    coat.moveTo(-0.12, 0.18);
    coat.lineTo(0.12, 0.18);
    coat.lineTo(0.21, 0.12);
    coat.lineTo(0.32, -0.1);
    coat.lineTo(0.24, -0.2);
    coat.lineTo(0.16, -0.11);
    coat.lineTo(0.17, -0.47);
    coat.lineTo(0.09, -0.52);
    coat.lineTo(0.02, -0.49);
    coat.lineTo(-0.06, -0.52);
    coat.lineTo(-0.16, -0.45);
    coat.lineTo(-0.17, -0.12);
    coat.lineTo(-0.26, -0.2);
    coat.lineTo(-0.33, -0.1);
    coat.lineTo(-0.2, 0.12);
    coat.closePath();
    const coatGeo = new THREE.ExtrudeGeometry(coat, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 4 });
    coatGeo.translate(0, 0, -0.03);
    const coatMesh = new THREE.Mesh(coatGeo, yellow); coatMesh.castShadow = true; coatMesh.receiveShadow = true; rg.add(coatMesh);
    // folds & placket
    for (const [fx, fy, fw, fh, rot] of [[-0.04, -0.23, 0.022, 0.34, 0.12], [0.07, -0.26, 0.026, 0.25, -0.18], [0.12, -0.04, 0.022, 0.24, -0.36], [-0.13, -0.02, 0.022, 0.23, 0.38]]) {
      box(rg, fw, fh, 0.018, yellowD, fx, fy, 0.042, { rz: rot, cast: false });
    }
    // storm flap / buttons & reflective band
    box(rg, 0.05, 0.46, 0.015, toon(0xf7dd85, { grad: 'soft' }), 0.005, -0.2, 0.05, { cast: false });
    for (let k = 0; k < 4; k++) sphere(rg, 0.016, toon(0x485250, { grad: 'deep' }), 0.006, -0.02 - k * 0.105, 0.06, { ws: 6, hs: 4, cast: false });
    box(rg, 0.28, 0.038, 0.015, toon(0xe9e1c2, { grad: 'soft' }), 0.0, -0.3, 0.051, { cast: false });
    const hood = sphere(rg, 0.105, yellow, 0.0, 0.19, 0.015, { ws: 12, hs: 8, sy: 0.92, sz: 0.72 });
    // inside shadow of hood
    sphere(rg, 0.068, yellowD, 0.01, 0.185, 0.062, { ws: 10, hs: 6, sy: 0.88, sz: 0.3 });
    // hanger loop & sleeve shadow
    tube(rg, [[0, 0.19, 0], [0.02, 0.25, 0.0], [0, 0.29, 0.0]], 0.012, toon(0xd4b56b, { grad: 'soft' }), { seg: 6, rseg: 4, cast: false });
    ctx.raincoats = ctx.raincoats || [];
    ctx.raincoats.push({ group: rg, phase: idx * 1.3 + 0.7 });
    ctx.raincoatWorld = ctx.raincoatWorld || [];
  }

  // ----- long yellow oilskin coat also slung outside by the door? (handled by cloth shape above)
  // ----- sunlight shafts falling through the front glass
  addBeam(g, [frontX - 0.2, winTop - 0.03, 0.16], [cabRear + 0.58, floorC + 0.03, 0.12], 0.34, 0.72, 0xffdf9f, 0.13, ctx, 'cabin');
  addBeam(g, [frontX - 0.06, winTop - 0.08, -0.13], [cabRear + 0.4, floorC + 0.03, -0.15], 0.26, 0.55, 0xffdf9f, 0.09, ctx, 'cabin');
  // small warm bulb for legibility under the roof
  const pl = new THREE.PointLight(0xffdfa6, 3.8, 3.4, 2.0);
  pl.position.set(-0.02, roofY - 0.34, 0.02); g.add(pl);
  ctx.cabinLights = ctx.cabinLights || [];
  ctx.cabinLights.push(pl);

  return { glass, hw, cabLen, winTop, winBot };
}

// ------------------------------------------------------------------ mast, canopy, deck gear
function buildTopside(g, spec, p, ctx, idx) {
  const { L, beam, deckY, cabRear, cabFront, roofY, cabW, accent, style } = p;
  const teal = toon(0x2e5d64, { grad: 'standard' });
  const tealHi = toon(0x5e8b8c, { grad: 'soft' });
  const cream = toon(0xf3f0dd, { grad: 'soft' });
  const hw = cabW / 2;

  // ----- mast
  const mx = 0.03, mz = 0.0, mBase = roofY + 0.09;
  const mastH = 1.08;
  cyl(g, 0.035, 0.052, mastH, 10, toon(0xe9eadc, { grad: 'soft' }), mx, mBase + mastH / 2, mz);
  cyl(g, 0.062, 0.07, 0.09, 10, teal, mx, mBase + 0.045, mz);
  for (const yy of [mBase + 0.42, mBase + 0.82]) torus(g, 0.038, 0.018, tealHi, mx, yy, mz, { rx: Math.PI / 2, rseg: 5, tseg: 14 });
  // yard spreader
  cyl(g, 0.024, 0.028, 0.68, 8, cream, mx, mBase + 0.72, mz, { rz: Math.PI / 2 });
  for (const sx of [-0.3, 0.3]) { sphere(g, 0.045, teal, mx + sx, mBase + 0.72, mz, { ws: 8, hs: 5 }); cyl(g, 0.016, 0.02, 0.22, 5, cream, mx + sx, mBase + 0.82, mz); }
  // antenna whips
  tube(g, [[mx + 0.05, mBase + 0.74, -0.04], [mx + 0.22, mBase + 1.22, -0.15], [mx + 0.38, mBase + 1.6, -0.22]], 0.011, toon(0x47595a, { grad: 'deep' }), { seg: 10, rseg: 4, cast: false });
  tube(g, [[mx - 0.04, mBase + 0.76, 0.05], [mx - 0.16, mBase + 1.12, 0.1]], 0.012, toon(0x47595a, { grad: 'deep' }), { seg: 6, rseg: 4, cast: false });
  // masthead tri-light & little brass ball
  sphere(g, 0.04, toon(0xe6e3c8, { grad: 'bright' }), mx, mBase + mastH + 0.035, mz, { ws: 8, hs: 6 });
  sphere(g, 0.028, toon(0xc85d48, { grad: 'bright', emissive: 0x8f2e20, emissiveIntensity: 0.4 }), mx, mBase + mastH - 0.08, mz + 0.06, { ws: 8, hs: 5 });
  // radar dome on a short pedestal, slightly forward; spins slowly
  const rd = radome(g, cabFront - 0.42, roofY + 0.08, -0.01, idx * 1.2);
  ctx.radars = ctx.radars || [];
  ctx.radars.push(rd);
  // horn and spotlight on the roof
  {
    const hg = grp(g, mx - 0.18, roofY + 0.2, 0.26);
    cyl(hg, 0.035, 0.07, 0.2, 10, teal, 0, 0, 0, { rx: Math.PI / 2 });
    sphere(hg, 0.035, toon(0xe2dfcc, { grad: 'soft' }), 0, 0, 0.11, { ws: 7, hs: 5 });
    cyl(hg, 0.025, 0.03, 0.1, 7, teal, 0, -0.06, -0.03);
  }
  {
    const sl = grp(g, cabFront - 0.18, roofY + 0.2, 0.27);
    cyl(sl, 0.075, 0.09, 0.13, 14, toon(0x35565c, { grad: 'standard' }), 0, 0, 0, { rx: Math.PI / 2 });
    const lens = cyl(sl, 0.064, 0.064, 0.022, 14, toon(0xffedbc, { grad: 'bright', emissive: 0xffd078, emissiveIntensity: 0.8 }), 0, 0, 0.075, { rx: Math.PI / 2 });
    torus(sl, 0.078, 0.016, tealHi, 0, 0, 0.068, { rseg: 5, tseg: 16, cast: false });
    cyl(sl, 0.024, 0.03, 0.08, 7, teal, 0, -0.07, -0.02);
  }
  // ----- stern canopy frame (遮阳铁架)
  const c0 = cabRear - 0.98, c1 = cabRear - 0.12;
  const topY = roofY - 0.02;
  for (const zz of [-0.39, 0.39]) {
    for (const xx of [c0, c1]) cyl(g, 0.025, 0.032, topY - deckY + 0.03, 8, teal, xx, (topY + deckY) / 2 + 0.01, zz);
    // top longitudinal bars
    tube(g, [[c0 - 0.06, topY + 0.03, zz], [c0, topY + 0.02, zz], [c1, topY + 0.02, zz], [c1 + 0.05, topY + 0.04, zz]], 0.026, teal, { seg: 16, rseg: 6 });
    // side mid rail
    tube(g, [[c0, 1.18, zz], [c0 + 0.02, 1.2, zz], [c1, 1.2, zz]], 0.019, tealHi, { seg: 12, rseg: 5 });
  }
  for (const xx of [c0, c1, c0 + 0.32, c0 + 0.64]) {
    tube(g, [[xx, topY + 0.02, -0.42], [xx, topY + 0.03, 0], [xx, topY + 0.02, 0.42]], 0.023, teal, { seg: 12, rseg: 6 });
    sphere(g, 0.036, tealHi, xx, topY + 0.03, -0.39, { ws: 8, hs: 5, cast: false });
    sphere(g, 0.036, tealHi, xx, topY + 0.03, 0.39, { ws: 8, hs: 5, cast: false });
  }
  // diagonal braces at the canopy's rear posts
  for (const zz of [-0.39, 0.39]) tube(g, [[c0, 1.02, zz], [c0, 1.16, zz], [c0 + 0.2, topY - 0.02, zz]], 0.019, tealHi, { seg: 10, rseg: 5 });
  // rolled canvas sunshade resting on the forward bar
  cyl(g, 0.065, 0.065, 0.8, 12, toon(0xe9e2c9, { grad: 'soft' }), (c0 + c1) / 2 + 0.14, topY + 0.1, 0.39, { rz: Math.PI / 2 });
  for (const xx of [c0 + 0.23, c0 + 0.5, c0 + 0.76]) torus(g, 0.068, 0.018, toon(iToTone(idx, xx), { grad: 'standard' }), xx, topY + 0.1, 0.39, { ry: 0, rx: 0, rz: Math.PI / 2, rseg: 5, tseg: 16, cast: false });
  for (const xx of [c0 + 0.18, c0 + 0.78]) tube(g, [[xx, topY + 0.02, 0.39], [xx, topY + 0.11, 0.39]], 0.012, ropeMaterial(false), { seg: 4, rseg: 4, cast: false });
  // striped cloth canopy only on the angling boat C (partly unrolled from the roll)
  if (style === 'charter') {
    const clothMat = toon(0xffffff, { map: stripeClothTex(), grad: 'soft', side: THREE.DoubleSide, transparent: true, opacity: 0.93 });
    const cloth = plane(g, 0.9, 0.78, clothMat, (c0 + c1) / 2 + 0.12, topY + 0.07, 0, { rx: -Math.PI / 2, ry: 0, rz: 0.02 });
    cloth.castShadow = true; cloth.receiveShadow = false;
  }
  // fishing rods leaning on the canopy for the charter boat
  if (style === 'charter') {
    for (let r = 0; r < 3; r++) {
      const zz = -0.26 + r * 0.24;
      const rodMat = toon(r === 1 ? 0xd8b363 : 0x425b60, { grad: 'standard' });
      tube(g, [[-L * 0.44, deckY + 0.16, zz - 0.06], [cabRear - 0.62, deckY + 0.9, zz], [c0 + 0.05, topY + 0.18, zz + 0.08], [c0 - 0.12, topY + 0.64, zz + 0.2]], 0.012, rodMat, { seg: 18, rseg: 4 });
      torus(g, 0.055, 0.024, toon(0x9fa9a0, { grad: 'soft' }), cabRear - 0.72, deckY + 1.08, zz + 0.11, { ry: 0.5, rseg: 6, tseg: 16 });
      cyl(g, 0.028, 0.028, 0.065, 8, toon(0xcdb279, { grad: 'soft' }), cabRear - 0.76, deckY + 1.11, zz + 0.14, { rz: 1.1 });
    }
  }
  // ----- deck gear at the stern: fish crate, rope coil, bucket
  const crateAt = [cabRear - 0.58, deckY + 0.02, 0.08];
  {
    const cg = grp(g, crateAt[0], crateAt[1], crateAt[2], 0.18 + idx * 0.07);
    const cside = toon(0xffffff, { map: T.texCrate('white', 43 + idx), grad: 'soft' });
    const ctop = toon(0xe7ebdc, { grad: 'soft' });
    box(cg, 0.46, 0.25, 0.31, [cside, cside, ctop, ctop, cside, cside], 0, 0.125, 0);
    for (const sx of [-1, 1]) box(cg, 0.03, 0.038, 0.33, toon(0xd1dace, { grad: 'soft' }), sx * 0.215, 0.238, 0, { cast: false });
    for (let k = 0; k < 3; k++) sphere(cg, 0.036, basic(0xe4fbf4, { transparent: true, opacity: 0.6 }), -0.13 + k * 0.12, 0.27, 0.04, { ws: 6, hs: 4, cast: false, sy: 0.6 });
  }
  // rope coil
  for (let k = 0; k < 4; k++) torus(g, 0.185 - k * 0.011, 0.032, ropeMaterial(false), c0 + 0.36, deckY + 0.045 + k * 0.052, -0.13, { rx: Math.PI / 2 + 0.02 * k, rz: 0.03 * k, rseg: 6, tseg: 22 });
  // blue bucket
  {
    const bg = grp(g, c0 + 0.28, deckY + 0.015, 0.26, 0.2);
    cyl(bg, 0.13, 0.105, 0.25, 14, toon(0x4c939e, { grad: 'standard' }), 0, 0.125, 0, { open: true });
    torus(bg, 0.13, 0.016, toon(0x2e6770, { grad: 'standard' }), 0, 0.252, 0, { rx: Math.PI / 2, rseg: 5, tseg: 18 });
    tube(bg, [[-0.12, 0.24, 0], [-0.1, 0.35, 0.03], [0.08, 0.34, 0.02], [0.12, 0.24, 0]], 0.013, toon(0x3c5658, { grad: 'deep' }), { seg: 10, rseg: 4, cast: false });
    cyl(bg, 0.108, 0.1, 0.008, 14, basic(0x346d79), 0, 0.2, 0, { cast: false });
  }
  // coiled spare line across stern rail
  tube(g, [[-L * 0.43, deckY + 0.44, -0.3], [-L * 0.36, deckY + 0.48, 0.02], [-L * 0.4, deckY + 0.42, 0.34]], 0.025, ropeMaterial(false), { seg: 12, rseg: 5 });

  // ----- life ring hung on the starboard rail
  lifeRing(g, cabRear - 0.47, deckY + 0.34, beam * 0.46 + 0.09, 1.0, 0.08);
  tube(g, [[cabRear - 0.47, deckY + 0.53, beam * 0.46 + 0.09], [cabRear - 0.5, deckY + 0.67, beam * 0.38]], 0.016, ropeMaterial(false), { seg: 6, rseg: 4, cast: false });

  // ----- flag staff at the stern with a cloth pennant
  const staffX = -L * 0.46, staffZ = -0.22;
  cyl(g, 0.018, 0.025, 1.28, 7, toon(0x6d5a43, { grad: 'standard' }), staffX, deckY + 0.67, staffZ);
  sphere(g, 0.038, toon(0xd5b26a, { grad: 'soft' }), staffX, deckY + 1.32, staffZ, { ws: 8, hs: 5 });
  const flagGeo = new THREE.PlaneGeometry(0.5, 0.24, 8, 3);
  flagGeo.translate(-0.25, 0, 0);
  const flagCol = style === 'charter' ? 0xdf7f59 : (idx % 2 ? 0x3d8f95 : 0xe4bf64);
  const flagMat = toon(flagCol, { grad: 'bright', side: THREE.DoubleSide, emissive: 0x5e4425, emissiveIntensity: 0.1 });
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(staffX - 0.015, deckY + 1.16, staffZ); flag.castShadow = true; g.add(flag);
  // small emblem on the pennant
  sphere(g, 0.035, toon(0xf5edd2, { grad: 'soft' }), staffX - 0.21, deckY + 1.16, staffZ + 0.012, { ws: 7, hs: 5, cast: false, sz: 0.3 });
  ctx.flags = ctx.flags || [];
  ctx.flags.push({ mesh: flag, base: flagGeo.attributes.position.array.slice(), phase: idx * 1.7 + 0.5, side: -1 });
  ctx.topside = ctx.topside || [];
  ctx.topside.push({ g, c0, c1, topY, deckY, axe: mx });
}

function iToTone(idx, x) {
  return [0x4e8587, 0xc79c59, 0xb16042][(idx + Math.floor(Math.abs(x) * 10)) % 3];
}

function stripeClothTex() {
  return canvasTex(256, 256, (ctx, w, h) => {
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#f2ead1' : '#3e8588'; ctx.fillRect(i * w / 8, 0, w / 8 + 1, h); }
    ctx.fillStyle = 'rgba(255,250,225,0.18)'; ctx.fillRect(0, 0, w, 25);
    for (let i = 0; i < 20; i++) { ctx.fillStyle = 'rgba(99,88,58,0.12)'; ctx.fillRect((i * 43) % w, (i * 37) % h, 12, 3); }
  }, { name: 'awning-cloth' });
}

// ------------------------------------------------------------------ assemble one boat
function buildOne(scene, ctx, key, spec, idx) {
  const L = spec.length, beam = spec.beam, freeboard = spec.freeboard, draft = spec.draft;
  const g = new THREE.Group();
  g.position.set(spec.x, 0, spec.z); g.rotation.y = spec.ry;
  g.name = 'boat-' + key;
  scene.add(g);

  const isCabin = spec.cabin;
  const deckY = freeboard - 0.035;
  const cabRear = isCabin ? -L * 0.2 : 0, cabFront = isCabin ? L * 0.19 : 0;
  const cabW = isCabin ? beam * 0.78 : 0;
  const wallH = isCabin ? 1.2 + (beam - 0.98) * 0.7 : 0;
  const roofY = isCabin ? deckY + wallH : deckY;
  const floorC = deckY + 0.045;
  const accentCols = [0x3c8e94, 0x3c8e94, 0x386b83, 0x3a8d91];
  const stripeCols = ['#d9915a', '#3a8d94', '#35657f', '#3b9091'];
  const accent = accentCols[idx];
  const style = idx === 2 ? 'charter' : (idx === 1 ? 'fishing' : 'fishing');

  // ----- hull & deck
  const hullMat = toon(0xffffff, { map: T.texHull(51 + idx * 3, stripeCols[idx]), grad: 'soft', side: THREE.DoubleSide });
  const deckMat = toon(0xe4e7d6, { grad: 'soft' });
  const params = { length: L, beam, freeboard, draft };
  const hull = buildHull(g, params, hullMat, { deckMat, deckY: deckY - 0.035 });
  const gunwaleMat = toon(0x3a8b90, { grad: 'standard' });
  buildGunwale(g, params, gunwaleMat, { radius: 0.038 });
  // extra thin rubbing rail just above the waterline
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const ss = -0.9 + i * 0.23; pts.push([ss * L / 2, freeboard * 0.3 + 0.02, s * (halfBeam(ss, beam) * 0.985 + 0.008)]); }
    tube(g, pts, 0.022, toon(0x365f64, { grad: 'standard' }), { seg: 18, rseg: 5, cast: false });
  }
  // bow eye & stem cap
  torus(g, 0.052, 0.018, toon(0x4d6264, { grad: 'standard' }), L / 2 + 0.045, freeboard * 0.68, 0, { ry: Math.PI / 2, rseg: 5, tseg: 14 });
  // cleats
  const cleatDefs = {
    bowS: [L * 0.365, deckY + 0.065, beam * 0.3], bowP: [L * 0.365, deckY + 0.065, -beam * 0.3],
    sternS: [-L * 0.38, deckY + 0.065, beam * 0.34], sternP: [-L * 0.38, deckY + 0.065, -beam * 0.34],
    midP: [-L * 0.05, deckY + 0.065, -beam * 0.37],
  };
  for (const [nm, [cx, cy, cz]] of Object.entries(cleatDefs)) cleat(g, cx, cy, cz, 0.85);

  // ----- nameplates on both bows
  {
    for (const s of [1, -1]) {
      const sAlong = 0.34;
      const zz = s * (halfBeam(sAlong, beam) * 0.962 + 0.012);
      const np = plane(g, 0.62, 0.175, toon(0xffffff, { map: T.texNamePlate(spec.short, '#234f58', 'TAIYOU-U'), grad: 'soft' }), sAlong * L / 2, freeboard * 0.7, zz, { ry: s > 0 ? 0 : Math.PI });
      np.castShadow = false;
      // tiny rim so the plate reads as a real fitting
      const x = sAlong * L / 2;
      box(g, 0.66, 0.02, 0.02, toon(0x527b7b, { grad: 'soft' }), x, freeboard * 0.7 + 0.095, zz + s * 0.007, { cast: false });
    }
  }

  // ----- fenders on both sides (starboard ones are seen from the default view)
  const fendX = key === 'A' ? [-0.66, 0.56] : [-L * 0.25, L * 0.095];
  for (const s of [1, -1]) {
    fendX.forEach((fx, fi) => {
      const sAlong = fx / (L / 2);
      const zz = s * (halfBeam(sAlong, beam) * 0.985 + 0.06);
      tireFender(g, fx, 0.2 + (fi % 2) * 0.03, zz, key === 'A' ? 0.78 : 0.98, s);
    });
  }

  // ============ cabin boats
  if (isCabin) {
    const p = { L, beam, freeboard, draft, deckY, cabRear, cabFront, cabW, roofY, floorC, accent, style, idx };
    buildWheelhouse(g, p, ctx, idx);
    buildTopside(g, spec, p, ctx, idx);
    // a few extra hull-side details: scupper marks and rust runs
    for (const s of [1, -1]) {
      for (let k = 0; k < 5; k++) {
        const xx = -L * 0.38 + k * L * 0.2, ss = xx / (L / 2);
        const zz = s * (halfBeam(ss, beam) * 0.962 + 0.015);
        const sc = sphere(g, 0.038, toon(0x2d565e, { grad: 'deep' }), xx, freeboard * 0.35, zz, { ws: 8, hs: 5, cast: false, sy: 0.55, sz: 0.22 });
      }
    }
  } else {
    // ============ small open boat (A)
    buildSmallOpenBoat(g, spec, { deckY, L, beam, freeboard }, ctx, idx);
  }

  // ----- home data, foam & running lights
  const home = { x: spec.x, z: spec.z, ry: spec.ry, y: 0 };
  const cleatsWorld = {};
  for (const [nm, [lx, ly, lz]] of Object.entries(cleatDefs)) {
    const c = Math.cos(spec.ry), s = Math.sin(spec.ry);
    cleatsWorld[nm] = new THREE.Vector3(spec.x + lx * c + lz * s, ly, spec.z - lx * s + lz * c);
  }
  if (key !== 'D') {
    // foam at the hull waterline (D's foam comes from its wake in life.js)
    const foamPts = [[spec.x, spec.z + beam * 0.58, 0.9], [spec.x + L * 0.33, spec.z + beam * 0.28, 0.55], [spec.x - L * 0.3, spec.z - beam * 0.48, 0.62]];
    // import is avoided: foam sprites are registered through ctx and attached lazily by the main file
    ctx.foamSprites = ctx.foamSprites || [];
    // addFoamSprite adds to ctx.scene; use it dynamically to keep this module independent
    ctx.pendingFoam = ctx.pendingFoam || [];
    ctx.pendingFoam.push({ x: spec.x, z: spec.z + beam * 0.58, s: 0.95, o: 0.5 }, { x: spec.x + L * 0.33, z: spec.z + beam * 0.28, s: 0.58, o: 0.4 });
  }
  return { key, group: g, home, params, deckY, cleatsWorld, spec, idx };
}

// ------------------------------------------------------------------ small open fishing boat
function buildSmallOpenBoat(g, spec, p, ctx, idx) {
  const { deckY, L, beam, freeboard } = p;
  const cream = toon(0xf2f0dc, { grad: 'soft' });
  const teal = toon(0x2f6068, { grad: 'standard' });
  const tealHi = toon(0x5d8c8c, { grad: 'soft' });
  // little forward cuddy / spray hood at the bow
  const bowX = L * 0.24;
  roundedBox(g, 0.62, 0.29, 0.58, 0.08, cream, bowX, deckY + 0.17, 0, { segments: 3 });
  plane(g, 0.41, 0.2, glassMat(0xd8f5f1, 0.22), bowX + 0.31, deckY + 0.3, 0, { ry: Math.PI / 2 });
  // a small leaning windshield + helm console midships
  const cg = grp(g, -0.16, deckY, 0.0);
  roundedBox(cg, 0.36, 0.58, 0.58, 0.045, cream, 0, 0.29, 0, { segments: 3 });
  roundedBox(cg, 0.4, 0.055, 0.62, 0.025, toon(0x6f563e, { grad: 'standard' }), 0, 0.61, 0, { segments: 2 });
  // sloping glass windshield
  const wsh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), glassMat(0xc8f2ed, 0.24));
  wsh.position.set(0.12, 0.84, 0); wsh.rotation.set(0, Math.PI / 2, 0.2); wsh.layers.set(LAYER.GLASS); wsh.renderOrder = 7; wsh.castShadow = false; cg.add(wsh);
  for (const sz of [-0.33, 0.33]) {
    tube(cg, [[0.1, 0.62, sz], [0.26, 1.0, sz], [0.27, 1.09, sz]], 0.025, teal, { seg: 8, rseg: 5 });
    tube(cg, [[0.26, 1.0, -0.33], [0.26, 1.0, 0], [0.26, 1.0, 0.33]], 0.026, teal, { seg: 8, rseg: 5 });
  }
  // small wheel & lever
  const wh = grp(cg, 0.02, 0.91, 0.1);
  torus(wh, 0.145, 0.026, toon(0x5d4836, { grad: 'standard' }), 0, 0, 0, { ry: Math.PI / 2, rseg: 7, tseg: 22 });
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; cyl(wh, 0.014, 0.015, 0.27, 5, toon(0xc49e61, { grad: 'soft' }), 0, Math.sin(a) * 0.07, Math.cos(a) * 0.07, { rx: a, cast: false }); }
  sphere(wh, 0.038, toon(0xb99159, { grad: 'soft' }), 0, 0, 0, { ws: 8, hs: 5 });
  cyl(cg, 0.03, 0.04, 0.24, 8, teal, 0.17, 0.83, 0.1, { rz: Math.PI / 2 });
  // throttle lever
  tube(cg, [[-0.05, 0.66, 0.2], [-0.02, 0.78, 0.21], [0.01, 0.86, 0.22]], 0.018, toon(0x455a5b, { grad: 'standard' }), { seg: 7, rseg: 5 });
  sphere(cg, 0.035, toon(0xcb5f47, { grad: 'soft' }), 0.012, 0.875, 0.225, { ws: 9, hs: 6 });
  // radio box under the console
  box(cg, 0.2, 0.11, 0.24, teal, -0.01, 0.39, 0.27, { cast: false });
  sphere(cg, 0.018, toon(0xe3c36f, { grad: 'soft' }), 0.02, 0.39, 0.395, { ws: 6, hs: 4, cast: false });
  // outboard motor at the transom
  {
    const og = grp(g, -L / 2 - 0.11, 0.24, 0.02);
    roundedBox(og, 0.26, 0.34, 0.3, 0.06, toon(0xe7e9da, { grad: 'soft' }), 0, 0.18, 0, { segments: 3 });
    roundedBox(og, 0.3, 0.17, 0.34, 0.06, teal, 0, 0.38, 0, { segments: 3 });
    cyl(og, 0.026, 0.032, 0.84, 8, teal, 0, -0.42, 0.04, { rx: -0.12 });
    box(og, 0.07, 0.06, 0.3, teal, 0, -0.78, 0.1, { rx: -0.12 });
    for (let k = 0; k < 4; k++) box(og, 0.035, 0.026, 0.22, toon(0x2b4e54, { grad: 'deep' }), 0, 0.15 + k * 0.04, 0.16, { cast: false });
    box(og, 0.18, 0.05, 0.2, toon(0xd8b052, { grad: 'soft' }), 0, 0.47, 0.0, { cast: false });
    tube(og, [[0.04, 0.48, -0.1], [0.12, 0.61, -0.24], [0.18, 0.67, -0.28]], 0.02, toon(0x3e5053, { grad: 'standard' }), { seg: 8, rseg: 5 });
  }
  // a bucket, a coiled line and a little blue crate on the deck
  {
    const bg = grp(g, -0.86, deckY + 0.02, 0.25, 0.2);
    cyl(bg, 0.12, 0.1, 0.24, 14, toon(0x4d98a1, { grad: 'standard' }), 0, 0.12, 0, { open: true });
    torus(bg, 0.12, 0.016, toon(0x2e6970, { grad: 'standard' }), 0, 0.242, 0, { rx: Math.PI / 2, rseg: 5, tseg: 18 });
    tube(bg, [[-0.11, 0.23, 0], [-0.08, 0.34, 0.02], [0.08, 0.33, 0.02], [0.11, 0.23, 0]], 0.012, toon(0x3c5658, { grad: 'deep' }), { seg: 9, rseg: 4, cast: false });
  }
  for (let k = 0; k < 4; k++) torus(g, 0.16 - k * 0.012, 0.03, ropeMaterial(false), -0.95, deckY + 0.04 + k * 0.055, -0.2, { rx: Math.PI / 2, rz: 0.04 * k, rseg: 6, tseg: 20 });
  {
    const cg = grp(g, 0.38, deckY + 0.015, -0.22, 0.15);
    const s1 = toon(0xffffff, { map: T.texCrate('blue', 93), grad: 'soft' });
    const s2 = toon(0x3f8eac, { grad: 'soft' });
    box(cg, 0.43, 0.24, 0.3, [s1, s1, s2, s2, s1, s1], 0, 0.12, 0);
  }
  // landing net lying along the port gunwale
  tube(g, [[-1.0, deckY + 0.11, -0.32], [-0.2, deckY + 0.14, -0.39], [0.56, deckY + 0.15, -0.34]], 0.025, toon(0xc59e5f, { grad: 'soft' }), { seg: 16, rseg: 5 });
  torus(g, 0.15, 0.022, tealHi, 0.67, deckY + 0.155, -0.34, { rx: 0.25, rseg: 6, tseg: 20, cast: false });
  // life ring on the aft starboard quarter
  lifeRing(g, -0.9, deckY + 0.31, beam * 0.46 + 0.06, 0.88, 0.06);
  // tiny old pennant at the stern
  const staffX = -L * 0.48, staffZ = -0.22;
  cyl(g, 0.016, 0.021, 0.95, 7, toon(0x6d5a43, { grad: 'standard' }), staffX, deckY + 0.5, staffZ);
  const fg = new THREE.PlaneGeometry(0.38, 0.2, 7, 3); fg.translate(-0.19, 0, 0);
  const fm = toon(0xdc8a58, { grad: 'bright', side: THREE.DoubleSide, emissive: 0x5e4425, emissiveIntensity: 0.1 });
  const flag = new THREE.Mesh(fg, fm); flag.position.set(staffX - 0.01, deckY + 0.88, staffZ); flag.castShadow = true; g.add(flag);
  ctx.flags = ctx.flags || []; ctx.flags.push({ mesh: flag, base: fg.attributes.position.array.slice(), phase: 2.2, side: -1 });
  // small warm lantern at the bow cuddy (so the boat has a little life at dusk)
  const lm = toon(0xffe4a7, { grad: 'bright', emissive: 0xffc372, emissiveIntensity: 0.9 });
  sphere(g, 0.045, lm, bowX, deckY + 0.36, 0, { ws: 8, hs: 5, cast: false });
  sprite(g, 0xffd58a, 0.5, bowX, deckY + 0.36, 0.05, 0.25, true);
}

// ------------------------------------------------------------------ mooring lines
function worldPt(spec, p) {
  const c = Math.cos(spec.ry), s = Math.sin(spec.ry);
  return new THREE.Vector3(spec.x + p[0] * c + p[2] * s, p[1], spec.z - p[0] * s + p[2] * c);
}
function ropeLine(parent, a, b, sag, radius = 0.036) {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    pts.push(new THREE.Vector3(lerp(a.x, b.x, f), lerp(a.y, b.y, f) - 4 * sag * f * (1 - f), lerp(a.z, b.z, f)));
  }
  return tube(parent, pts, radius, ropeMaterial(false), { seg: 30, rseg: 6 });
}

export function buildBoats(scene, ctx) {
  ctx.boats = {};
  ctx.boatDRopes = null;
  ctx.radars = []; ctx.flags = []; ctx.raincoats = [];
  const order = ['A', 'B', 'C', 'D'];
  order.forEach((key, idx) => {
    const b = buildOne(scene, ctx, key, BOATS[key], idx);
    ctx.boats[key] = b;
  });
  // attach hull-side foam sprites now that the world's helper is fully initialised
  const pending = ctx.pendingFoam || [];
  for (const q of pending) {
    const mat = new THREE.SpriteMaterial({ map: ctx.foamTex || (ctx.foamTex = T.texFoam()), color: 0xf6fdf7, transparent: true, opacity: q.o, depthWrite: false, toneMapped: false });
    const sp = new THREE.Sprite(mat); sp.position.set(q.x, 0.055, q.z); sp.scale.set(q.s, q.s * 0.66, 1); sp.layers.set(LAYER.FX); sp.renderOrder = 4; scene.add(sp);
    ctx.foamSprites.push({ sprite: sp, baseX: q.x, baseZ: q.z, baseScale: q.s, baseOpacity: q.o, phase: q.x * 1.7 + q.z * 0.83 + 3.1, y: 0.055 });
  }

  // ----- mooring ropes: bollards on the quay / cleats on the platform
  const bollardTop = (id) => {
    const b = (ctx.bollards || []).find(x => x.id === id);
    return new THREE.Vector3(b.x, Y + 0.49, b.z);
  };
  const ropesRoot = grp(scene, 0, 0, 0);
  const A = ctx.boats.A, B = ctx.boats.B, C = ctx.boats.C, D = ctx.boats.D;
  // A: bow to b6, stern to b5
  ropeLine(ropesRoot, A.cleatsWorld.bowP, bollardTop('b6'), 0.16, 0.034);
  ropeLine(ropesRoot, A.cleatsWorld.sternP, bollardTop('b5'), 0.19, 0.034);
  // B: bow to b1, stern to b0
  ropeLine(ropesRoot, B.cleatsWorld.bowS, bollardTop('b1'), 0.18, 0.036);
  ropeLine(ropesRoot, B.cleatsWorld.sternP, bollardTop('b0'), 0.16, 0.036);
  // C: stern to b6, spring to b7, bow to b8
  ropeLine(ropesRoot, C.cleatsWorld.sternP, bollardTop('b6'), 0.16, 0.035);
  ropeLine(ropesRoot, C.cleatsWorld.midP, bollardTop('b7'), 0.13, 0.034);
  ropeLine(ropesRoot, C.cleatsWorld.bowP, bollardTop('b8'), 0.17, 0.035);
  // D: bow to b2, stern to the boarding-platform cleat (hidden while she is away)
  const dRopes = grp(scene, 0, 0, 0);
  ropeLine(dRopes, D.cleatsWorld.bowS, bollardTop('b2'), 0.2, 0.036);
  ropeLine(dRopes, D.cleatsWorld.sternS, new THREE.Vector3(4.28, 0.99, 2.94), 0.12, 0.035);
  ctx.boatDRopes = dRopes;

  // ----- per-frame motion: gentle bob for the three moored boats, flags, radar, oilskins
  ctx.extraUpdaters = ctx.extraUpdaters || [];
  ctx.extraUpdaters.push((t, camera, env) => {
    const wind = env.windDock || 0.25;
    for (const key of ['A', 'B', 'C']) {
      const b = ctx.boats[key];
      if (!b) continue;
      const g = b.group, ph = b.home.x * 1.7 + b.home.z * 0.9 + b.idx * 1.3;
      const wake = ctx.wakeAt ? ctx.wakeAt(b.home.x, b.home.z, t) : 0;
      g.position.y = Math.sin(t * 1.12 + ph) * 0.017 + Math.sin(t * 0.67 + ph * 2.1) * 0.008 + wake * 0.022;
      g.rotation.order = 'YXZ';
      g.rotation.set(Math.sin(t * 0.85 + ph * 1.3) * 0.011 + wake * 0.02, b.home.ry, Math.sin(t * 1.17 + ph) * 0.017 + Math.sin(t * 0.58 + ph) * 0.007 + wake * 0.042);
    }
    // flags flutter in each boat's local frame
    for (const fl of ctx.flags) {
      const pa = fl.mesh.geometry.attributes.position;
      const base = fl.base;
      for (let i = 0; i < pa.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1];
        const f = clamp(-bx / 0.5, 0, 1);
        const w = 0.35 + wind * 0.9;
        pa.setZ(i, Math.sin(t * (5.5 + 4.2 * wind) + bx * 11.0 + fl.phase) * 0.065 * f * w + Math.sin(t * 2.1 + by * 9 + fl.phase) * 0.02 * f);
        pa.setY(i, by - f * f * 0.04 * w + Math.sin(t * 3.8 + bx * 9 + fl.phase) * 0.018 * f * w);
      }
      pa.needsUpdate = true;
    }
    // radar domes turn lazily
    for (const r of ctx.radars) if (r.spin) r.spin.rotation.y = t * 1.65 + r.phase;
    // oilskins lift a little with the draft from the open door
    for (const r of ctx.raincoats) {
      r.group.rotation.z = 0.035 + Math.sin(t * 1.3 + r.phase) * 0.024 * (0.65 + wind * 0.7);
      r.group.rotation.x = Math.sin(t * 1.7 + r.phase * 1.4) * 0.032 * (0.4 + wind);
    }
    // pull rope on the roller shutter sways
    if (ctx.shutterPull) { ctx.shutterPull.rotation.z = Math.sin(t * 1.45) * 0.055 * (0.5 + wind); ctx.shutterPull.rotation.x = Math.sin(t * 1.08 + 0.3) * 0.035 * (0.6 + wind); }
    // wind chimes tinkle
    if (ctx.chime) { ctx.chime.rotation.z = Math.sin(t * 1.7 + 0.2) * 0.09 * (0.5 + wind); ctx.chime.rotation.x = Math.sin(t * 1.35) * 0.07 * (0.4 + wind); }
    if (ctx.chime2) { ctx.chime2.rotation.z = Math.sin(t * 1.9 + 1.1) * 0.12 * (0.5 + wind); ctx.chime2.rotation.x = Math.sin(t * 1.5 + 0.4) * 0.08 * (0.4 + wind); }
  });
}
