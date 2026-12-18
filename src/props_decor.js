// Quiet personal objects and quay details: two silver instrument cases, the
// clear vinyl umbrella, the upturned wooden skiff and all painted ground markings.
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, silverMat, glassMat, box, roundedBox, cyl, sphere, torus, tube, plane, grp,
  sprite, canvasTex, roundRectPath, FONT, repeatTex, mulberry32, clamp, lerp, TAU,
} from './core.js';
import * as T from './textures.js';
import { LAYOUT } from './layout.js';
import { createHullData, buildGunwale } from './hull.js';

const Y = LAYOUT.base.topY;

// ------------------------------------------------------------------ instrument hard cases
function stickerPlane(parent, kind, x, y, z, rz = 0, w = 0.34, h = 0.17) {
  const mat = new THREE.MeshBasicMaterial({ map: T.texSticker(kind), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const holder = grp(parent, x, y, z);
  holder.rotation.x = -Math.PI / 2;
  const m = plane(holder, w, h, mat, 0, 0, 0, { rz });
  m.layers.set(LAYER.FX); m.castShadow = false; m.receiveShadow = false;
  return m;
}

function makeInstrumentCase(scene, x, z, ry, w, d, h, tone = 0xb8c5c6, style = 0) {
  const g = grp(scene, x, Y, z, ry);
  const shell = silverMat(tone, { roughness: 0.34, metalness: 0.42 });
  const shellDark = toon(0x748688, { grad: 'standard' });
  const trim = toon(0x9cadad, { grad: 'soft' });
  const darkLeather = toon(0x514338, { grad: 'standard' });
  // body sits on little rubber feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.036, 0.04, 0.035, 8, toon(0x3e4e50, { grad: 'deep' }), sx * (w / 2 - 0.12), 0.018, sz * (d / 2 - 0.1), { cast: false });
  const cy = 0.035 + h / 2;
  const body = roundedBox(g, w, h, d, Math.min(0.085, h * 0.44), shell, 0, cy, 0, { segments: 4 });
  // dark seam around the middle
  const seam = roundedBox(g, w + 0.017, 0.026, d + 0.017, 0.022, shellDark, 0, cy + h * 0.08, 0, { segments: 2, cast: false });
  // raised reinforcing ribs on top
  for (const rx of [-0.3, 0, 0.3]) {
    roundedBox(g, 0.042, 0.02, d * 0.76, 0.01, trim, rx * w, cy + h / 2 + 0.004, 0, { segments: 2, cast: false });
  }
  for (const rz of [-0.22, 0.22]) {
    roundedBox(g, w * 0.74, 0.018, 0.036, 0.008, trim, 0, cy + h / 2 + 0.008, rz * d, { segments: 2, cast: false });
  }
  // metal corner caps
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(g, 0.095, 0.06, 0.095, 0.026, toon(0xd5dbd5, { grad: 'soft' }), sx * (w / 2 - 0.055), cy + h / 2 - 0.022, sz * (d / 2 - 0.055), { segments: 2, cast: false });
    roundedBox(g, 0.095, 0.05, 0.095, 0.024, toon(0xd0d8d3, { grad: 'soft' }), sx * (w / 2 - 0.055), 0.07, sz * (d / 2 - 0.055), { segments: 2, cast: false });
  }
  // latches, hinges and a little keyhole
  const fz = d / 2 + 0.005;
  for (const lx of [-0.31, 0, 0.31]) {
    roundedBox(g, 0.095, 0.07, 0.036, 0.014, toon(0xd8b777, { grad: 'soft' }), lx * w, cy + h * 0.08, fz + 0.012, { segments: 2, cast: false });
    box(g, 0.054, 0.022, 0.02, toon(0x725f3f, { grad: 'deep' }), lx * w, cy + h * 0.08 + 0.005, fz + 0.034, { cast: false });
  }
  for (const hx of [-0.3, 0.3]) {
    box(g, 0.085, 0.09, 0.035, toon(0x75888a, { grad: 'standard' }), hx * w, cy + h * 0.08, -fz - 0.01, { cast: false });
  }
  // leather carry handle on the front
  tube(g, [[-w * 0.15, cy, fz + 0.03], [-w * 0.12, cy + 0.02, fz + 0.12], [0, cy + 0.03, fz + 0.16], [w * 0.12, cy + 0.02, fz + 0.12], [w * 0.15, cy, fz + 0.03]], 0.033, darkLeather, { seg: 14, rseg: 6 });
  for (const hx of [-w * 0.15, w * 0.15]) box(g, 0.07, 0.06, 0.06, toon(0xc7ad77, { grad: 'soft' }), hx, cy, fz + 0.03, { cast: false });
  // side strap anchors
  for (const sx of [-1, 1]) box(g, 0.045, 0.115, 0.17, toon(0x8c9c9c, { grad: 'standard' }), sx * (w / 2 + 0.013), cy, 0, { cast: false });
  // top stickers
  stickerPlane(g, style === 0 ? 0 : 2, -w * 0.17, cy + h / 2 + 0.033, -d * 0.12, 0.12, 0.35, 0.17);
  stickerPlane(g, 1, w * 0.17, cy + h / 2 + 0.034, -d * 0.03, -0.08, 0.3, 0.15);
  // scuffs and edge glints
  for (let i = 0; i < 6; i++) {
    const gx = (i % 2 ? 1 : -1) * (w / 2 + 0.004); // side decals as tiny soft glints
    const gy = cy + (i - 2.5) * 0.025;
    box(g, 0.012, 0.024, 0.12 + i * 0.012, basic(0xf6fcf4, { transparent: true, opacity: 0.22 }), gx, gy, (i % 3 - 1) * 0.1, { cast: false });
  }
  return g;
}

export function buildCasesAndUmbrella(scene, ctx) {
  // ----- the two hard cases, set down side by side beside the steps
  makeInstrumentCase(scene, 2.33, 6.42, -0.24, 1.08, 0.68, 0.275, 0xb9c6c6, 0);
  makeInstrumentCase(scene, 3.2, 6.7, 0.14, 0.84, 0.55, 0.235, 0xc5cfcc, 2);
  // a small notebook and pencil resting on the larger case
  {
    const g = grp(scene, 2.06, Y + 0.035 + 0.275 + 0.02, 6.48, -0.2);
    roundedBox(g, 0.26, 0.03, 0.34, 0.012, toon(0x4d8a8e, { grad: 'soft' }), 0, 0.03, 0);
    box(g, 0.245, 0.028, 0.018, toon(0xe9e1c4, { grad: 'soft' }), 0, 0.045, 0.155, { cast: false });
    // pencil
    cyl(g, 0.008, 0.008, 0.32, 5, toon(0xd9b354, { grad: 'standard' }), -0.39, 0.03, 0.12, { rz: Math.PI / 2, ry: 0.22, cast: false });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.06, 5), toon(0x514439, { grad: 'deep' }));
    tip.rotation.z = -Math.PI / 2; tip.rotation.y = 0.22; tip.position.set(-0.57, 0.03, 0.155); g.add(tip);
  }
  // wet footprints / puddle-side glint near the cases is added by the water module.

  // ----- transparent vinyl umbrella leaning at the steps
  const U = grp(scene, 3.87, Y + 0.012, 5.16, 0.2);
  U.rotation.set(-0.43, 0.2, 0.115);
  const shaftMat = toon(0xdce5df, { grad: 'bright' });
  const handleMat = toon(0xf1ead8, { grad: 'soft' });
  // J handle (curved white plastic) and silver shaft
  tube(U, [[0, 0.22, 0], [0, 0.1, 0], [0.018, 0.03, 0.005], [0.09, 0.002, 0.015], [0.17, 0.035, 0.028], [0.2, 0.115, 0.03], [0.19, 0.16, 0.025]], 0.031, handleMat, { seg: 18, rseg: 7 });
  cyl(U, 0.024, 0.026, 1.62, 8, shaftMat, 0, 0.99, 0);
  cyl(U, 0.019, 0.019, 0.12, 8, toon(0x92a6a5, { grad: 'soft' }), 0, 1.78, 0);
  // canopy: a shallow transparent dome with a slight warm cream tint
  const R = 0.7, th = Math.PI * 0.42;
  const canopyGeo = new THREE.SphereGeometry(R, 32, 12, 0, TAU, 0, th);
  canopyGeo.scale(1, 0.64, 1);
  const canopyMat = new THREE.MeshPhongMaterial({
    color: 0xe2f5f1, specular: 0xffffff, shininess: 170, transparent: true, opacity: 0.56,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 1.7, 0); canopy.layers.set(LAYER.GLASS); canopy.renderOrder = 5; U.add(canopy);
  // subtle second skin for double-edge sheen
  const canopyMat2 = new THREE.MeshBasicMaterial({ color: 0xfffdf1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
  const canopy2 = new THREE.Mesh(canopyGeo, canopyMat2);
  canopy2.position.set(0, 1.706, 0); canopy2.scale.set(0.985, 1.0, 0.985); canopy2.layers.set(LAYER.GLASS); canopy2.renderOrder = 5; U.add(canopy2);
  const hubY = 1.7 + R * 0.64;
  const rimY = 1.7 + Math.sin(th) * 0 + R * Math.cos(th) * 0.64;
  // actually rim height: top of sphere is +R*.64; rim at cos(th)*R*.64 above centre
  // wait: sphere pole is +R, theta measured from pole -> rim is cos(th)*R*.64 = 0.248*.7*.64
  // computed numerically and reused by the ribs & droplets
  const rimR = R * Math.sin(th), rimH = R * Math.cos(th) * 0.64;
  // a soft bright rim makes the vinyl canopy read clearly against the wet ground
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(rimR, 0.011, 6, 48),
    new THREE.MeshBasicMaterial({ color: 0xf8fff9, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.set(0, 1.7 + rimH + 0.002, 0);
  rimRing.layers.set(LAYER.GLASS); rimRing.renderOrder = 6; U.add(rimRing);
  const ribMat = toon(0xf4f1df, { grad: 'bright' });
  const ribDots = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.15;
    const p0 = new THREE.Vector3(0, 1.7 + R * 0.64, 0);
    const p1 = new THREE.Vector3(Math.cos(a) * rimR * 0.45, 1.7 + rimR * 0.45 * 0.25 + (R * 0.64) * 0.72, Math.sin(a) * rimR * 0.45);
    const rr2 = rimR * 0.87;
    const p2 = new THREE.Vector3(Math.cos(a) * rr2, 1.7 + R * 0.64 * Math.sqrt(Math.max(0.001, 1 - Math.pow(rr2 / R, 2))) + 0.006, Math.sin(a) * rr2);
    const p3 = new THREE.Vector3(Math.cos(a) * rimR, 1.7 + rimH - 0.005, Math.sin(a) * rimR);
    tube(U, [p0, p1, p2, p3], 0.0075, ribMat, { seg: 16, rseg: 4, cast: false });
    // small rounded rib tip
    const tipM = sphere(U, 0.022, ribMat, p3.x, p3.y, p3.z, { ws: 8, hs: 5, cast: false });
    // droplets gathered along the rim
    const nDrops = i % 2 === 0 ? 3 : 2;
    for (let k = 0; k < nDrops; k++) {
      const aa = a + (k - (nDrops - 1) / 2) * 0.12;
      const rr = rimR * (0.94 - k * 0.018);
      const dx = Math.cos(aa) * rr, dz = Math.sin(aa) * rr;
      const dy = 1.7 + rimH + 0.006 + (k % 2) * 0.012;
      const bead = sphere(U, 0.011 + (k % 3) * 0.0035, new THREE.MeshPhongMaterial({ color: 0xf4fffb, specular: 0xffffff, shininess: 240, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false }), dx, dy, dz, { ws: 8, hs: 6, cast: false, sx: 1.0, sy: 1.25 });
      bead.layers.set(LAYER.GLASS);
      if (k === 0 && i % 2 === 0) ribDots.push(new THREE.Vector3(dx, dy - 0.01, dz));
    }
  }
  // little vinyl canopy labels printed on the edge
  for (const a of [0.45, 2.9, 4.7]) {
    const gx = Math.cos(a) * rimR * 0.86, gz = Math.sin(a) * rimR * 0.86;
    plane(U, 0.09, 0.055, basic(0xf5f2e8, { transparent: true, opacity: 0.72, side: THREE.DoubleSide }), gx, 1.7 + rimH + 0.075, gz, { rx: -0.3, ry: -a });
  }
  // tiny transparent droplet beads scattered up the dome
  const dropMat = new THREE.MeshPhongMaterial({ color: 0xf0fffb, specular: 0xffffff, shininess: 220, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false });
  const rng = mulberry32(515);
  for (let i = 0; i < 20; i++) {
    const a = rng() * TAU, rr = rimR * (0.25 + rng() * 0.68);
    const yy = 1.7 + R * 0.64 * Math.sqrt(Math.max(0, 1 - Math.pow(rr / R, 2))) + 0.004;
    const b = sphere(U, 0.009 + rng() * 0.006, dropMat, Math.cos(a) * rr, yy, Math.sin(a) * rr, { ws: 7, hs: 5, cast: false, sy: 1.2 });
    b.layers.set(LAYER.GLASS);
  }
  // hub cap and little tie strap rolled around the shaft
  sphere(U, 0.035, toon(0xf0e9d4, { grad: 'soft' }), 0, hubY, 0, { ws: 10, hs: 6, sy: 0.6 });
  cyl(U, 0.033, 0.033, 0.055, 8, toon(0x5c7778, { grad: 'standard' }), 0.05, 1.28, 0.025, { rz: 1.15 });
  // faint sheen streaks on the canopy
  const sheen = plane(U, 0.42, 0.13, new THREE.MeshBasicMaterial({ color: 0xfffdec, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }), -0.18, 1.7 + R * 0.5, 0.35, { rx: -0.8, rz: 0.55 });
  sheen.layers.set(LAYER.GLASS); sheen.renderOrder = 6;
  ctx.umbrella = { group: U, beads: ribDots };
  return U;
}

// world-space positions of the umbrella's rim beads (a few of them drip)
export function umbrellaDripPoints(ctx) {
  const U = ctx.umbrella?.group;
  if (!U) return [];
  U.updateMatrixWorld(true);
  return (ctx.umbrella.beads || []).map(v => v.clone().applyMatrix4(U.matrixWorld));
}

// ------------------------------------------------------------------ upturned skiff (cat shelter)
export function buildSkiff(scene, ctx) {
  const S = LAYOUT.skiff;
  const outer = grp(scene, S.x, Y, S.z, S.ry);
  // a low, warm bounce light tucked under the upturned hull so the sheltering cat stays readable
  const catGlow = new THREE.PointLight(0xffe8c4, 1.6, 2.1, 2.0);
  catGlow.position.set(S.x - 0.1, Y + 0.48, S.z + 0.5);
  scene.add(catGlow);
  const woodDark = toon(0x6f5740, { grad: 'standard' });
  const woodMid = toon(0x9a7b57, { grad: 'soft' });
  // two pairs of sturdy chocks keep the gunwales up off the wet quay
  for (const sx of [-0.62, 0.58]) for (const sz of [-0.31, 0.31]) {
    box(outer, 0.18, 0.4, 0.17, woodMid, sx, 0.205, sz, { ry: 0.04 * sz, cast: true });
    box(outer, 0.22, 0.055, 0.19, woodDark, sx, 0.028, sz);
    // tiny packing wedges
    box(outer, 0.13, 0.055, 0.13, woodDark, sx, 0.42, sz, { cast: false });
  }
  // a horizontal cross-batten under the hull
  box(outer, 1.4, 0.075, 0.1, woodDark, 0, 0.335, 0.22, { cast: true });
  // upside-down lofted hull
  const flipped = grp(outer, 0, 0.876, 0);
  flipped.rotation.z = Math.PI;
  const params = { length: 2.42, beam: 0.92, freeboard: 0.41, draft: 0.235 };
  const data = createHullData(params);
  const hullMat = toon(0xffffff, { map: T.texSkiffHull(53), grad: 'soft', side: THREE.DoubleSide });
  const hull = new THREE.Mesh(data.geometry, hullMat);
  hull.castShadow = true; hull.receiveShadow = true; flipped.add(hull);
  // keel strip on top (now facing the sky), dark worn oak
  tube(flipped, [[-1.05, -0.265, 0], [-0.7, -0.285, 0], [0, -0.3, 0], [0.7, -0.285, 0], [1.05, -0.265, 0]], 0.04, woodDark, { seg: 24, rseg: 6 });
  cyl(flipped, 0.035, 0.055, 0.29, 8, woodDark, 1.17, -0.195, 0, { rz: -0.95 });
  // oak gunwale rim, now the lower lip resting on the chocks
  const rim = buildGunwale(flipped, params, toon(0x6d5239, { grad: 'standard' }), { radius: 0.036 });
  // a pair of raised rubbing strakes on the outside of the hull (visible on top after the flip)
  for (const s of [-1, 1]) {
    tube(flipped, [[-1.02, -0.035, s * 0.37], [-0.5, 0.045, s * 0.425], [0.25, 0.06, s * 0.39], [0.85, 0.015, s * 0.23]], 0.027, woodMid, { seg: 18, rseg: 5 });
  }
  // old rope tied around the upturned hull
  for (const [xx, zz, ry] of [[-0.78, 0.05, 0.1], [0.82, 0.03, -0.12]]) {
    // two arcs over the top and down the sides, approximated with tubes on the outer group coords
    tube(outer, [[xx, 0.47, zz - 0.48], [xx, 0.95, zz - 0.42], [xx, 1.11, zz], [xx, 0.95, zz + 0.42], [xx, 0.47, zz + 0.48]], 0.022, toon(0xc28b54, { grad: 'soft' }), { seg: 18, rseg: 5 });
  }
  // a wooden paddle peeking out from under the hull
  tube(outer, [[-0.95, 0.055, 0.42], [-0.35, 0.05, 0.5], [0.2, 0.045, 0.5]], 0.024, woodMid, { seg: 10, rseg: 5 });
  box(outer, 0.4, 0.028, 0.18, woodMid, -1.08, 0.055, 0.4, { ry: 0.2, cast: false });
  // a faded name on the upturned hull, painted on a little plate
  const plate = plane(outer, 0.48, 0.135, toon(0xffffff, { map: T.texNamePlate('日和丸', '#594a39', 'TAIYOU-U'), grad: 'soft' }), -0.15, 1.145, 0.33, { rx: -0.1, ry: 0.04 });
  ctx.skiff = { group: outer, hull, flipped, params };
  return outer;
}

// ------------------------------------------------------------------ painted quay markings
function decalTexture(draw, w = 512, h = 512) {
  return canvasTex(w, h, (ctx, cw, ch) => {
    ctx.clearRect(0, 0, cw, ch);
    draw(ctx, cw, ch);
  }, { aniso: 8, name: 'ground-decal' });
}

function wear(ctx, w, h, seed = 1, n = 60) {
  const rng = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 0.2 + rng() * 0.45;
    ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 2 + rng() * 16, 1 + rng() * 6, rng() * TAU, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

export function buildDockMarkings(scene, ctx) {
  // ----- faded "SLOW / スロープ" stencil guiding down the slipway
  const texSlope = decalTexture((c, w, h) => {
    c.save(); c.translate(w / 2, h / 2);
    c.strokeStyle = 'rgba(236,208,82,0.92)'; c.fillStyle = 'rgba(236,208,82,0.92)';
    c.lineWidth = 17; c.lineJoin = 'miter';
    for (let k = 0; k < 3; k++) {
      const y = -h * 0.34 + k * 85;
      c.beginPath(); c.moveTo(-w * 0.33, y); c.lineTo(0, y + 72); c.lineTo(w * 0.33, y); c.stroke();
    }
    c.font = 'bold 92px "Microsoft YaHei", sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(232,226,199,0.9)';
    c.fillText('スロープ', 0, 88);
    c.font = 'bold 34px Consolas, monospace'; c.fillStyle = 'rgba(237,205,106,0.9)';
    c.fillText('S L O W   ·   W E T   S U R F A C E', 0, 146);
    c.restore();
    wear(c, w, h, 41, 110);
  }, 384, 512);
  groundDecal(scene, 10.21, 5.34, 1.12, 1.48, texSlope, 0.0, 0.75);

  // ----- stencilled "KEEP CLEAR" loading bay by the warehouse
  const texKeep = decalTexture((c, w, h) => {
    c.strokeStyle = 'rgba(52,121,134,0.9)'; c.lineWidth = 12;
    roundRectPath(c, 16, 20, w - 32, h - 40, 11); c.stroke();
    c.strokeStyle = 'rgba(232,203,83,0.86)'; c.lineWidth = 16;
    for (let i = 0; i < 8; i++) { const x = 32 + i * 59; c.beginPath(); c.moveTo(x, h - 34); c.lineTo(x + 84, 68); c.stroke(); }
    c.save(); c.translate(w / 2, h / 2 + 9); c.rotate(-0.024);
    c.fillStyle = 'rgba(42,96,106,0.9)'; c.fillRect(64, -48, w - 128, 88);
    c.fillStyle = 'rgba(244,236,205,0.94)'; c.font = 'bold 44px "Microsoft YaHei", sans-serif'; c.textAlign = 'center';
    c.fillText('荷 捌 き 区 域', 0, -10);
    c.font = 'bold 21px Consolas, monospace'; c.fillStyle = 'rgba(240,208,102,0.94)'; c.fillText('KEEP CLEAR  ·  FISHERMEN ONLY', 0, 24);
    c.restore();
    wear(c, w, h, 43, 90);
  }, 640, 384);
  groundDecal(scene, -4.35, 1.9, 1.72, 1.02, texKeep, 0.08, 0.62);

  // a smaller painted bay by the waiting room
  const texBay = decalTexture((c, w, h) => {
    c.strokeStyle = 'rgba(223,193,85,0.82)'; c.lineWidth = 10;
    roundRectPath(c, 12, 14, w - 24, h - 28, 8); c.stroke();
    c.fillStyle = 'rgba(240,225,170,0.84)'; c.font = 'bold 62px "Microsoft YaHei", sans-serif'; c.textAlign = 'center';
    c.fillText('乗船待ち', w / 2, h / 2 - 4);
    c.font = 'bold 25px Consolas, monospace'; c.fillText('WAITING  ·  NO PARKING', w / 2, h / 2 + 44);
    wear(c, w, h, 47, 75);
  }, 512, 256);
  groundDecal(scene, -3.8, 10.3, 1.4, 0.7, texBay, 0.06, 0.52);

  // ----- three cast-iron drain grates with wet rims
  const iron = toon(0x304447, { grad: 'deep' });
  const grate = (x, z, ry, w = 0.6, d = 0.4) => {
    const g = grp(scene, x, Y + 0.012, z, ry);
    box(g, w + 0.06, 0.025, d + 0.06, toon(0x78908d, { grad: 'soft' }), 0, 0.0, 0, { cast: false });
    box(g, w, 0.03, d, iron, 0, 0.008, 0, { cast: false });
    for (let k = 0; k < 7; k++) box(g, w - 0.14, 0.035, 0.024, basic(0x142e33), 0, 0.026, -d / 2 + 0.09 + k * (d - 0.18) / 6, { cast: false });
    for (let k = 0; k < 3; k++) box(g, 0.028, 0.036, d - 0.03, toon(0x3e5659, { grad: 'standard' }), -w / 2 + 0.09 + k * (w - 0.18) / 2, 0.027, 0, { cast: false });
    // damp halo
    const halo = ellipseMark2(g, 0, 0.002, w * 0.72, d * 0.8, 0x4e7f7d, 0.2);
    return g;
  };
  grate(4.66, 7.66, 0.12);
  grate(0.4, 5.96, -0.14);
  grate(7.58, 8.54, 0.1);
  grate(11.15, 7.3, 0.4, 0.48, 0.34);

  // ----- round manhole cover, slightly proud of the deck
  {
    const g = grp(scene, 5.38, Y + 0.008, 8.82);
    const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.028, 28), toon(0x536c6d, { grad: 'standard' }));
    cover.position.y = 0.005; cover.castShadow = false; cover.receiveShadow = true; g.add(cover);
    torus(g, 0.365, 0.022, toon(0x334c50, { grad: 'deep' }), 0, 0.016, 0, { rx: Math.PI / 2, rseg: 5, tseg: 30, cast: false });
    torus(g, 0.25, 0.014, toon(0x2f484c, { grad: 'deep' }), 0, 0.021, 0, { rx: Math.PI / 2, rseg: 4, tseg: 24, cast: false });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      box(g, 0.29, 0.013, 0.026, toon(0x2f484c, { grad: 'deep' }), Math.cos(a) * 0.14, 0.022, Math.sin(a) * 0.14, { ry: -a, cast: false });
    }
    ellipseMark2(g, 0, 0.0, 0.52, 0.52, 0x46736f, 0.16);
  }

  // a faint painted route line from the waiting room to the steps
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf0d681, transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 7; i++) {
    const x = -3.4 + i * 0.72, z = 8.92 - Math.sin(i * 0.4) * 0.12;
    const seg = plane(scene, 0.42, 0.11, lineMat, x, Y + 0.013, z, { rx: -Math.PI / 2, ry: 0.04 + i * 0.025 });
    seg.layers.set(LAYER.DECAL); seg.castShadow = false; seg.receiveShadow = false;
  }
  // a hand-painted arrow by the steps
  const arrowTex = decalTexture((c, w, h) => {
    c.fillStyle = 'rgba(241,217,146,0.82)'; c.strokeStyle = 'rgba(241,217,146,0.82)'; c.lineWidth = 16;
    c.beginPath(); c.moveTo(46, h * 0.5); c.lineTo(w - 104, h * 0.5); c.stroke();
    c.beginPath(); c.moveTo(w - 34, h * 0.5); c.lineTo(w - 114, h * 0.25); c.lineTo(w - 114, h * 0.75); c.closePath(); c.fill();
    c.font = 'bold 24px Consolas, monospace'; c.fillText('STEPS', 58, h * 0.5 - 24);
    wear(c, w, h, 49, 50);
  }, 384, 128);
  groundDecal(scene, 1.26, 5.75, 0.95, 0.32, arrowTex, 0.05, 0.55);

  // wet tire scrub marks curving up the slipway
  const rng = mulberry32(74);
  const scrubMat = new THREE.MeshBasicMaterial({ color: 0x486b6b, transparent: true, opacity: 0.22, depthWrite: false });
  for (const side of [-0.32, 0.32]) {
    for (let i = 0; i < 11; i++) {
      const z = 5.5 - i * 0.13;
      const m = plane(scene, 0.11 + rng() * 0.05, 0.13, scrubMat, 10.19 + side + Math.sin(i * 0.5) * 0.04, Y + 0.014, z, { rx: -Math.PI / 2, ry: 0.1 });
      m.layers.set(LAYER.DECAL); m.castShadow = false; m.receiveShadow = false;
    }
  }
  ctx.dockDecals = true;
}

function groundDecal(scene, x, z, w, d, tex, rot = 0, opacity = 0.7) {
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, Y + 0.011, z); m.rotation.y = rot; m.layers.set(LAYER.DECAL); m.renderOrder = 1;
  m.castShadow = false; m.receiveShadow = false; scene.add(m);
  return m;
}

function ellipseMark2(parent, x, y, rx, rz, color, opacity) {
  const geo = new THREE.CircleGeometry(1, 24); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  m.position.set(x, y, 0); m.scale.set(rx, 1, rz); m.layers.set(LAYER.FX); parent.add(m);
  return m;
}
