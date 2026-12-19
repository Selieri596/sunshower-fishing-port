// The two interiors the viewer can look straight into: the fishery co-op
// warehouse with its half-raised roller shutter, and the glass-fronted waiting room.
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, glassMat, glowMat, box, boxB, roundedBox, cyl, sphere, torus, tube, plane, groundRect,
  grp, sprite, cable, addBeam, canvasTex, roundRectPath, FONT, repeatTex, mulberry32, clamp, lerp, smoothstep, TAU,
} from './core.js';
import * as T from './textures.js';
import { LAYOUT } from './layout.js';
import { makeCrate } from './props_quay.js';

const Y = LAYOUT.base.topY;

// ---------------------------------------------------------------- local printed matter
function makeShutterTex() {
  return canvasTex(768, 384, (ctx, w, h) => {
    const rng = mulberry32(311);
    ctx.fillStyle = '#d6ddd0'; ctx.fillRect(0, 0, w, h);
    const slats = 13, sh = h / slats;
    for (let i = 0; i < slats; i++) {
      const y = i * sh;
      const g = ctx.createLinearGradient(0, y, 0, y + sh);
      g.addColorStop(0, '#eef0e2'); g.addColorStop(0.24, '#e3e8da'); g.addColorStop(0.58, '#bac9c0'); g.addColorStop(0.84, '#8da7a2'); g.addColorStop(1, '#6c8987');
      ctx.fillStyle = g; ctx.fillRect(0, y, w, sh);
      ctx.fillStyle = 'rgba(37,69,72,0.55)'; ctx.fillRect(0, y + sh - 4, w, 4);
      ctx.fillStyle = 'rgba(255,255,241,0.45)'; ctx.fillRect(0, y + 3, w, 2.5);
      // repeated embossed panels
      for (let x = 30; x < w; x += 84) {
        ctx.fillStyle = 'rgba(58,93,96,0.16)'; roundRectPath(ctx, x, y + sh * 0.28, 54, sh * 0.4, 4); ctx.fill();
      }
    }
    // faded stencil and grime
    ctx.save(); ctx.translate(w / 2, h * 0.58); ctx.rotate(-0.012);
    ctx.fillStyle = 'rgba(47,92,96,0.72)'; ctx.font = `bold 64px ${FONT.sans}`; ctx.textAlign = 'center';
    ctx.fillText('太 阳 雨 渔 协', 0, 0);
    ctx.font = `bold 25px ${FONT.mono}`; ctx.fillStyle = 'rgba(47,92,96,0.62)'; ctx.fillText('TAIYOU-U FISHERY CO-OPERATIVE', 0, 40);
    ctx.restore();
    for (let i = 0; i < 22; i++) {
      const x = rng() * w, y = rng() * h;
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 7 + rng() * 23, 8 + rng() * 28, rng() * 2, 0, TAU); ctx.clip();
      ctx.fillStyle = 'rgba(156,91,54,0.32)'; ctx.fillRect(x - 30, y - 40, 60, 80); ctx.restore();
    }
    for (let i = 0; i < 12; i++) ellipseFill(ctx, rng() * w, rng() * h, 12 + rng() * 30, 2 + rng() * 5, rng() > 0.5 ? '#fffbe9' : '#6c8b85', 0.2);
    // water runs and scratches
    for (let i = 0; i < 18; i++) {
      const x = rng() * w, y = rng() * h * 0.6;
      const g = ctx.createLinearGradient(0, y, 0, y + 80 + rng() * 120);
      g.addColorStop(0, 'rgba(62,84,80,0.22)'); g.addColorStop(1, 'rgba(62,84,80,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 2 + rng() * 5, 100 + rng() * 80);
    }
  }, { aniso: 8, name: 'shutter' });
}
function ellipseFill(ctx, x, y, rx, ry, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.restore();
}

function makeScaleDial() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#e9e5d2'; ctx.beginPath(); ctx.arc(128, 128, 124, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3d6266'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(128, 128, 116, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#3d5d60'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 20; i++) {
      const a = -Math.PI * 0.82 + i / 20 * Math.PI * 1.64;
      const r0 = i % 2 === 0 ? 76 : 88, r1 = 103;
      ctx.strokeStyle = '#35595c'; ctx.lineWidth = i % 5 === 0 ? 5 : 2.5;
      ctx.beginPath(); ctx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); ctx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); ctx.stroke();
      if (i % 5 === 0) { ctx.font = `bold 20px ${FONT.mono}`; ctx.fillStyle = '#36585b'; ctx.fillText(String(i), 128 + Math.cos(a) * 58, 128 + Math.sin(a) * 58); }
    }
    ctx.font = `bold 17px ${FONT.sans}`; ctx.fillStyle = '#8a6a4e'; ctx.fillText('kg', 128, 186);
    ctx.font = `bold 13px ${FONT.mono}`; ctx.fillStyle = '#80928e'; ctx.fillText('TAIYOU SCALE', 128, 82);
    // needle points at about 7.5kg
    ctx.save(); ctx.translate(128, 128); ctx.rotate(0.42);
    ctx.fillStyle = '#c65c45'; ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-2, -78); ctx.lineTo(0, -94); ctx.lineTo(2, -78); ctx.lineTo(5, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#3d5e61'; ctx.beginPath(); ctx.arc(128, 128, 13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e2ddc7'; ctx.beginPath(); ctx.arc(128, 128, 5, 0, TAU); ctx.fill();
    // glass glint
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(128, 128, 101, -2.4, -1.3); ctx.stroke();
  }, { aniso: 8, name: 'scale-dial' });
}

function makeFareTex() {
  return canvasTex(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f2ecd4'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#436e70'; ctx.lineWidth = 10; ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = '#2f5c61'; ctx.textAlign = 'center'; ctx.font = `bold 62px ${FONT.serif}`; ctx.fillText('乗 船 券', w / 2, 92);
    ctx.strokeStyle = '#c4644d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(86, 118); ctx.lineTo(w - 86, 118); ctx.stroke();
    ctx.fillStyle = '#395b5d'; ctx.font = `bold 48px ${FONT.mono}`; ctx.fillText('300 円', w / 2, 192);
    ctx.font = `bold 25px ${FONT.sans}`; ctx.fillText('大人 300円 ・ 小人 150円', w / 2, 246);
    ctx.fillStyle = '#6b7c6d'; ctx.font = `19px ${FONT.sans}`; ctx.fillText('太 阳 雨 渔 港  ⇄  松 风 崎', w / 2, 288);
    for (let i = 0; i < 10; i++) ellipseFill(ctx, (i * 61) % w, 20 + (i * 43) % (h - 40), 5 + i % 7, 2 + i % 4, '#8a9b88', 0.2);
  }, { aniso: 8, name: 'fare-sign' });
}

function makeFreezerLabel() {
  return canvasTex(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#ecf1e7'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3c727b'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#2d606b'; ctx.font = `bold 76px ${FONT.display}`; ctx.textAlign = 'center'; ctx.fillText('業 務 用', w / 2, 86);
    ctx.fillStyle = '#cb5d44'; ctx.font = `bold 44px ${FONT.sans}`; ctx.fillText('冷 凍 庫  −18°C', w / 2, 148);
  }, { aniso: 8, name: 'freezer-label' });
}

function makeMatTex() {
  return canvasTex(384, 192, (ctx, w, h) => {
    ctx.fillStyle = '#d9d6bb'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) { ctx.fillStyle = i % 2 ? 'rgba(57,111,115,0.62)' : 'rgba(226,192,118,0.44)'; ctx.fillRect(0, 22 + i * 9, w, 4); }
    ctx.strokeStyle = '#466f70'; ctx.lineWidth = 12; ctx.strokeRect(10, 10, w - 20, h - 20);
    for (let i = 0; i < 16; i++) ctx.fillRect(i * 26 + 12, 10, 5, 20);
    for (let i = 0; i < 40; i++) ellipseFill(ctx, (i * 73) % w, (i * 41) % h, 8 + i % 10, 2 + i % 4, '#7c8978', 0.12);
  }, { aniso: 4, name: 'floor-mat' });
}

function triGable(parent, a, b, c, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

function makeFloorWetTex(seed = 3) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const x = 40 + rng() * (w - 80), y = 50 + rng() * (h - 100), rx = 38 + rng() * 90, ry = 18 + rng() * 42;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 3, 0, 0, rx);
      g.addColorStop(0, 'rgba(48,122,128,0.6)'); g.addColorStop(0.6, 'rgba(77,148,145,0.3)'); g.addColorStop(1, 'rgba(120,180,165,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
    }
    // warm window light caught in the wet floor
    ctx.fillStyle = 'rgba(255,238,183,0.22)';
    ctx.beginPath(); ctx.moveTo(30, 360); ctx.lineTo(160, 100); ctx.lineTo(258, 110); ctx.lineTo(120, 390); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(300, 420); ctx.lineTo(430, 130); ctx.lineTo(478, 132); ctx.lineTo(352, 435); ctx.closePath(); ctx.fill();
  }, { name: 'wet-floor' });
}

// ================================================================ WAREHOUSE
export function buildWarehouse(scene, ctx) {
  const x0 = -10.9, x1 = -5.6, z0 = -5.9, z1 = -1.35;
  const wallH = 4.05, eave = Y + wallH, ridge = eave + 1.16, midZ = (z0 + z1) / 2;
  const cx = (x0 + x1) / 2;
  const DX0 = -9.36, DX1 = -6.82, doorTop = 4.18, shutterBottom = 2.96;
  const g = grp(scene, 0, 0, 0);
  const rng = mulberry32(1101);

  const wallMap = T.texPlaster('#e4e6d7', 0.85, 47);
  const wallMat = toon(0xffffff, { map: wallMap, grad: 'soft' });
  const gableMat = toon(0xffffff, { map: wallMap, grad: 'soft', side: THREE.DoubleSide });
  const dado = toon(0x8da8a0, { grad: 'standard' });
  const darkWood = toon(0x5d4b3b, { grad: 'standard' });
  const trim = toon(0x2e5b62, { grad: 'standard' });
  const trimHi = toon(0x5d898a, { grad: 'soft' });
  const steel = toon(0x5c7d7d, { grad: 'standard' });

  // ----- wall shell
  // front wall (south, z = z1): broken around the large door opening
  const frontZ = z1 - 0.08; // wall centre, outer face at z1
  boxB(g, DX0 - x0, wallH, 0.16, wallMat, (x0 + DX0) / 2, Y, frontZ);
  boxB(g, x1 - DX1, wallH, 0.16, wallMat, (DX1 + x1) / 2, Y, frontZ);
  boxB(g, DX1 - DX0, eave - doorTop + 0.01, 0.16, wallMat, (DX0 + DX1) / 2, doorTop, frontZ);
  // concrete dado around the wall base (left/right of door)
  boxB(g, DX0 - x0 + 0.012, 0.74, 0.035, dado, (x0 + DX0) / 2, Y, z1 + 0.021);
  boxB(g, x1 - DX1 + 0.012, 0.74, 0.035, dado, (DX1 + x1) / 2, Y, z1 + 0.022);
  boxB(g, DX0 - x0 + 0.012, 0.075, 0.06, trim, (x0 + DX0) / 2, Y + 0.74, z1 + 0.035);
  boxB(g, x1 - DX1 + 0.012, 0.075, 0.06, trim, (DX1 + x1) / 2, Y + 0.74, z1 + 0.035);

  // side walls
  const thick = 0.16;
  boxB(g, thick, wallH, z1 - z0, wallMat, x1 - thick / 2, Y, midZ);
  boxB(g, thick, wallH, z1 - z0, wallMat, x0 + thick / 2, Y, midZ);
  boxB(g, x1 - x0, wallH, thick, wallMat, cx, Y, z0 + thick / 2);
  // side daddos
  boxB(g, 0.035, 0.74, z1 - z0, dado, x1 + 0.018, Y, midZ);
  boxB(g, z1 - z0, 0.035, 0.74, dado, cx, Y, z0 - 0.018);

  // gable triangles on the west and east ends
  triGable(g, [x1 + 0.004, eave, z0], [x1 + 0.004, eave, z1], [x1 + 0.004, ridge, midZ], gableMat);
  triGable(g, [x0 - 0.004, eave, z0], [x0 - 0.004, eave, z1], [x0 - 0.004, ridge, midZ], gableMat);
  // timber gable trim
  for (const sx of [x0 - 0.01, x1 + 0.01]) {
    tube(g, [[sx, eave - 0.02, z0 - 0.04], [sx, ridge + 0.02, midZ], [sx, eave - 0.02, z1 + 0.04]], 0.05, darkWood, { seg: 12, rseg: 5 });
  }

  // ----- roof
  const over = 0.38, halfSpan = (z1 - z0) / 2 + over, rise = ridge - eave;
  const slopeLen = Math.hypot(halfSpan, rise), ang = Math.atan2(rise, halfSpan);
  const roofTex = repeatTex(T.texCorrugated('#63848a', 0.6, 33, true), 3.1, 1.25);
  const roofMat = toon(0xffffff, { map: roofTex, grad: 'soft' });
  box(g, x1 - x0 + 0.72, 0.105, slopeLen, roofMat, cx, eave + rise / 2 + 0.02, midZ + halfSpan / 2, { rx: ang });
  box(g, x1 - x0 + 0.72, 0.105, slopeLen, roofMat, cx, eave + rise / 2 + 0.02, midZ - halfSpan / 2, { rx: -ang });
  // roof ridge and end caps
  const ridgeMat = toon(0x355a62, { grad: 'standard' });
  cyl(g, 0.085, 0.085, x1 - x0 + 0.78, 10, ridgeMat, cx, ridge + 0.055, midZ, { rz: Math.PI / 2 });
  for (const sx of [x0 - 0.38, x1 + 0.38]) sphere(g, 0.1, ridgeMat, sx, ridge + 0.055, midZ, { ws: 8, hs: 5, sy: 0.7 });
  // eave fascia + gutter + downspout
  const eaveFrontZ = z1 + over, eaveBackZ = z0 - over;
  box(g, x1 - x0 + 0.76, 0.13, 0.1, darkWood, cx, eave - 0.02, eaveFrontZ);
  box(g, x1 - x0 + 0.76, 0.11, 0.1, darkWood, cx, eave - 0.02, eaveBackZ);
  tube(g, [[x0 - 0.35, eave - 0.08, eaveFrontZ + 0.08], [cx, eave - 0.13, eaveFrontZ + 0.09], [x1 + 0.35, eave - 0.06, eaveFrontZ + 0.07]], 0.065, steel, { seg: 24, rseg: 7 });
  for (const gx of [x0 - 0.1, -9.15, -7.1, x1 + 0.1]) box(g, 0.045, 0.12, 0.14, toon(0x3a565b, { grad: 'deep' }), gx, eave - 0.02, eaveFrontZ + 0.04, { cast: false });
  // downspout on the right-hand end
  tube(g, [[-5.78, eave - 0.07, eaveFrontZ + 0.07], [-5.67, 4.95, -1.05], [-5.65, 1.62, -1.07], [-5.65, 1.5, -1.08]], 0.055, toon(0x476a6c, { grad: 'standard' }), { seg: 18, rseg: 6 });
  for (const gy of [4.35, 3.2, 2.05]) box(g, 0.14, 0.045, 0.16, trim, -5.64, gy, -1.07, { cast: false });
  ctx.warehouseDrip = { x: -5.65, z: -1.08, y: 1.48 };
  // small roof vent cowl
  {
    const v = grp(g, -7.15, ridge + 0.16, midZ + 0.05);
    cyl(v, 0.14, 0.18, 0.38, 10, steel, 0, 0.1, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.18, 12), ridgeMat); cap.position.y = 0.37; cap.castShadow = true; v.add(cap);
    sphere(v, 0.055, toon(0xc7b17e, { grad: 'soft' }), 0, 0.49, 0, { ws: 7, hs: 5 });
  }

  // ----- high windows on the front wall, either side of the door header
  const glowPane = basic(0xfff0c1);
  function frontHighWindow(wx, wy, ww, wh) {
    box(g, ww + 0.16, wh + 0.16, 0.075, trim, wx, wy, z1 + 0.012, { cast: false });
    plane(g, ww, wh, glowPane, wx, wy, z1 + 0.052);
    for (const k of [-0.25, 0.25]) box(g, 0.03, wh, 0.035, trim, wx + k * ww, wy, z1 + 0.06, { cast: false });
    box(g, ww, 0.03, 0.035, trim, wx, wy, z1 + 0.06, { cast: false });
    box(g, ww + 0.24, 0.055, 0.14, darkWood, wx, wy - wh / 2 - 0.1, z1 + 0.03);
    // glass shine
    plane(g, ww * 0.32, wh * 0.84, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.26, depthWrite: false }), wx - ww * 0.2, wy, z1 + 0.063, { rz: -0.3 });
  }
  frontHighWindow(-10.12, 4.62, 0.62, 0.5);
  frontHighWindow(-6.17, 4.62, 0.48, 0.5);

  // ----- half-raised roller shutter
  const doorwayW = DX1 - DX0;
  // guide rails
  for (const gx of [DX0 - 0.04, DX1 + 0.04]) boxB(g, 0.09, 2.82, 0.11, trim, gx, Y, z1 + 0.015);
  // rolled-up housing
  roundedBox(g, doorwayW + 0.42, 0.36, 0.38, 0.11, trim, (DX0 + DX1) / 2, doorTop + 0.14, z1 + 0.12, { segments: 3 });
  for (const gx of [DX0 - 0.21, DX1 + 0.21]) cyl(g, 0.19, 0.19, 0.36, 12, trimHi, gx, doorTop + 0.14, z1 + 0.12, { rx: Math.PI / 2 });
  box(g, doorwayW + 0.3, 0.055, 0.075, trimHi, (DX0 + DX1) / 2, doorTop + 0.35, z1 + 0.115, { cast: false });
  // slatted shutter plate (half raised: covers the upper part of the opening)
  const shH = doorTop - shutterBottom;
  const shMat = toon(0xffffff, { map: makeShutterTex(), grad: 'soft' });
  const shutter = box(g, doorwayW - 0.05, shH, 0.055, shMat, (DX0 + DX1) / 2, shutterBottom + shH / 2, z1 + 0.07);
  // bottom rubber rail, lift handle and little lock
  box(g, doorwayW - 0.02, 0.095, 0.085, toon(0x2d4c53, { grad: 'standard' }), (DX0 + DX1) / 2, shutterBottom + 0.025, z1 + 0.075);
  box(g, doorwayW - 0.14, 0.035, 0.09, trimHi, (DX0 + DX1) / 2, shutterBottom + 0.085, z1 + 0.085, { cast: false });
  box(g, 0.26, 0.06, 0.06, toon(0xbdb28d, { grad: 'soft' }), (DX0 + DX1) / 2, shutterBottom + 0.012, z1 + 0.13);
  for (const hx of [-0.13, 0.13]) box(g, 0.055, 0.1, 0.055, trim, (DX0 + DX1) / 2 + hx, shutterBottom + 0.035, z1 + 0.102, { cast: false });
  cyl(g, 0.035, 0.035, 0.035, 10, toon(0xc9aa66, { grad: 'soft' }), (DX0 + DX1) / 2 + 0.22, shutterBottom + 0.045, z1 + 0.135, { rx: Math.PI / 2 });
  // door guide labels + a dangling pull rope by the right rail
  plane(g, 0.16, 0.34, toon(0xffffff, { map: T.texPoster(111), grad: 'soft' }), DX1 + 0.24, 2.4, z1 + 0.035);
  const pull = grp(g, DX1 - 0.06, shutterBottom + 0.08, z1 + 0.12);
  tube(pull, [[0, 0, 0], [0.02, -0.32, 0.03], [-0.02, -0.68, 0.04], [0.01, -0.98, 0.02]], 0.019, toon(0xd7b16d, { grad: 'soft' }), { seg: 14, rseg: 5 });
  torus(pull, 0.07, 0.023, toon(0xd1704d, { grad: 'standard' }), 0.01, -1.05, 0.02, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
  ctx.shutterPull = pull;

  // ----- sign over the door
  box(g, 2.62, 0.58, 0.12, darkWood, (DX0 + DX1) / 2, 5.02, z1 + 0.035);
  plane(g, 2.48, 0.5, toon(0xffffff, { map: T.texWarehouseSign(), grad: 'soft' }), (DX0 + DX1) / 2, 5.02, z1 + 0.1);
  for (const sx of [-1.17, 1.17]) sphere(g, 0.03, toon(0x8a8d7b, { grad: 'soft' }), (DX0 + DX1) / 2 + sx, 5.02, z1 + 0.115, { ws: 6, hs: 4, cast: false });

  // exterior gooseneck lamp, right of the door
  {
    const lx = -6.43, ly = 4.06, lz = z1 + 0.05;
    tube(g, [[lx, ly + 0.25, lz], [lx + 0.06, ly + 0.46, lz + 0.22], [lx + 0.22, ly + 0.42, lz + 0.34]], 0.028, trim, { seg: 10, rseg: 5 });
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.18, 14, 1, true), trim);
    shade.position.set(lx + 0.28, ly + 0.3, lz + 0.38); shade.rotation.x = 0.25; shade.castShadow = true; g.add(shade);
    const bulbMat = toon(0xffe4a8, { grad: 'bright', emissive: 0xffbe63, emissiveIntensity: 1.2 });
    sphere(g, 0.06, bulbMat, lx + 0.28, ly + 0.23, lz + 0.39, { ws: 10, hs: 7, cast: false });
    sprite(g, 0xffd58d, 0.75, lx + 0.28, ly + 0.23, lz + 0.42, 0.4, true);
    ctx.warehouseLamp = bulbMat;
  }

  // ----- east elevation: side windows, notice board, conduit, little awning
  function eastWindow(wz, wy, ww, wh, lit = true) {
    const ex = x1 + 0.025;
    box(g, 0.075, wh + 0.16, ww + 0.16, darkWood, ex, wy, wz, { cast: false });
    plane(g, ww, wh, lit ? glowPane : toon(0xc2d5d1, { grad: 'soft' }), ex + 0.045, wy, wz, { ry: Math.PI / 2 });
    box(g, 0.04, wh, 0.03, darkWood, ex + 0.052, wy, wz, { cast: false });
    box(g, 0.04, 0.03, ww, darkWood, ex + 0.052, wy, wz, { cast: false });
    box(g, 0.14, 0.06, ww + 0.24, trim, ex + 0.04, wy - wh / 2 - 0.095, wz);
  }
  eastWindow(-2.18, 3.94, 0.62, 0.58, true);
  eastWindow(-4.82, 3.94, 0.62, 0.58, true);
  // small side awning over a shuttered hatch
  {
    const nz = -3.42;
    box(g, 0.08, 1.45, 1.0, toon(0xd5ddcf, { grad: 'soft' }), x1 + 0.035, 2.38, nz);
    const aw = box(g, 0.64, 0.065, 1.24, toon(0xffffff, { map: repeatTex(T.texCorrugated('#6f8889', 0.85, 42, false), 1.2, 0.8), grad: 'soft' }), x1 + 0.33, 3.22, nz, { rz: -0.26 });
    for (const zz of [nz - 0.48, nz + 0.48]) tube(g, [[x1 + 0.05, 2.96, zz], [x1 + 0.3, 3.16, zz], [x1 + 0.58, 3.06, zz]], 0.022, trim, { seg: 8, rseg: 5 });
    plane(g, 0.64, 0.76, toon(0xffffff, { map: T.texPoster(109), grad: 'soft' }), x1 + 0.065, 2.34, nz + 0.12, { ry: Math.PI / 2 });
    plane(g, 0.4, 0.54, toon(0xffffff, { map: T.texPoster(111), grad: 'soft' }), x1 + 0.075, 2.23, nz - 0.34, { ry: Math.PI / 2, rz: 0.04 });
    box(g, 0.08, 0.08, 0.2, trim, x1 + 0.08, 1.72, nz, { cast: false });
  }
  // conduit and an old meter box on the east side
  tube(g, [[x1 + 0.06, 1.55, -5.32], [x1 + 0.07, 3.6, -5.32], [x1 + 0.07, 4.7, -5.32], [x1 + 0.07, 5.1, -5.32]], 0.028, toon(0x718786, { grad: 'standard' }), { seg: 12, rseg: 5 });
  box(g, 0.16, 0.34, 0.26, toon(0xb1bca9, { grad: 'soft' }), x1 + 0.09, 2.15, -5.35);
  box(g, 0.045, 0.16, 0.16, toon(0x425b5d, { grad: 'standard' }), x1 + 0.18, 2.17, -5.35);
  plane(g, 0.19, 0.19, basic(0xfff0c8), x1 + 0.16, 2.2, -5.35, { ry: Math.PI / 2, rz: 0.5 });

  // ----- interior floor & ceiling
  const floorY = Y + 0.032;
  const floorMat = toon(0xffffff, { map: repeatTex(T.texConcreteTop(24), 1.0, 1.0), color: 0xb8c8bf, grad: 'soft' });
  groundRect(g, x0 + 0.17, x1 - 0.17, z0 + 0.17, z1 - 0.06, floorY, floorMat, { tile: 2.8 });
  // wet glints and little pools on the floor
  const wetFloor = plane(g, 3.8, 3.4, new THREE.MeshBasicMaterial({ map: makeFloorWetTex(5), transparent: true, opacity: 0.64, depthWrite: false, toneMapped: false }), -8.2, floorY + 0.009, -3.68, { rx: -Math.PI / 2 });
  wetFloor.layers.set(LAYER.FX); wetFloor.renderOrder = 2;
  // interior dark ceiling (mostly seen from inside/low cameras)
  const ceilMat = toon(0xffffff, { map: repeatTex(T.texWoodPlanks(69, '#7f8c7d', '#59685e'), 1.8, 1.6), grad: 'deep' });
  plane(g, x1 - x0 - 0.3, z1 - z0 - 0.26, ceilMat, cx, eave - 0.08, midZ, { rx: Math.PI / 2 }).layers.set(LAYER.MAIN);
  for (const bx of [-9.7, -8.08, -6.45]) box(g, 0.1, 0.14, z1 - z0 - 0.3, darkWood, bx, eave - 0.15, midZ);
  // ceiling caustics: shimmering water light refracted indoors
  {
    const ctex = repeatTex(T.texCaustic(127), 1.35, 1.1);
    const cmat = new THREE.MeshBasicMaterial({ map: ctex, color: 0xffedbd, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const cmesh = plane(g, 3.6, 2.9, cmat, -8.25, eave - 0.25, -3.65, { rx: Math.PI / 2 });
    cmesh.layers.set(LAYER.FX); cmesh.renderOrder = 4;
    ctx.causticMats = ctx.causticMats || [];
    ctx.causticMats.push({ mat: cmat, tex: ctex, base: 0.34, phase: 0.2 });
    // a warm patch of reflected light on the wet floor, visible through the door gap
    const ftex = repeatTex(T.texCaustic(127), 1.08, 0.8);
    const fmat = new THREE.MeshBasicMaterial({ map: ftex, color: 0xffe4a4, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const fmesh = plane(g, 2.8, 2.0, fmat, -8.12, floorY + 0.014, -3.82, { rx: -Math.PI / 2 });
    fmesh.layers.set(LAYER.FX); fmesh.renderOrder = 3;
    ctx.causticMats.push({ mat: fmat, tex: ftex, base: 0.18, phase: 1.7 });
  }

  // ----- warm hanging work lamp
  {
    const lx = -8.2, lz = -3.45;
    tube(g, [[lx, eave - 0.12, lz], [lx, 4.95, lz], [lx, 4.82, lz]], 0.016, toon(0x334b4f, { grad: 'deep' }), { seg: 5, rseg: 4, cast: false });
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.28, 18, 1, true), toon(0x355f66, { grad: 'standard', side: THREE.DoubleSide }));
    shade.position.set(lx, 4.74, lz); shade.castShadow = false; g.add(shade);
    torus(g, 0.33, 0.026, toon(0x6f9795, { grad: 'soft' }), lx, 4.61, lz, { rx: Math.PI / 2, rseg: 5, tseg: 22, cast: false });
    const bm = toon(0xffedc3, { grad: 'bright', emissive: 0xffcd7d, emissiveIntensity: 1.3 });
    sphere(g, 0.09, bm, lx, 4.59, lz, { ws: 12, hs: 8, sy: 1.2, cast: false });
    sprite(g, 0xffd993, 1.45, lx, 4.56, lz, 0.36, true);
    const pl = new THREE.PointLight(0xffdba4, 13, 8.5, 2.0);
    pl.position.set(lx + 0.15, 4.3, lz + 0.25); scene.add(pl);
    ctx.warehousePoint = pl;
  }

  // ----- crates stacked inside (left-back), plus a few near the doorway
  makeCrate(g, ctx, -9.12, -5.08, floorY, 0.06, 'white', { cold: true });
  makeCrate(g, ctx, -9.09, -5.06, floorY + 0.365, -0.04, 'white');
  makeCrate(g, ctx, -9.1, -5.05, floorY + 0.73, 0.03, 'white', { cold: true });
  makeCrate(g, ctx, -8.46, -5.07, floorY, -0.05, 'blue');
  makeCrate(g, ctx, -8.47, -5.05, floorY + 0.365, 0.06, 'blue', { cold: true });
  makeCrate(g, ctx, -9.14, -4.56, floorY, 0.12, 'white');
  makeCrate(g, ctx, -9.1, -4.55, floorY + 0.365, 0.03, 'blue');
  makeCrate(g, ctx, -7.92, -4.94, floorY, -0.12, 'white', { cold: true });
  makeCrate(g, ctx, -7.9, -4.93, floorY + 0.365, -0.08, 'white');
  // some just outside the shutter, catching the light
  makeCrate(g, ctx, -7.25, -1.02, Y + 0.01, 0.14, 'blue');
  makeCrate(g, ctx, -7.22, -1.0, Y + 0.375, 0.06, 'white', { cold: true });

  // ----- chest freezer with cold glow and label
  {
    const fz = -5.16, fx = -7.02, fy = floorY;
    roundedBox(g, 0.98, 0.73, 0.61, 0.07, toon(0xedf0e4, { grad: 'soft' }), fx, fy + 0.38, fz);
    roundedBox(g, 1.02, 0.13, 0.65, 0.06, toon(0xdde7dc, { grad: 'bright' }), fx, fy + 0.82, fz);
    box(g, 1.03, 0.07, 0.035, toon(0x3e777c, { grad: 'standard' }), fx, fy + 0.63, fz + 0.32);
    box(g, 0.42, 0.055, 0.07, trim, fx, fy + 0.82, fz + 0.37, { cast: false });
    plane(g, 0.74, 0.28, toon(0xffffff, { map: makeFreezerLabel(), grad: 'soft' }), fx, fy + 0.38, fz + 0.313);
    // cold light leaking from under the lid
    plane(g, 0.88, 0.022, basic(0xb9fff1), fx, fy + 0.75, fz + 0.316);
    // frosty top crumbs
    for (let i = 0; i < 7; i++) sphere(g, 0.03 + rng() * 0.025, basic(0xe5fff8, { transparent: true, opacity: 0.6 }), fx - 0.3 + rng() * 0.6, fy + 0.89, fz - 0.2 + rng() * 0.4, { ws: 6, hs: 4, cast: false, sy: 0.45 });
    // side vent grille
    for (let i = 0; i < 4; i++) box(g, 0.012, 0.03, 0.26, toon(0x94aaa3, { grad: 'standard' }), fx - 0.492, fy + 0.25 + i * 0.055, fz, { cast: false });
    // power cable curling to the wall
    tube(g, [[fx + 0.4, fy + 0.14, fz - 0.24], [fx + 0.55, fy + 0.06, fz - 0.2], [fx + 0.86, fy + 0.055, fz - 0.3], [fx + 0.92, fy + 0.35, fz - 0.36]], 0.016, toon(0x3c4c4c, { grad: 'deep' }), { seg: 10, rseg: 4, cast: false });
  }

  // ----- old platform scale with big round dial
  {
    const sx = -8.36, sz = -4.36, sy = floorY;
    box(g, 0.66, 0.065, 0.52, trim, sx, sy + 0.033, sz);
    box(g, 0.5, 0.035, 0.38, toon(0xc3cdc9, { grad: 'bright' }), sx, sy + 0.083, sz + 0.02);
    box(g, 0.16, 0.78, 0.21, trim, sx + 0.14, sy + 0.47, sz - 0.14);
    box(g, 0.2, 0.24, 0.26, toon(0x365e64, { grad: 'standard' }), sx + 0.14, sy + 0.93, sz - 0.12);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.075, 28), toon(0x365c62, { grad: 'standard' }));
    dial.rotation.x = Math.PI / 2; dial.position.set(sx + 0.14, sy + 1.08, sz - 0.12); dial.castShadow = true; g.add(dial);
    const face = plane(g, 0.35, 0.35, toon(0xffffff, { grad: 'soft', map: makeScaleDial() }), sx + 0.14, sy + 1.08, sz + 0.005);
    torus(g, 0.178, 0.024, toon(0xd6d6bf, { grad: 'soft' }), sx + 0.14, sy + 1.08, sz + 0.02, { rseg: 5, tseg: 26 });
    box(g, 0.25, 0.035, 0.2, toon(0xc8d0c8, { grad: 'soft' }), sx + 0.14, sy + 1.28, sz - 0.12, { cast: false });
    // a white fish crate sitting on the platform, being weighed
    makeCrate(g, ctx, sx - 0.05, sz + 0.02, sy + 0.105, 0.16, 'white', { cold: true });
    // scattered ice chunks next to the scale
    for (let i = 0; i < 7; i++) sphere(g, 0.045 + rng() * 0.05, basic(0xdcfaf3, { transparent: true, opacity: 0.62 }), sx - 0.5 - rng() * 0.5, floorY + 0.045 + rng() * 0.035, sz + 0.26 + rng() * 0.46, { ws: 6, hs: 4, cast: false, sy: 0.7 });
  }

  // ----- blackboard with today's auction prices, on the back wall
  {
    const bx = -8.95, by = 2.86, bz = z0 + 0.17;
    box(g, 1.48, 1.0, 0.07, darkWood, bx, by, bz + 0.035);
    plane(g, 1.34, 0.88, toon(0xffffff, { map: T.texBlackboard(), grad: 'soft' }), bx, by + 0.005, bz + 0.075);
    for (const sgn of [-1, 1]) box(g, 0.08, 1.07, 0.1, toon(0x76533a, { grad: 'standard' }), bx + sgn * 0.77, by, bz + 0.04);
    box(g, 1.62, 0.075, 0.1, toon(0x76533a, { grad: 'standard' }), bx, by + 0.535, bz + 0.04);
    box(g, 1.62, 0.065, 0.13, toon(0x76533a, { grad: 'standard' }), bx, by - 0.525, bz + 0.065);
    // chalk stub & eraser on the little tray
    box(g, 0.12, 0.04, 0.07, toon(0xf1ecd9, { grad: 'soft' }), bx - 0.38, by - 0.47, bz + 0.12, { cast: false });
    box(g, 0.2, 0.055, 0.095, toon(0xa78d6c, { grad: 'soft' }), bx + 0.35, by - 0.46, bz + 0.125, { cast: false });
    box(g, 0.21, 0.025, 0.1, toon(0x40585a, { grad: 'standard' }), bx + 0.35, by - 0.425, bz + 0.125, { cast: false });
    // little hook and hanging clipboard beside it
    tube(g, [[bx + 0.92, by + 0.38, bz + 0.08], [bx + 0.92, by + 0.22, bz + 0.11]], 0.018, trim, { seg: 5, rseg: 4 });
    roundedBox(g, 0.34, 0.46, 0.035, 0.02, toon(0xa98761, { grad: 'soft' }), bx + 0.92, by + 0.02, bz + 0.13, { rx: 0.03, segments: 2 });
    plane(g, 0.28, 0.37, toon(0xffffff, { map: T.texTideTable(), grad: 'soft' }), bx + 0.92, by + 0.03, bz + 0.152, { rx: 0.03 });
    sphere(g, 0.03, toon(0xb9ada0, { grad: 'soft' }), bx + 0.92, by + 0.265, bz + 0.16, { ws: 7, hs: 5, cast: false });
  }

  // ----- yellow rubber boots hanging on hooks on the back wall
  function hangingBoot(wx, wy, wz, flip = 1) {
    const bg = grp(g, wx, wy, wz, 0.12 * flip);
    bg.rotation.z = 0.06 * flip;
    // hook
    tube(bg, [[0, 0.2, -0.03], [0.01, 0.13, 0.05], [0.02, 0.02, 0.05]], 0.015, toon(0x465a5b, { grad: 'deep' }), { seg: 6, rseg: 4, cast: false });
    const yellow = toon(0xe9bd45, { grad: 'soft' });
    const yellowD = toon(0xc89a2e, { grad: 'standard' });
    // leg of the boot
    cyl(bg, 0.072, 0.09, 0.36, 10, yellow, 0, -0.03, 0.08);
    torus(bg, 0.074, 0.02, yellowD, 0, 0.15, 0.08, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
    // foot
    roundedBox(bg, 0.19, 0.115, 0.33, 0.05, yellow, 0.012, -0.235, 0.15, { segments: 2 });
    roundedBox(bg, 0.2, 0.036, 0.35, 0.03, toon(0x423c35, { grad: 'deep' }), 0.012, -0.305, 0.15, { segments: 2 });
    // toe cap scuff
    roundedBox(bg, 0.16, 0.045, 0.11, 0.025, toon(0xd8c17c, { grad: 'soft' }), 0.012, -0.225, 0.29, { segments: 2, cast: false });
    // strap loop & hanging tab
    box(bg, 0.035, 0.2, 0.025, yellowD, 0, 0.11, 0.01, { cast: false });
    return bg;
  }
  hangingBoot(-7.48, 2.96, z0 + 0.205, 1);
  hangingBoot(-7.14, 2.92, z0 + 0.215, -1);
  // a third small pair of red-dotted boots under them, a little workbench hint
  hangingBoot(-6.78, 2.78, z0 + 0.205, 1);

  // ----- high windows on the back wall (for viewers who orbit inside)
  for (const [wx, ww] of [[-9.8, 0.52], [-6.55, 0.46]]) {
    box(g, ww + 0.13, 0.62, 0.06, trim, wx, 4.32, z0 + 0.19, { cast: false });
    plane(g, ww, 0.48, glowPane, wx, 4.32, z0 + 0.225);
    box(g, 0.03, 0.48, 0.03, trim, wx, 4.32, z0 + 0.235, { cast: false });
    box(g, ww, 0.03, 0.03, trim, wx, 4.32, z0 + 0.235, { cast: false });
  }

  // ----- sun shafts falling from the high front windows into the shop floor
  addBeam(g, [-10.12, 4.62, z1 - 0.18], [-8.92, 1.62, -4.36], 0.58, 1.72, 0xffd794, 0.2, ctx, 'room');
  addBeam(g, [-6.17, 4.62, z1 - 0.18], [-7.1, 1.62, -4.65], 0.42, 1.28, 0xffd794, 0.16, ctx, 'room');
  // two shafts spilling in through the half-open shutter, visible from the street
  addBeam(g, [-9.75, 4.4, z1 - 0.2], [-7.95, 1.56, -4.15], 0.55, 1.6, 0xffd48c, 0.3, ctx, 'room');
  addBeam(g, [-6.55, 4.35, z1 - 0.2], [-8.15, 1.56, -4.3], 0.45, 1.35, 0xffd48c, 0.24, ctx, 'room');
  // A soft, screen-facing golden shaft of light just inside the doorway: reads as
  // sun spilling through the gap in the shutter and glows across the crates/dust.
  {
    const shaftTex = canvasTex(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.save(); c.translate(w / 2, h / 2); c.rotate(-0.42); c.translate(-w / 2, -h / 2);
      const gx = c.createLinearGradient(0, 0, w, 0);
      gx.addColorStop(0, 'rgba(255,230,170,0)'); gx.addColorStop(0.16, 'rgba(255,228,166,0.78)');
      gx.addColorStop(0.27, 'rgba(255,228,166,0.12)'); gx.addColorStop(0.40, 'rgba(255,230,172,0.62)');
      gx.addColorStop(0.52, 'rgba(255,230,172,0.06)'); gx.addColorStop(0.66, 'rgba(255,232,178,0.55)');
      gx.addColorStop(0.80, 'rgba(255,232,178,0.05)'); gx.addColorStop(0.92, 'rgba(255,232,178,0.34)');
      gx.addColorStop(1, 'rgba(255,232,178,0)');
      c.fillStyle = gx; c.fillRect(-w, -h, w * 3, h * 3);
      c.restore();
      const gy = c.createLinearGradient(0, 0, 0, h);
      gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.1, 'rgba(0,0,0,0.9)');
      gy.addColorStop(0.7, 'rgba(0,0,0,0.85)'); gy.addColorStop(0.94, 'rgba(0,0,0,0.25)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = gy; c.fillRect(0, 0, w, h);
    }, { srgb: false, name: 'warehouse-door-shafts' });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 1.95), new THREE.MeshBasicMaterial({
      map: shaftTex, color: 0xffe2a6, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false, fog: false,
    }));
    shaft.position.set(-8.09, Y + 0.92, -2.2); shaft.layers.set(LAYER.FX); shaft.renderOrder = 6; g.add(shaft);
    ctx.extraUpdaters = ctx.extraUpdaters || [];
    ctx.extraUpdaters.push((t) => { shaft.material.opacity = 0.58 + 0.1 * Math.sin(t * 0.65 + 1.2); });
  }
  // dusty golden motes drifting through the shafts
  {
    const motes = [];
    for (let i = 0; i < 42; i++) {
      const sx = -9.7 + rng() * 3.2, sy = 2.0 + rng() * 2.5, sz = -4.4 + rng() * 2.4;
      const m = sprite(g, i % 3 === 0 ? 0xfff2c2 : 0xffe4a1, 0.06 + rng() * 0.095, sx, sy, sz, 0.35 + rng() * 0.3, true);
      m.material.depthTest = true;
      motes.push({ s: m, x: sx, y: sy, z: sz, phase: rng() * TAU, speed: 0.14 + rng() * 0.22 });
    }
    ctx.extraUpdaters = ctx.extraUpdaters || [];
    ctx.extraUpdaters.push((t) => {
      for (const m of motes) {
        m.s.position.x = m.x + Math.sin(t * 0.22 + m.phase) * 0.25;
        m.s.position.y = m.y + Math.sin(t * 0.33 + m.phase * 1.7) * 0.17;
        m.s.position.z = m.z + Math.cos(t * 0.18 + m.phase) * 0.2;
        m.s.material.opacity = (0.34 + 0.26 * Math.sin(t * 0.7 + m.phase) ** 2);
      }
    });
  }

  // ----- dark ice chunks and icy slivers on the wet floor
  const iceMat = new THREE.MeshPhongMaterial({ color: 0xe7fbf5, specular: 0xffffff, shininess: 160, transparent: true, opacity: 0.68, depthWrite: false });
  for (let i = 0; i < 26; i++) {
    const ix = -8.95 + rng() * 2.05, iz = -4.05 + rng() * 1.5;
    if (Math.hypot(ix + 8.36, iz + 4.36) < 0.34) continue;
    const s = 0.035 + rng() * 0.065;
    const m = new THREE.Mesh(new THREE.BoxGeometry(s * 1.3, s * 0.8, s), iceMat);
    m.position.set(ix, floorY + s * 0.4 + 0.004, iz); m.rotation.set(rng() * 0.5, rng() * TAU, rng() * 0.4);
    m.layers.set(LAYER.FX); m.castShadow = false; m.receiveShadow = false; scene.add(m);
  }
  // puddles outside the door catching the interior light
  for (let i = 0; i < 4; i++) {
    const px = -8.8 + i * 0.62 + rng() * 0.15, pz = -0.9 + (i % 2) * 0.25;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.34 + rng() * 0.2, 20), new THREE.MeshBasicMaterial({ color: 0x5c9998, transparent: true, opacity: 0.24, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.scale.y = 0.6; m.rotation.z = rng(); m.position.set(px, Y + 0.012, pz); m.layers.set(LAYER.FX); scene.add(m);
  }
  // little hanging wind-chime at the warehouse corner
  {
    const ch = grp(g, -5.58, eave - 0.35, -1.14);
    tube(ch, [[0, 0, 0], [0, -0.22, 0.02]], 0.01, toon(0x3b5152, { grad: 'deep' }), { seg: 5, rseg: 4 });
    sphere(ch, 0.075, toon(0xe9e0bd, { grad: 'bright' }), 0, -0.28, 0.02, { ws: 10, hs: 7, sy: 0.9 });
    tube(ch, [[0, -0.36, 0.02], [0.01, -0.6, 0.04]], 0.008, toon(0x3b5152, { grad: 'deep' }), { seg: 5, rseg: 4 });
    box(ch, 0.11, 0.17, 0.008, toon(0xe6dcc0, { grad: 'soft' }), 0, -0.66, 0.04, { ry: 0.4 });
    ctx.chime = ch;
  }
}

// ================================================================ WAITING ROOM
export function buildWaitingRoom(scene, ctx) {
  const x0 = -10.72, x1 = -6.1, z0 = 7.05, z1 = 11.45;
  const wallH = 3.15, eave = Y + wallH, ridge = eave + 0.7;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const floorY = Y + 0.035;
  const g = grp(scene, 0, 0, 0);
  const rng = mulberry32(2107);
  const wallMap = T.texPlaster('#e9e8d8', 0.55, 56);
  const wallMat = toon(0xffffff, { map: wallMap, grad: 'soft' });
  const gableMat = toon(0xffffff, { map: wallMap, grad: 'soft', side: THREE.DoubleSide });
  const baseMat = toon(0x8fa9a2, { grad: 'standard' });
  const trim = toon(0x2e5f65, { grad: 'standard' });
  const trimHi = toon(0x5f8d8e, { grad: 'soft' });
  const darkWood = toon(0x5e4b3c, { grad: 'standard' });
  const benchWood = toon(0xffffff, { map: repeatTex(T.texWoodPlanks(67, '#c9a777', '#977753'), 1.6, 1.0), grad: 'soft' });
  const benchDark = toon(0x836141, { grad: 'standard' });

  // ----- solid walls: west, north; gable ends
  boxB(g, 0.16, wallH, z1 - z0, wallMat, x0 + 0.08, Y, cz);
  boxB(g, x1 - x0, wallH, 0.16, wallMat, cx, Y, z0 + 0.08);
  // wainscot on the west wall (visible inside) and north wall
  box(g, 0.04, 1.03, z1 - z0 - 0.18, toon(0xffffff, { map: repeatTex(T.texWoodPlanks(67, '#b8aa8c', '#8f836a'), 2.3, 0.8), grad: 'soft' }), x0 + 0.185, Y + 0.56, cz);
  box(g, x1 - x0 - 0.22, 1.03, 0.04, toon(0xffffff, { map: repeatTex(T.texWoodPlanks(67, '#b8aa8c', '#8f836a'), 2.0, 0.8), grad: 'soft' }), cx, Y + 0.56, z0 + 0.185);
  // chair rail & skirting
  box(g, 0.055, 0.075, z1 - z0 - 0.16, darkWood, x0 + 0.195, Y + 1.09, cz);
  box(g, x1 - x0 - 0.22, 0.075, 0.055, darkWood, cx, Y + 1.09, z0 + 0.195);
  // gable triangles at north & south
  triGable(g, [x0, eave, z1 + 0.004], [x1, eave, z1 + 0.004], [cx, ridge, z1 + 0.004], gableMat);
  triGable(g, [x0, eave, z0 - 0.004], [x1, eave, z0 - 0.004], [cx, ridge, z0 - 0.004], gableMat);
  // little round gable window facing the quay
  {
    const wc = grp(g, cx, eave + 0.32, z1 + 0.045);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 28), glowMat(0xffe7ae, 1.0, { blending: THREE.NormalBlending, transparent: false }));
    disc.layers.set(LAYER.MAIN); wc.add(disc);
    torus(wc, 0.235, 0.035, trim, 0, 0, 0.02, { rseg: 6, tseg: 28 });
    for (let i = 0; i < 4; i++) box(wc, 0.028, 0.44, 0.035, trim, 0, 0, 0.03, { rz: i * Math.PI / 4, cast: false });
  }

  // ----- low pitched roof, ridge along Z at x = cx
  const over = 0.35, halfSpan = (x1 - x0) / 2 + over, rise = ridge - eave;
  const slopeLen = Math.hypot(halfSpan, rise), ang = Math.atan2(rise, halfSpan);
  const roofTex = repeatTex(T.texCorrugated('#64858a', 0.44, 39, true), 2.6, 1.0);
  const roofMat = toon(0xffffff, { map: roofTex, grad: 'soft' });
  box(g, slopeLen, 0.105, z1 - z0 + 0.74, roofMat, cx + halfSpan / 2, eave + rise / 2 + 0.02, cz, { rz: -ang });
  box(g, slopeLen, 0.105, z1 - z0 + 0.74, roofMat, cx - halfSpan / 2, eave + rise / 2 + 0.02, cz, { rz: ang });
  cyl(g, 0.08, 0.08, z1 - z0 + 0.8, 10, toon(0x355b61, { grad: 'standard' }), cx, ridge + 0.055, cz, { rx: Math.PI / 2 });
  for (const zz of [z0 - 0.38, z1 + 0.38]) sphere(g, 0.09, toon(0x355b61, { grad: 'standard' }), cx, ridge + 0.055, zz, { ws: 8, hs: 5, sy: 0.7 });
  // fascia beams around the roof, visible above the glass
  box(g, 0.1, 0.14, z1 - z0 + 0.78, darkWood, cx + halfSpan + 0.01, eave - 0.02, cz);
  box(g, 0.1, 0.14, z1 - z0 + 0.78, darkWood, cx - halfSpan - 0.01, eave - 0.02, cz);
  box(g, x1 - x0 + 0.78, 0.13, 0.1, darkWood, cx, eave - 0.02, z1 + 0.38);
  box(g, x1 - x0 + 0.78, 0.13, 0.1, darkWood, cx, eave - 0.02, z0 - 0.38);
  // small gutter & downspout on the east/front corner
  tube(g, [[-5.82, eave - 0.08, z0 - 0.35], [-5.79, eave - 0.09, cz], [-5.79, eave - 0.06, z1 + 0.37]], 0.055, toon(0x476b6e, { grad: 'standard' }), { seg: 20, rseg: 6 });
  tube(g, [[-5.79, eave - 0.08, z1 + 0.38], [-5.82, 4.42, z1 + 0.46], [-5.82, 1.62, z1 + 0.46], [-5.82, 1.5, z1 + 0.47]], 0.05, toon(0x476b6e, { grad: 'standard' }), { seg: 16, rseg: 6 });
  ctx.waitingDrip = { x: -5.82, z: z1 + 0.47, y: 1.48 };

  // ----- floor, ceiling, runner mat
  const woodFloor = toon(0xffffff, { map: repeatTex(T.texWoodPlanks(63, '#cbb18a', '#9d8667'), 1.0, 1.0), grad: 'bright' });
  groundRect(g, x0 + 0.17, x1 - 0.12, z0 + 0.17, z1 - 0.08, floorY, woodFloor, { tile: 3.4 });
  plane(g, x1 - x0 - 0.34, z1 - z0 - 0.32, toon(0xffffff, { map: repeatTex(T.texWoodPlanks(79, '#e4d9b8', '#c2b490'), 1.5, 1.4), grad: 'bright' }), cx, eave - 0.09, cz, { rx: Math.PI / 2 });
  for (const bx of [x0 + 0.3, cx, x1 - 0.3]) box(g, 0.09, 0.12, z1 - z0 - 0.2, darkWood, bx, eave - 0.16, cz);
  const matMesh = plane(g, 1.75, 0.7, toon(0xffffff, { map: makeMatTex(), grad: 'soft' }), -8.25, floorY + 0.008, 9.52, { rx: -Math.PI / 2, ry: 0.035 });
  matMesh.receiveShadow = true;

  // ----- EAST glass wall (x = x1), facing the harbor
  const glassT = glassMat(0xd9f4f0, 0.105);
  const glassMat2 = glassMat(0xdff6f2, 0.075);
  const zPosts = [7.13, 8.17, 9.21, 10.25, 11.36];
  const glassBottom = Y + 0.08, glassTop = eave - 0.06;
  const gH = glassTop - glassBottom, gCY = (glassTop + glassBottom) / 2;
  for (let i = 0; i < zPosts.length - 1; i++) {
    const za = zPosts[i] + 0.035, zb = zPosts[i + 1] - 0.035;
    const pane = plane(g, zb - za, gH, glassT, x1 - 0.01, gCY, (za + zb) / 2, { ry: Math.PI / 2 });
    pane.layers.set(LAYER.GLASS); pane.renderOrder = 6; pane.castShadow = false;
    // diagonal glass shine
    const sh = plane(g, 0.23 + i * 0.04, gH * 0.72, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.075, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }), x1 - 0.002, gCY + 0.22, (za + zb) / 2 - 0.12 + i * 0.07, { ry: Math.PI / 2, rz: -0.13 });
    sh.layers.set(LAYER.GLASS); sh.renderOrder = 7;
  }
  for (const zz of zPosts) boxB(g, 0.105, wallH, 0.085, trim, x1 + 0.005, Y, zz);
  // top header, bottom rail, frame caps
  boxB(g, 0.13, 0.17, z1 - z0, trim, x1 + 0.005, glassTop - 0.05, cz);
  boxB(g, 0.13, 0.16, z1 - z0, trim, x1 + 0.005, Y, cz);
  boxB(g, 0.11, wallH, 0.12, trim, x1 + 0.005, Y, z0 + 0.09);
  boxB(g, 0.11, wallH, 0.12, trim, x1 + 0.005, Y, z1 - 0.065);
  // door handles on the middle sliding pane (z ~ 9.5)
  for (const zz of [9.26, 9.37]) {
    box(g, 0.045, 0.43, 0.045, toon(0xc6cec2, { grad: 'soft' }), x1 + 0.04, Y + 1.42, zz);
    for (const yy of [Y + 1.22, Y + 1.62]) box(g, 0.1, 0.045, 0.04, toon(0x9caaa5, { grad: 'soft' }), x1 + 0.02, yy, zz, { cast: false });
  }
  plane(g, 0.16, 0.1, basic(0x3b7e83), x1 + 0.058, Y + 1.72, 9.32, { ry: Math.PI / 2 });

  // ----- SOUTH glass wall (z = z1), facing the camera
  const xPosts = [-10.62, -9.52, -8.42, -7.32, -6.21];
  for (let i = 0; i < xPosts.length - 1; i++) {
    const xa = xPosts[i] + 0.035, xb = xPosts[i + 1] - 0.035;
    const pane = plane(g, xb - xa, gH, glassMat2, (xa + xb) / 2, gCY, z1 - 0.01);
    pane.layers.set(LAYER.GLASS); pane.renderOrder = 6; pane.castShadow = false;
    const sh = plane(g, 0.2 + (i % 2) * 0.08, gH * 0.7, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.065, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }), (xa + xb) / 2 + 0.12, gCY + 0.2, z1 - 0.002, { rz: 0.14 });
    sh.layers.set(LAYER.GLASS); sh.renderOrder = 7;
  }
  for (const xx of xPosts) boxB(g, 0.085, wallH, 0.105, trim, xx, Y, z1 + 0.005);
  boxB(g, x1 - x0, 0.17, 0.13, trim, cx, glassTop - 0.05, z1 + 0.005);
  boxB(g, x1 - x0, 0.16, 0.13, trim, cx, Y, z1 + 0.005);
  boxB(g, 0.12, wallH, 0.11, trim, x0 + 0.035, Y, z1 + 0.005);
  boxB(g, 0.12, wallH, 0.11, trim, x1 - 0.04, Y, z1 + 0.005);
  // sliding entrance handle on the south glass, right-hand pane
  box(g, 0.045, 0.43, 0.045, toon(0xc6cec2, { grad: 'soft' }), -7.45, Y + 1.42, z1 + 0.045);
  for (const yy of [Y + 1.22, Y + 1.62]) box(g, 0.04, 0.045, 0.1, toon(0x9caaa5, { grad: 'soft' }), -7.45, yy, z1 + 0.025, { cast: false });
  plane(g, 0.3, 0.5, toon(0xffffff, { map: T.texPoster(109), grad: 'soft' }), -7.42, Y + 2.35, z1 + 0.052);
  // corner post where the two glass walls meet
  boxB(g, 0.17, wallH, 0.17, trim, x1 - 0.02, Y, z1 - 0.02);

  // ----- signs on the eaves
  {
    const eastSign = grp(g, x1 + 0.36, eave + 0.1, 9.3);
    eastSign.rotation.y = 0.0;
    box(eastSign, 0.055, 0.5, 1.86, trim, 0, 0, 0);
    plane(eastSign, 1.78, 0.42, toon(0xffffff, { map: T.texWaitingSign(), grad: 'soft' }), 0.033, 0.01, 0, { ry: Math.PI / 2 });
    for (const zz of [-0.7, 0.7]) tube(eastSign, [[-0.05, 0.26, zz], [-0.22, 0.52, zz]], 0.018, trim, { seg: 5, rseg: 4 });
    const southSign = grp(g, cx, eave + 0.15, z1 + 0.38);
    box(southSign, 1.88, 0.5, 0.055, trim, 0, 0, 0);
    plane(southSign, 1.8, 0.42, toon(0xffffff, { map: T.texWaitingSign(), grad: 'soft' }), 0, 0.01, 0.033);
    for (const xx of [-0.7, 0.7]) tube(southSign, [[xx, 0.26, -0.02], [xx, 0.54, -0.2]], 0.018, trim, { seg: 5, rseg: 4 });
  }

  // ----- hanging pendant lamp
  {
    const lx = -8.25, lz = 9.42;
    tube(g, [[lx, eave - 0.12, lz], [lx, 4.36, lz], [lx, 4.24, lz]], 0.013, toon(0x2e474b, { grad: 'deep' }), { seg: 5, rseg: 4, cast: false });
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.26, 20, 1, true), toon(0x2e5e65, { grad: 'standard', side: THREE.DoubleSide }));
    shade.position.set(lx, 4.13, lz); shade.castShadow = false; g.add(shade);
    torus(g, 0.375, 0.028, toon(0x6f9a98, { grad: 'soft' }), lx, 4.0, lz, { rx: Math.PI / 2, rseg: 5, tseg: 24, cast: false });
    const bm = toon(0xffeec0, { grad: 'bright', emissive: 0xffc972, emissiveIntensity: 1.35 });
    sphere(g, 0.095, bm, lx, 3.98, lz, { ws: 12, hs: 8, sy: 1.25, cast: false });
    const halo = sprite(g, 0xffd788, 1.7, lx, 3.94, lz, 0.36, true);
    const pl = new THREE.PointLight(0xffdda4, 10, 7.2, 2.0);
    pl.position.set(lx + 0.2, 3.7, lz); scene.add(pl);
    ctx.waitingLamp = { bulbMat: bm, halo, point: pl };
  }

  // ----- WEST wall: timetable, crooked clock, fare sign, shelf, hooks
  {
    // timetable
    const tg = grp(g, x0 + 0.19, 2.96, 9.2);
    tg.rotation.y = Math.PI / 2;
    box(tg, 1.08, 1.36, 0.055, toon(0x70573f, { grad: 'standard' }), 0, 0, -0.018);
    const paper = plane(tg, 0.97, 1.25, toon(0xffffff, { map: T.texTimetable(), grad: 'soft' }), 0, 0, 0.022);
    for (const [px, py] of [[-0.43, 0.58], [0.43, 0.58], [-0.43, -0.58], [0.43, -0.58]]) sphere(tg, 0.028, toon(0xa9a68a, { grad: 'soft' }), px, py, 0.05, { ws: 6, hs: 4, cast: false });
    // crooked wall clock
    const cg = grp(g, x0 + 0.19, 4.02, 8.08);
    cg.rotation.y = Math.PI / 2;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.055, 28), trim);
    outer.rotation.x = Math.PI / 2; outer.position.z = -0.02; outer.castShadow = false; cg.add(outer);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.258, 32), toon(0xffffff, { map: T.texClock(), grad: 'soft' }));
    clockFace.position.set(0, 0, 0.012); clockFace.rotation.z = 0.13; cg.add(clockFace);
    const hook = sphere(cg, 0.026, toon(0xc6b27b, { grad: 'soft' }), 0.03, 0.33, 0.02, { ws: 7, hs: 5, cast: false });
    // fare sign
    const fg = grp(g, x0 + 0.19, 3.22, 10.55);
    fg.rotation.y = Math.PI / 2;
    box(fg, 0.74, 0.49, 0.045, toon(0x725a43, { grad: 'standard' }), 0, 0, -0.014);
    plane(fg, 0.67, 0.42, toon(0xffffff, { map: makeFareTex(), grad: 'soft' }), 0, 0, 0.018);
    // shelf with a few books, a tin and a small jar
    const sg = grp(g, x0 + 0.23, 3.48, 10.55);
    sg.rotation.y = Math.PI / 2;
    box(sg, 0.92, 0.055, 0.26, darkWood, 0, 0, 0);
    for (const bx of [-0.38, 0.38]) box(sg, 0.045, 0.2, 0.2, darkWood, bx, -0.12, 0);
    const bookCols = [0x4c8587, 0xddb45e, 0xca6c53, 0x6f8c68, 0xe6dfc3, 0x4f6b86];
    for (let i = 0; i < 6; i++) {
      const bw = 0.07 + (i % 3) * 0.025;
      box(sg, bw, 0.25 + (i % 2) * 0.045, 0.17, toon(bookCols[i], { grad: 'standard' }), -0.36 + i * 0.105, 0.15 + (i % 2) * 0.02, 0.0, { rz: i === 4 ? 0.18 : 0, cast: false });
    }
    cyl(sg, 0.065, 0.07, 0.16, 12, toon(0xaac2ba, { grad: 'soft' }), 0.37, 0.115, 0.01);
    torus(sg, 0.05, 0.012, toon(0x47666a, { grad: 'standard' }), 0.37, 0.12, 0.085, { rseg: 5, tseg: 12 });
    // row of pegs near the north end with a straw hat and a tote bag
    const peg = grp(g, x0 + 0.2, 2.25, 7.45);
    for (const dz of [0, 0.28, 0.56]) { sphere(peg, 0.035, toon(0x8d7959, { grad: 'soft' }), 0, 0.0, dz, { ws: 6, hs: 5 }); box(peg, 0.12, 0.035, 0.035, darkWood, 0.05, 0, dz); }
    // straw hat
    const hat = grp(peg, 0.09, -0.03, 0.08);
    cyl(hat, 0.25, 0.27, 0.045, 20, toon(0xd6ba7d, { grad: 'soft' }), 0, -0.16, 0, { rx: 0.12 });
    sphere(hat, 0.14, toon(0xdfc58d, { grad: 'soft' }), 0, -0.11, 0, { ws: 14, hs: 7, sy: 0.55 });
    torus(hat, 0.145, 0.023, toon(0x518988, { grad: 'standard' }), 0, -0.12, 0, { rx: Math.PI / 2, rseg: 5, tseg: 20 });
    // canvas tote
    roundedBox(peg, 0.23, 0.34, 0.11, 0.045, toon(0xd8d2b8, { grad: 'soft' }), 0.09, -0.32, 0.42, { rz: 0.04, segments: 2 });
    tube(peg, [[0.02, -0.15, 0.42], [0.08, 0.01, 0.44], [0.18, -0.14, 0.43]], 0.022, darkWood, { seg: 8, rseg: 5 });
    box(peg, 0.1, 0.09, 0.012, toon(0x478085, { grad: 'soft' }), 0.085, -0.3, 0.482, { cast: false });
  }

  // ----- wooden bench along the west wall
  {
    const bx = -10.15, bz = 9.62, len = 1.9;
    // legs / frame in dark iron-teal
    for (const zz of [8.72, 9.6, 10.5]) {
      box(g, 0.055, 0.56, 0.055, trim, bx - 0.16, Y + 0.31, zz);
      box(g, 0.055, 0.56, 0.055, trim, bx + 0.23, Y + 0.31, zz);
      box(g, 0.52, 0.055, 0.06, trim, bx + 0.03, Y + 0.11, zz);
    }
    // seat slats
    for (let i = 0; i < 5; i++) {
      box(g, 0.08, 0.045, len, benchWood, bx - 0.18 + i * 0.095, Y + 0.52 + i * 0.012, bz, { cast: true });
    }
    // curved front rail
    tube(g, [[bx + 0.27, Y + 0.5, 8.67], [bx + 0.3, Y + 0.53, 9.1], [bx + 0.3, Y + 0.53, 9.6], [bx + 0.3, Y + 0.53, 10.1], [bx + 0.27, Y + 0.5, 10.58]], 0.032, benchDark, { seg: 18, rseg: 5 });
    // uprights & back slats, slightly reclined
    for (const zz of [8.7, 9.62, 10.52]) {
      tube(g, [[bx - 0.14, Y + 0.48, zz], [bx - 0.26, Y + 0.85, zz], [bx - 0.33, Y + 1.26, zz], [bx - 0.35, Y + 1.47, zz]], 0.036, benchDark, { seg: 12, rseg: 5 });
    }
    for (let i = 0; i < 4; i++) {
      const yy = Y + 0.86 + i * 0.155, xx = bx - 0.35 - i * 0.026;
      box(g, 0.055, 0.095, len, benchWood, xx, yy, bz, { rz: -0.11, cast: true });
    }
    // armrests
    for (const zz of [8.68, 10.58]) {
      tube(g, [[bx - 0.26, Y + 1.02, zz], [bx - 0.05, Y + 1.14, zz], [bx + 0.28, Y + 1.14, zz], [bx + 0.3, Y + 0.95, zz]], 0.038, benchDark, { seg: 12, rseg: 5 });
    }
    // a folded newspaper and a little enamel mug someone left on the bench
    const np = grp(g, bx + 0.03, Y + 0.575, 9.12, 0.08);
    roundedBox(np, 0.27, 0.035, 0.36, 0.012, toon(0xe6dfc6, { grad: 'soft' }), 0, 0.03, 0);
    box(np, 0.23, 0.036, 0.06, toon(0x3e6d72, { grad: 'standard' }), 0, 0.04, -0.075, { cast: false });
    box(np, 0.17, 0.037, 0.03, toon(0xb55341, { grad: 'soft' }), 0, 0.042, -0.125, { cast: false });
    const mg = grp(g, bx + 0.04, Y + 0.585, 10.12);
    cyl(mg, 0.075, 0.065, 0.11, 12, toon(0xf3eedb, { grad: 'soft' }), 0, 0.055, 0, { open: true });
    torus(mg, 0.075, 0.012, toon(0x3f7b84, { grad: 'standard' }), 0, 0.111, 0, { rx: Math.PI / 2, rseg: 5, tseg: 18 });
    torus(mg, 0.055, 0.014, toon(0xf3eedb, { grad: 'soft' }), 0.087, 0.055, 0, { rseg: 5, tseg: 14, arc: Math.PI * 1.2, rz: -0.6 });
    cyl(mg, 0.062, 0.062, 0.008, 12, basic(0x7c6a4a), 0, 0.085, 0, { cast: false });
  }

  // ----- old radio on its own side table in the north-west corner
  {
    const tx = -10.1, tz = 7.72;
    const table = grp(g, tx, floorY, tz, 0.08);
    box(table, 0.64, 0.055, 0.54, benchWood, 0, 0.61, 0);
    for (const [lx, lz] of [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]]) box(table, 0.055, 0.56, 0.055, benchDark, lx, 0.3, lz);
    box(table, 0.55, 0.04, 0.045, benchDark, 0, 0.14, -0.2);
    // radio body, facing into the room
    const rg = grp(table, 0.0, 0.64, 0.02, -0.52);
    roundedBox(rg, 0.46, 0.3, 0.25, 0.035, toon(0x765e43, { grad: 'soft' }), 0, 0.16, 0, { segments: 3 });
    roundedBox(rg, 0.41, 0.24, 0.025, 0.018, toon(0x3c332a, { grad: 'deep' }), 0, 0.16, 0.125, { segments: 2 });
    plane(rg, 0.37, 0.235, basic(0xffffff, { map: T.texRadio(), toneMapped: false }), 0, 0.16, 0.142);
    // whip antenna
    tube(rg, [[0.15, 0.29, -0.04], [0.19, 0.51, -0.09], [0.22, 0.67, -0.12]], 0.008, toon(0x3d4948, { grad: 'deep' }), { seg: 8, rseg: 4 });
    cyl(rg, 0.025, 0.03, 0.06, 8, toon(0x3b4c4c, { grad: 'standard' }), 0.15, 0.31, -0.04);
    // tiny cloth runner under the radio
    box(table, 0.55, 0.008, 0.28, toon(0xd7c9a6, { grad: 'soft' }), 0, 0.646, 0.04, { cast: false });
    // a small calendar and pencil cup beside it
    box(table, 0.13, 0.19, 0.045, toon(0xede5ca, { grad: 'soft' }), -0.22, 0.74, -0.12);
    box(table, 0.13, 0.05, 0.048, toon(0x3e7075, { grad: 'standard' }), -0.22, 0.72, -0.12, { cast: false });
    cyl(table, 0.045, 0.04, 0.12, 10, toon(0x5f8786, { grad: 'soft' }), 0.22, 0.7, -0.16);
    for (const [dx, dz, col] of [[-0.015, 0, 0xd5ad5c], [0.008, 0.012, 0xca634c], [0.016, -0.012, 0x4c8185]]) tube(table, [[0.22 + dx, 0.76, -0.16 + dz], [0.22 + dx * 2, 0.91, -0.16 + dz * 1.6]], 0.009, toon(col, { grad: 'standard' }), { seg: 5, rseg: 4, cast: false });
  }

  // ----- low cabinet with hot-water flask, cups and the potted pothos in the south-west corner
  {
    const kx = -9.86, kz = 11.02;
    box(g, 0.62, 0.57, 0.38, benchWood, kx, floorY + 0.285, kz);
    box(g, 0.66, 0.05, 0.42, darkWood, kx, floorY + 0.58, kz);
    for (const sx of [-0.19, 0.19]) {
      box(g, 0.24, 0.39, 0.02, toon(0xc4b593, { grad: 'soft' }), kx + sx, floorY + 0.31, kz + 0.197, { cast: false });
      sphere(g, 0.024, toon(0xc0a66c, { grad: 'soft' }), kx + sx * 0.45, floorY + 0.33, kz + 0.214, { ws: 6, hs: 4, cast: false });
    }
    // thermos / hot-water kettle
    const kg = grp(g, kx - 0.12, floorY + 0.61, kz);
    cyl(kg, 0.105, 0.12, 0.36, 16, toon(0xeee8d4, { grad: 'soft' }), 0, 0.19, 0);
    cyl(kg, 0.106, 0.106, 0.07, 16, toon(0x3e7e82, { grad: 'standard' }), 0, 0.16, 0);
    cyl(kg, 0.085, 0.105, 0.055, 16, toon(0x445e61, { grad: 'standard' }), 0, 0.395, 0);
    sphere(kg, 0.054, toon(0x445e61, { grad: 'standard' }), 0, 0.44, 0, { ws: 10, hs: 6, sy: 0.6 });
    tube(kg, [[0.07, 0.25, 0.05], [0.16, 0.27, 0.1], [0.2, 0.33, 0.1], [0.19, 0.38, 0.08]], 0.025, toon(0xd0c6a9, { grad: 'soft' }), { seg: 10, rseg: 5 });
    torus(kg, 0.11, 0.028, toon(0x4c6261, { grad: 'standard' }), 0.11, 0.2, -0.03, { ry: Math.PI / 2, rseg: 5, tseg: 16, arc: Math.PI * 1.1, rz: 0.4 });
    // two enamel mugs
    for (let i = 0; i < 2; i++) {
      const mg = grp(g, kx + 0.13 + i * 0.13, floorY + 0.615 + (i === 1 ? 0.035 : 0), kz + 0.04 - i * 0.08);
      cyl(mg, 0.06, 0.052, 0.1, 12, toon(i ? 0xe8dfc9 : 0xdfe9df, { grad: 'soft' }), 0, 0.05, 0);
      torus(mg, 0.06, 0.01, toon(i ? 0x3d7f85 : 0xc35f49, { grad: 'standard' }), 0, 0.102, 0, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
      torus(mg, 0.04, 0.012, toon(i ? 0xe8dfc9 : 0xdfe9df, { grad: 'soft' }), 0.068, 0.05, 0, { rseg: 5, tseg: 12, arc: Math.PI * 1.35, rz: -0.7 });
    }
    // pothos plant on the right end of the cabinet, trailing down the front
    const pg = grp(g, kx + 0.29, floorY + 0.61, kz - 0.01);
    cyl(pg, 0.135, 0.105, 0.23, 16, toon(0xc9b691, { grad: 'soft' }), 0, 0.115, 0);
    torus(pg, 0.135, 0.022, toon(0x9e8a66, { grad: 'standard' }), 0, 0.23, 0, { rx: Math.PI / 2, rseg: 5, tseg: 20 });
    cyl(pg, 0.118, 0.118, 0.012, 16, toon(0x4c5f4a, { grad: 'deep' }), 0, 0.2, 0);
    const leafMat = [toon(0x5da966, { grad: 'foliage', side: THREE.DoubleSide }), toon(0x79bc76, { grad: 'foliage', side: THREE.DoubleSide }), toon(0x458c5d, { grad: 'foliage', side: THREE.DoubleSide })];
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, 0); heartShape.bezierCurveTo(-0.1, 0.05, -0.15, 0.16, -0.07, 0.22); heartShape.bezierCurveTo(-0.02, 0.26, 0.03, 0.22, 0.045, 0.17); heartShape.bezierCurveTo(0.075, 0.23, 0.13, 0.22, 0.15, 0.14); heartShape.bezierCurveTo(0.16, 0.07, 0.1, 0.02, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(heartShape, 6);
    leafGeo.center();
    const addLeaf = (px, py, pz, sc, ry, rx, mi) => {
      const m = new THREE.Mesh(leafGeo, leafMat[mi % 3]); m.scale.setScalar(sc); m.position.set(px, py, pz); m.rotation.set(rx, ry, 0); m.castShadow = true; m.receiveShadow = true; pg.add(m);
    };
    // roots & stems
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.2;
      const top = [Math.cos(a) * 0.07, 0.26 + (i % 2) * 0.08, Math.sin(a) * 0.07];
      const tip = [top[0] * 2.4 + (i % 3 - 1) * 0.1, 0.46 + (i % 3) * 0.1, top[2] * 2.4 + 0.06];
      tube(pg, [top, [lerp(top[0], tip[0], 0.5), top[1] + 0.12, lerp(top[2], tip[2], 0.5)], tip], 0.012, toon(0x5a8b58, { grad: 'standard' }), { seg: 8, rseg: 4, cast: false });
      addLeaf(tip[0] + 0.02, tip[1] + 0.04, tip[2], 0.23 + (i % 3) * 0.035, a + Math.PI / 2, -0.42 + (i % 2) * 0.4, i);
      addLeaf(top[0] * 1.4, top[1] + 0.17, top[2] * 1.4 + 0.02, 0.2, a, 0.4, i + 1);
    }
    // long trailing vine down the cabinet front
    const vineEnds = [[0.24, -0.28, 0.2], [-0.05, -0.42, 0.22], [0.12, -0.55, 0.235], [-0.17, -0.38, 0.22]];
    vineEnds.forEach(([vx, vy, vz], i) => {
      const from = [0.04 + i * 0.02, 0.22, 0.09];
      const mid1 = [(from[0] + vx) * 0.5 + 0.14, 0.24 + vy * 0.4, 0.16];
      const mid2 = [vx + 0.04, 0.24 + vy * 0.8, vz];
      const end = [vx, 0.24 + vy, vz];
      tube(pg, [from, mid1, mid2, end], 0.011, toon(0x5a8b58, { grad: 'standard' }), { seg: 12, rseg: 4, cast: false });
      for (let k = 0; k < 4; k++) {
        const f = 0.38 + k * 0.19;
        const lx = (1 - f) * (1 - f) * from[0] + 2 * (1 - f) * f * mid1[0] + f * f * end[0];
        const ly = (1 - f) * (1 - f) * from[1] + 2 * (1 - f) * f * mid1[1] + f * f * end[1];
        const lz = (1 - f) * (1 - f) * from[2] + 2 * (1 - f) * f * mid1[2] + f * f * end[2];
        addLeaf(lx + (k % 2 ? 0.075 : -0.065), ly - 0.02, lz + 0.035, 0.16 + (k % 2) * 0.04, 0.4 + k * 0.8 + i, -1.1 + (k % 2) * 0.3, k + i);
      }
    });
  }

  // ----- north wall pinboard, shelf, little details
  {
    const px = -8.25, py = 2.9, pz = z0 + 0.19;
    box(g, 1.06, 0.76, 0.05, toon(0x9b7b56, { grad: 'soft' }), px, py, pz + 0.025);
    box(g, 0.94, 0.64, 0.025, toon(0x9a8c69, { grad: 'soft' }), px, py, pz + 0.062);
    // pinned papers: village festival, safety notice, handwritten note
    plane(g, 0.34, 0.47, toon(0xffffff, { map: T.texPoster(109), grad: 'soft' }), px - 0.24, py + 0.02, pz + 0.08, { rz: 0.03 });
    plane(g, 0.29, 0.4, toon(0xffffff, { map: T.texPoster(111), grad: 'soft' }), px + 0.04, py - 0.02, pz + 0.081, { rz: -0.045 });
    plane(g, 0.27, 0.36, toon(0xffffff, { map: T.texTideTable(), grad: 'soft' }), px + 0.31, py + 0.03, pz + 0.08, { rz: 0.06 });
    for (const [dx, dy] of [[-0.24, 0.25], [0.04, 0.2], [0.31, 0.23], [-0.24, -0.2], [0.31, -0.13]]) sphere(g, 0.022, toon([0xd36a4e, 0x4b8888, 0xe2c257][Math.abs(Math.round(dx * 10)) % 3], { grad: 'soft' }), px + dx, py + dy, pz + 0.1, { ws: 6, hs: 4, cast: false });
    // small shelf with woven baskets and folded blankets
    box(g, 1.12, 0.06, 0.3, benchWood, -9.5, 3.63, z0 + 0.32);
    for (const bx of [-0.46, 0.46]) box(g, 0.055, 0.24, 0.23, darkWood, -9.5 + bx, 3.5, z0 + 0.34);
    roundedBox(g, 0.36, 0.23, 0.27, 0.035, toon(0xcaaa76, { grad: 'soft' }), -9.77, 3.77, z0 + 0.34, { segments: 2 });
    for (let i = 0; i < 3; i++) box(g, 0.38, 0.035, 0.29, toon(i % 2 ? 0xc5d2c4 : 0xe8d6ac, { grad: 'soft' }), -9.77, 3.77 + (i - 1) * 0.04, z0 + 0.34, { cast: false });
    roundedBox(g, 0.37, 0.16, 0.26, 0.04, toon(0x5f9192, { grad: 'soft' }), -9.28, 3.74, z0 + 0.34, { segments: 2 });
    roundedBox(g, 0.31, 0.11, 0.23, 0.035, toon(0xe3d8b8, { grad: 'soft' }), -9.28, 3.87, z0 + 0.34, { segments: 2 });
    // old wall-mounted hand fan, still as a picture
    const fan = grp(g, -7.1, 3.6, z0 + 0.24);
    cyl(fan, 0.035, 0.035, 0.04, 10, trim, 0, 0, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 5), toon(0x6a9b99, { grad: 'soft' }));
      blade.scale.set(1, 0.38, 0.08); blade.position.set(Math.cos(i * 2.094) * 0.19, Math.sin(i * 2.094) * 0.19, 0); blade.rotation.z = i * 2.094; blade.castShadow = false; fan.add(blade);
    }
    torus(fan, 0.21, 0.012, trimHi, 0, 0, 0.035, { rseg: 5, tseg: 20, cast: false });
    // little hanging calendar & a small charm by the door
    const cal = grp(g, -6.62, 3.36, z0 + 0.205);
    box(cal, 0.28, 0.4, 0.035, toon(0xede7d4, { grad: 'soft' }), 0, 0, 0);
    box(cal, 0.28, 0.085, 0.037, toon(0x3d7378, { grad: 'standard' }), 0, 0.16, 0, { cast: false });
    ctxClockNum(cal, rng);
    tube(cal, [[0.06, 0.13, 0], [0.08, 0.08, 0]], 0.014, toon(0x3e585b, { grad: 'deep' }), { seg: 5, rseg: 4, cast: false });
    // set of hooks with a striped scarf
    box(g, 0.62, 0.075, 0.06, darkWood, -6.85, 2.5, z0 + 0.2);
    for (const hx of [-0.22, 0, 0.22]) sphere(g, 0.027, toon(0xb8a06d, { grad: 'soft' }), -6.85 + hx, 2.48, z0 + 0.245, { ws: 6, hs: 4 });
    const scarf = grp(g, -6.86, 2.44, z0 + 0.26);
    box(scarf, 0.16, 0.55, 0.055, toon(0x4e8a8b, { grad: 'soft' }), 0, -0.27, 0.01, { rz: 0.03 });
    for (let k = 0; k < 4; k++) box(scarf, 0.165, 0.035, 0.06, toon(0xe7d7b1, { grad: 'soft' }), 0, -0.1 - k * 0.12, 0.01, { rz: 0.03, cast: false });
  }

  // ----- soft sun shafts through the east glass
  addBeam(g, [x1 - 0.15, 3.95, 8.35], [-8.2, 1.7, 9.05], 0.95, 2.1, 0xffefc7, 0.085, ctx, 'room');
  addBeam(g, [x1 - 0.15, 3.9, 10.25], [-8.85, 1.7, 10.45], 0.78, 1.65, 0xffefc7, 0.07, ctx, 'room');
  // tiny dust motes in the waiting room air
  {
    const motes = [];
    for (let i = 0; i < 20; i++) {
      const m = sprite(g, 0xfff0c7, 0.035 + rng() * 0.05, -9.4 + rng() * 2.8, 2.1 + rng() * 1.8, 8.2 + rng() * 2.4, 0.26 + rng() * 0.25, true);
      motes.push({ s: m, x: m.position.x, y: m.position.y, z: m.position.z, phase: rng() * TAU });
    }
    ctx.extraUpdaters = ctx.extraUpdaters || [];
    ctx.extraUpdaters.push((t) => {
      for (const m of motes) {
        m.s.position.y = m.y + Math.sin(t * 0.3 + m.phase) * 0.15;
        m.s.position.x = m.x + Math.sin(t * 0.24 + m.phase * 1.7) * 0.16;
        m.s.material.opacity = 0.22 + 0.18 * Math.sin(t * 0.65 + m.phase) ** 2;
      }
    });
  }

  // ----- a small step and a dry pair of shoes just inside the south glass
  box(g, 0.98, 0.055, 0.5, toon(0x899f91, { grad: 'soft' }), -7.55, floorY + 0.022, z1 - 0.37);
  box(g, 0.94, 0.04, 0.46, toon(0x6f8b85, { grad: 'soft' }), -7.55, floorY + 0.062, z1 - 0.37, { cast: false });
  // rain-damp mat at the door and a small paper umbrella stand
  const mtex = T.texShadow();
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshBasicMaterial({ color: 0x466f72, map: mtex, transparent: true, opacity: 0.27, depthWrite: false }));
  dm.rotation.x = -Math.PI / 2; dm.position.set(-7.5, floorY + 0.012, 10.95); dm.layers.set(LAYER.FX); g.add(dm);
  // little hanging seashell wind chime by the gable window
  {
    const wc = grp(g, cx + 0.38, eave + 0.02, z1 + 0.25);
    tube(wc, [[0, 0, 0], [0.02, -0.24, 0.02]], 0.008, toon(0x405758, { grad: 'deep' }), { seg: 5, rseg: 4 });
    for (let k = 0; k < 4; k++) {
      const sx = (k - 1.5) * 0.09;
      tube(wc, [[0, -0.22, 0], [sx * 0.6, -0.38, 0.02], [sx, -0.52 - (k % 2) * 0.07, 0.03]], 0.006, toon(0x476365, { grad: 'deep' }), { seg: 6, rseg: 4, cast: false });
      sphere(wc, 0.035, toon(k % 2 ? 0xe9dfc2 : 0xc1d5ca, { grad: 'soft' }), sx, -0.54 - (k % 2) * 0.07, 0.03, { ws: 8, hs: 5, sy: 1.25, cast: false });
    }
    ctx.chime2 = wc;
  }
}

function ctxClockNum(cal, rng) {
  // cheap ink marks suggesting a tiny printed calendar page
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    box(cal, 0.027, 0.023, 0.008, toon((r * 5 + c) % 9 === 0 ? 0xc2654d : 0x5a706b, { grad: 'soft' }), -0.12 + c * 0.06, 0.085 - r * 0.055, 0.021, { cast: false });
  }
}
