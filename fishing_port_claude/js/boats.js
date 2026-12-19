// Boats: white sport-fishing boats and small fishing boats with fully modelled cabins
// (helm, glowing radar & fish finder, chart, thermos, raincoat, charm, photos).
import * as THREE from 'three';
import {
  toon, basic, glow, box, boxB, cyl, sphere, torus, tube, grp, groundRect, U, PAL, L, setLayer,
  mulberry32, clamp, lerp, smoothstep, TAU, sprite, canvasTex, glowTex,
} from './core.js';
import * as T from './tex.js';
import { mergeGeoms, hillHeight } from './world.js';
import { makeGlassMat, addGlassPane, makeShaftMat, addShaft } from './buildings.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CN = '"Microsoft YaHei","SimHei","Yu Gothic","Noto Sans SC",sans-serif';

let _screenTex = null;
function screenTextures() {
  if (_screenTex) return _screenTex;
  const radar = canvasTex(128, 96, (ctx, w, h) => {
    ctx.fillStyle = '#0d2a26'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(110,240,190,0.45)'; ctx.lineWidth = 1;
    for (let r = 12; r < 52; r += 12) { ctx.beginPath(); ctx.arc(w * 0.5, h * 0.85, r, Math.PI, 2 * Math.PI); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { const a = Math.PI + (i + 0.5) / 7 * Math.PI; ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.85); ctx.lineTo(w * 0.5 + Math.cos(a) * 56, h * 0.85 + Math.sin(a) * 56); ctx.stroke(); }
    // sweep wedge
    const g = ctx.createLinearGradient(w * 0.5, h * 0.85, w * 0.86, h * 0.4);
    g.addColorStop(0, 'rgba(140,255,200,0.5)'); g.addColorStop(1, 'rgba(140,255,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.85); ctx.lineTo(w * 0.86, h * 0.5); ctx.lineTo(w * 0.7, h * 0.28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8ffe8'; [[36, 30], [82, 40], [60, 22], [98, 62]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#7de8bc'; ctx.font = 'bold 10px monospace'; ctx.fillText('RNG 0.5', 6, 12); ctx.fillText('3.2NM', 88, 12);
  });
  const sonar = canvasTex(128, 96, (ctx, w, h) => {
    ctx.fillStyle = '#12242e'; ctx.fillRect(0, 0, w, h);
    // amber water column
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(60,140,160,0.55)'); g.addColorStop(1, 'rgba(20,50,60,0.1)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,200,110,0.35)'; ctx.lineWidth = 1;
    for (let y = 14; y < h; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // fish arches
    ctx.strokeStyle = '#ffc866'; ctx.lineWidth = 2.4;
    for (const [x, y, r] of [[26, 58, 8], [40, 44, 6], [64, 66, 9], [92, 48, 7], [102, 30, 5]]) {
      ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    // bottom line
    ctx.strokeStyle = '#e88a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 84);
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, 84 + Math.sin(x * 0.09) * 4); ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 10px monospace'; ctx.fillText('24.6m', 84, 12); ctx.fillText('18°C', 6, 12);
  });
  const tide = canvasTex(128, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f1edd9'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#33586e'; ctx.font = `bold 16px ${CN}`; ctx.textAlign = 'center'; ctx.fillText('潮汐表 12月', w / 2, 22);
    ctx.fillStyle = '#4a6f82'; ctx.font = `12px ${CN}`;
    ['満潮 04:12', '干潮 10:36', '満潮 16:48', '干潮 23:05'].forEach((s, i) => ctx.fillText(s, w / 2, 52 + i * 24));
    ctx.strokeStyle = '#5c88a0'; ctx.beginPath(); ctx.moveTo(12, 118);
    for (let x = 12; x <= w - 12; x += 4) ctx.lineTo(x, 126 + Math.sin((x - 12) * 0.1) * 8); ctx.stroke();
  });
  _screenTex = { radar, sonar, tide };
  return _screenTex;
}

// ============================================================ hull geometry
function hullProfile(L, B, opts = {}) {
  const D = opts.draft ?? 0.26, free = 0.10;
  const lift = opts.deckLift ?? 0;
  const deckY = (t) => 0.30 + 0.16 * Math.pow(t, 1.6) + lift;
  const gunY = (t) => deckY(t) + free;
  const keelY = (t) => -D * (1 - 0.52 * Math.pow(t, 1.7));
  const tb = 0.58;
  const beamFactor = (t) => {
    if (t < tb) return 0.84 + 0.16 * Math.sin(t / tb * Math.PI / 2);
    const u = (t - tb) / (1 - tb);
    return Math.pow(Math.max(0, Math.cos(u * Math.PI / 2)), 0.62);
  };
  const xAt = (t) => -L / 2 + t * L;
  const halfBeamAt = (t) => (B / 2) * beamFactor(t);
  const yAt = (t, s) => { const a = Math.abs(s); const gy = gunY(t), ky = keelY(t); return ky + (gy - ky) * Math.pow(a, 2.3); };
  const zAt = (t, s) => halfBeamAt(t) * Math.sign(s) * Math.pow(Math.abs(s), 0.78);
  return { deckY, gunY, keelY, xAt, halfBeamAt, yAt, zAt, L, B, D };
}

function buildHull(L, B, mat, opts = {}) {
  const hp = hullProfile(L, B, opts);
  const NS = 20, MS = 7;
  const cols = MS * 2 + 1;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NS; i++) {
    const t = i / NS;
    for (let j = 0; j < cols; j++) {
      const s = -1 + 2 * j / (cols - 1);
      pos.push(hp.xAt(t), hp.yAt(t, s), hp.zAt(t, s));
      uv.push(t * 1.0, (s + 1) / 2);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < cols - 1; j++) {
    const a = i * cols + j, b = (i + 1) * cols + j, c = i * cols + j + 1, d = (i + 1) * cols + j + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return { mesh, hp };
}

function buildDeck(hp, mat) {
  const NS = 16, MW = 4;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NS; i++) {
    const t = i / NS;
    const x = hp.xAt(t), y = hp.deckY(t) + 0.02, hb = hp.halfBeamAt(t) * 0.95;
    for (let j = 0; j <= MW; j++) {
      const w = -1 + 2 * j / MW;
      pos.push(x, y, hb * w);
      uv.push(t * 2.2, (w + 1) / 2);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < MW; j++) {
    const a = i * (MW + 1) + j, b = (i + 1) * (MW + 1) + j, c = i * (MW + 1) + j + 1, d = (i + 1) * (MW + 1) + j + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.castShadow = false;
  return mesh;
}

function buildTransom(hp, material) {
  // flat cap closing the stern (shape in z,y at x = -L/2)
  const pts = [];
  const samples = 13;
  pts.push(new THREE.Vector2(hp.halfBeamAt(0), hp.gunY(0)));
  for (let j = 12; j >= 0; j--) {
    const s = -1 + 2 * j / 12;
    pts.push(new THREE.Vector2(hp.zAt(0, s), hp.yAt(0, s)));
  }
  pts.push(new THREE.Vector2(hp.halfBeamAt(0), hp.gunY(0)));
  const shape = new THREE.Shape(pts);
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateY(-Math.PI / 2); // shape X -> Z
  geo.translate(-hp.L / 2 - 0.004, 0, 0);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function addGunwale(parent, hp, radius, mat) {
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(V(hp.xAt(t), hp.gunY(t), side * hp.halfBeamAt(t) * 0.985));
    }
    tube(parent, pts, radius, mat, { seg: 28, rseg: 6 });
  }
}

// ============================================================ cabin interior fit-out
function addCabinInterior(cabin, cfg) {
  const { cx, fw, fl, floorY, glassH, style = 'sport', ctx } = cfg;
  // cabin local: center x = cx, length fl (along x), width fw (along z), floor at floorY
  const consoleX = cx + fl / 2 - 0.16;
  const white = toon(0xe9efeb);
  const teal = toon(0x3f7f88);
  const dark = toon(0x2c3e46);
  const woodM = toon(0xffffff, { map: T.texWood([180, 146, 102], [124, 96, 66], 61, 4) });

  // console / dashboard
  box(cabin, 0.28, 0.36, fw - 0.14, white, consoleX, floorY + 0.18, 0);
  const dash = box(cabin, 0.3, 0.045, fw - 0.12, toon(0x35606a), consoleX + 0.01, floorY + 0.385, 0);

  // helm wheel (facing rear, -X)
  {
    const wg = grp(cabin, consoleX - 0.19, floorY + 0.42, -0.13);
    wg.rotation.z = -0.35; // tilt top toward driver
    torus(wg, 0.11, 0.017, toon(0x4a3a2e), 0, 0, 0, { ry: Math.PI / 2 });
    for (let i = 0; i < 3; i++) box(wg, 0.015, 0.21, 0.015, toon(0x6b5540), 0, 0, 0, { rx: i * Math.PI / 3, cast: false });
    cyl(wg, 0.026, 0.026, 0.08, 8, dark, 0.04, 0, 0, { rz: Math.PI / 2 });
    // spokes plane: wheel torus is in YZ plane after ry=PI/2; spokes rotate around X ✓
    cyl(cabin, 0.028, 0.034, 0.1, 8, dark, consoleX - 0.14, floorY + 0.4, -0.13, { rz: 0.6 });
  }
  // throttle
  box(cabin, 0.05, 0.12, 0.06, dark, consoleX - 0.16, floorY + 0.44, 0.16, { rz: 0.25 });
  sphere(cabin, 0.028, toon(0xd94f45), consoleX - 0.175, floorY + 0.5, 0.16, { cast: false });

  // glowing radar screen & fish finder (on console rear face, facing -X toward helmsman)
  const st = screenTextures();
  const addScreen = (z, y, w, h, tex, color, tilt = 0.12) => {
    const sg = grp(cabin, consoleX - 0.145, floorY + y, z);
    sg.rotation.set(0, -Math.PI / 2, 0);
    sg.rotation.z = 0; sg.rotation.x = -tilt;
    box(sg, w + 0.035, h + 0.035, 0.035, dark, 0, 0, -0.01);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(0xffffff, { map: tex }));
    scr.position.z = 0.012; sg.add(scr);
    sprite(sg, color, 0.42, 0, 0, 0.06, 0.4);
  };
  addScreen(0.14, 0.63, 0.2, 0.15, st.radar, 0x7df0c4);
  addScreen(-0.12, 0.61, 0.17, 0.13, st.sonar, 0xffc866);

  // chart on clipboard & tide table on the dash top (angled toward the rear)
  {
    const cg = grp(cabin, consoleX - 0.02, floorY + 0.42, 0.24);
    cg.rotation.order = 'YXZ';
    cg.rotation.set(-1.12, Math.PI, 0); // board faces rear & tilted up
    box(cg, 0.25, 0.32, 0.02, toon(0x8a6a4a), 0, 0, 0);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.27), toon(0xffffff, { map: T.texChart() }));
    paper.position.z = 0.012; cg.add(paper);
    box(cg, 0.09, 0.035, 0.03, toon(0x9aa6a8), 0, 0.155, 0.02);
  }
  {
    const tg = grp(cabin, consoleX - 0.02, floorY + 0.415, -0.26);
    tg.rotation.order = 'YXZ'; tg.rotation.set(-1.15, Math.PI + 0.1, 0);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.17), toon(0xffffff, { map: st.tide }));
    tg.add(paper);
  }

  // thermos & enamel cup on the console top
  {
    const tg = grp(cabin, consoleX + 0.05, floorY + 0.41, 0.2);
    cyl(tg, 0.038, 0.042, 0.17, 12, toon(0xd96a4a), 0, 0.085, 0);
    cyl(tg, 0.033, 0.038, 0.05, 12, toon(0xf1ead8), 0, 0.195, 0);
    cyl(tg, 0.026, 0.03, 0.035, 12, toon(0xbfc9c8), 0, 0.238, 0);
    torus(tg, 0.04, 0.008, toon(0x35545c), 0.026, 0.13, 0, { arc: Math.PI, rz: -Math.PI / 2, cast: false });
    const mg = grp(cabin, consoleX + 0.05, floorY + 0.41, 0.28);
    cyl(mg, 0.036, 0.03, 0.065, 12, toon(0xf3f1e6), 0, 0.032, 0);
    torus(mg, 0.036, 0.006, toon(0x3f7ea0), 0, 0.065, 0, { rx: Math.PI / 2, cast: false });
    torus(mg, 0.022, 0.006, toon(0xf3f1e6), 0.04, 0.036, 0, { arc: Math.PI * 1.1, rz: -Math.PI / 2, cast: false });
  }

  // yellow raincoat hanging on a hook by the door (interior rear starboard wall)
  {
    const rx = cx - fl / 2 + 0.13, rz = -(fw / 2 - 0.09);
    const rg = grp(cabin, rx, floorY + 0.52, rz, 0);
    const yellow = toon(0xeec23c);
    const yellowD = toon(0xd9a62c);
    cyl(rg, 0.012, 0.012, 0.05, 5, dark, 0, 0.02, 0.03, { rx: Math.PI / 2 - 0.4, cast: false });
    // body: tapered coat
    cyl(rg, 0.085, 0.13, 0.42, 10, yellow, 0, -0.21, 0, { sy: 1, sz: 0.55 });
    // hood
    sphere(rg, 0.07, yellowD, 0, 0.02, -0.01, { sy: 0.9, sz: 0.7 });
    // sleeves
    for (const s of [-1, 1]) cyl(rg, 0.04, 0.05, 0.26, 8, yellow, s * 0.1, -0.19, 0.01, { rz: s * 0.28, sz: 0.7 });
    // front placket & buttons
    box(rg, 0.012, 0.36, 0.012, yellowD, 0.0, -0.2, 0.062, { cast: false });
    // collar
    torus(rg, 0.06, 0.02, yellowD, 0, -0.01, 0, { rx: Math.PI / 2, cast: false });
  }

  // talisman & catch photos stuck on the side window (interior, facing +Z)
  {
    const z = fw / 2 - 0.03;
    const wg = grp(cabin, 0, 0, 0);
    const t1 = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.095), toon(0xffffff, { map: T.texTalisman(), side: THREE.DoubleSide }));
    t1.position.set(cx + fl / 2 - 0.2, floorY + glassH * 0.78, z); wg.add(t1);
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.12), toon(0xffffff, { map: T.texPhoto(1), side: THREE.DoubleSide }));
    p1.position.set(cx + fl / 2 - 0.32, floorY + glassH * 0.82, z + 0.002); p1.rotation.z = -0.08; wg.add(p1);
    const t2 = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.095), toon(0xffffff, { map: T.texTalisman(), side: THREE.DoubleSide }));
    t2.position.set(cx - 0.05, floorY + glassH * 0.8, -z + 0.0); t2.rotation.y = Math.PI; wg.add(t2);
    cabin.add(wg);
  }

  // ceiling caustic shimmer under the roof
  const cTex = T.texCaustics().clone(); cTex.needsUpdate = true; cTex.wrapS = cTex.wrapT = THREE.RepeatWrapping; cTex.repeat.set(1.2, 0.9);
  const cMat = new THREE.MeshBasicMaterial({ map: cTex, color: 0xa8ece4, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(fl * 0.86, fw * 0.8), cMat);
  ceil.rotation.x = Math.PI / 2; ceil.rotation.z = Math.PI / 2;
  ceil.position.set(cx + 0.05, floorY + 0.8, 0);
  ceil.layers.set(L.FX);
  cabin.add(ceil);
  const floorCaustic = new THREE.Mesh(new THREE.PlaneGeometry(fl * 0.78, fw * 0.72), cMat);
  floorCaustic.rotation.x = -Math.PI / 2; floorCaustic.position.set(cx + 0.04, floorY + 0.06, 0);
  floorCaustic.layers.set(L.FX); cabin.add(floorCaustic);
  if (ctx.cabinCaustics) ctx.cabinCaustics.push({ mat: cMat, tex: cTex, phase: cx * 3.1 });
  // soft interior fill light
  const fill = sprite(cabin, 0xfff3d6, 0.9, cx - 0.05, floorY + 0.45, 0.05, 0.16);
  fill.layers.set(L.FX);

  // shaft of sunlight entering through the front windscreen
  const sMat = makeShaftMat(0xffe1a4, 0.32);
  if (ctx.shaftMats) ctx.shaftMats.push({ mat: sMat, kind: 'cabin' });
  const dir = U.sunDir.value.clone().negate().normalize();
  addShaft(cabin, V(cx + fl / 2 - 0.06, floorY + glassH + 0.05, 0.08), dir, 1.15, 0.52, sMat, 'cabin');
  // hide in reflections / outline pass (already layer FX)
}

// ============================================================ cabin boost: side/front windows
function addCabinShell(cabin, cfg) {
  const { cx, fw, fl, floorY, wallTop, roofT = 0.06, style, hullWhite, teal, glassMat } = cfg;
  const x0 = cx - fl / 2, x1 = cx + fl / 2, hz = fw / 2;
  const sillY = floorY + 0.30;          // window bottom
  const headY = wallTop - 0.08;         // window top
  // floor slab
  box(cabin, fl + 0.04, 0.05, fw + 0.04, toon(0xe4eae6), cx, floorY - 0.02, 0);
  // corner posts
  for (const sx of [x0 + 0.035, x1 - 0.035]) for (const sz of [-hz + 0.035, hz - 0.035]) {
    box(cabin, 0.08, wallTop - floorY, 0.08, hullWhite, sx, (floorY + wallTop) / 2, sz);
  }
  // side walls: lower panel + header + glass + mullion
  for (const side of [-1, 1]) {
    const zz = side * (hz - 0.03);
    box(cabin, fl - 0.1, sillY - floorY, 0.05, hullWhite, cx, (floorY + sillY) / 2, zz);
    box(cabin, fl - 0.1, wallTop - headY, 0.05, hullWhite, cx, (headY + wallTop) / 2, zz);
    // mid mullion
    box(cabin, 0.045, headY - sillY, 0.05, hullWhite, cx + (side > 0 ? 0.04 : -0.02), (sillY + headY) / 2, zz);
    // glass panes
    const gw = (fl - 0.16) / 2;
    for (const gx of [cx - gw / 2 - 0.02, cx + gw / 2 + 0.02]) {
      addGlassPane(cabin, gw - 0.02, headY - sillY, glassMat, gx, (sillY + headY) / 2, zz + side * 0.022, 0);
    }
    // teal accent stripe under the window
    box(cabin, fl - 0.04, 0.035, 0.015, teal, cx, sillY - 0.07, zz + side * 0.035, { cast: false });
  }
  // front wall (+X): lower panel, windshield glass, header
  {
    const xx = x1 - 0.03;
    box(cabin, 0.05, sillY - floorY, fw - 0.1, hullWhite, xx, (floorY + sillY) / 2, 0);
    box(cabin, 0.05, wallTop - headY + 0.02, fw - 0.1, hullWhite, xx, (headY + wallTop) / 2 + 0.01, 0);
    addGlassPane(cabin, fw - 0.16, headY - sillY, glassMat, xx + 0.022, (sillY + headY) / 2, 0, Math.PI / 2);
    box(cabin, 0.05, headY - sillY, 0.045, hullWhite, xx, (sillY + headY) / 2, 0);
  }
  // rear wall (-X): doorway in the middle + side panels with glass
  {
    const xx = x0 + 0.03;
    const doorW = 0.44;
    for (const side of [-1, 1]) {
      const zc = side * (doorW / 2 + (hz - 0.05 - doorW / 2) / 2 + 0.02);
      const w = hz - 0.05 - doorW / 2 - 0.02;
      box(cabin, 0.05, sillY - floorY, w, hullWhite, xx, (floorY + sillY) / 2, zc);
      box(cabin, 0.05, wallTop - headY + 0.02, w, hullWhite, xx, (headY + wallTop) / 2 + 0.01, zc);
      addGlassPane(cabin, w - 0.04, headY - sillY, glassMat, xx - 0.022, (sillY + headY) / 2, zc, Math.PI / 2);
      box(cabin, 0.06, wallTop - floorY, 0.06, hullWhite, xx, (floorY + wallTop) / 2, side * (doorW / 2 + 0.01));
    }
    // header above doorway
    box(cabin, 0.05, wallTop - headY + 0.04, doorW + 0.06, hullWhite, xx, headY + (wallTop - headY) / 2 - 0.02, 0);
    // open door leaf hinged at +z jamb, swung outward toward -X
    const door = grp(cabin, x0 + 0.03, 0, doorW / 2 + 0.02);
    door.rotation.y = -1.52; // swung out & open
    const dw = doorW - 0.03, dh = wallTop - floorY - 0.06;
    box(door, 0.04, 0.3, dw, hullWhite, 0, floorY + 0.15, -dw / 2);
    box(door, 0.04, 0.24, dw, hullWhite, 0, floorY + dh - 0.12, -dw / 2);
    box(door, 0.04, dh - 0.54, 0.08, hullWhite, 0, floorY + 0.3 + (dh - 0.54) / 2, -dw + 0.04);
    box(door, 0.04, dh - 0.54, 0.08, hullWhite, 0, floorY + 0.3 + (dh - 0.54) / 2, -0.05);
    addGlassPane(door, dw - 0.18, dh - 0.58, glassMat, 0.0, floorY + 0.3 + (dh - 0.54) / 2, -dw / 2, Math.PI / 2);
  }
  // roof
  box(cabin, fl + 0.16, roofT, fw + 0.14, hullWhite, cx, wallTop + roofT / 2, 0);
  box(cabin, fl + 0.2, 0.025, fw + 0.18, toon(0x8fb0b4), cx, wallTop + roofT + 0.008, 0, { cast: false });
  // roof side rails
  for (const side of [-1, 1]) {
    box(cabin, fl + 0.1, 0.03, 0.03, teal, cx, wallTop + 0.16, side * (fw / 2 + 0.02));
    for (const rx of [x0 + 0.08, cx, x1 - 0.08]) cyl(cabin, 0.014, 0.014, 0.12, 5, teal, rx, wallTop + roofT + 0.06, side * (fw / 2 + 0.02), { cast: false });
  }
}

function cabinRoofGear(cabin, cfg) {
  const { cx, fw, fl, wallTop, roofT = 0.06, style, ctx, teal, seed = 1 } = cfg;
  const top = wallTop + roofT;
  // radar arch
  const archX = cx - fl * 0.18;
  for (const s of [-1, 1]) {
    tube(cabin, [V(archX, top, s * (fw / 2 - 0.06)), V(archX - 0.1, top + 0.34, s * (fw / 2 - 0.12)), V(archX - 0.08, top + 0.36, s * 0.24)], 0.022, toon(0xe9eeea), { seg: 10, rseg: 5 });
  }
  const archY = top + 0.36;
  // radar dome
  cyl(cabin, 0.115, 0.125, 0.085, 16, toon(0xf0f3ef), archX - 0.08, archY + 0.06, 0);
  sphere(cabin, 0.115, toon(0xf0f3ef), archX - 0.08, archY + 0.1, 0, { ws: 16, hs: 6, sy: 0.35 });
  box(cabin, 0.05, 0.06, 0.05, toon(0x54686e), archX - 0.08, archY + 0.01, 0);
  // antennas
  cyl(cabin, 0.006, 0.012, 0.85, 5, toon(0xdde4e2), archX - 0.02, archY + 0.38, 0.26, { rz: 0.16, rx: -0.1 });
  cyl(cabin, 0.005, 0.01, 0.62, 5, toon(0xdde4e2), archX - 0.02, archY + 0.27, -0.27, { rz: 0.12, rx: 0.12 });
  sphere(cabin, 0.02, toon(0x3d4c52), archX + 0.06, archY + 0.8, 0.33, { cast: false });
  // mast light on the roof front
  const mx = cx + fl * 0.22;
  cyl(cabin, 0.018, 0.024, 0.62, 6, toon(0xdfe5e2), mx, top + 0.31, 0);
  const lampMat = toon(0xfff2c8, { emissive: 0xffd780, emissiveIntensity: 0.9 });
  sphere(cabin, 0.045, lampMat, mx, top + 0.65, 0, { cast: false });
  sprite(cabin, 0xffe4a4, 0.45, mx, top + 0.65, 0, 0.35);
  // grab rail on the roof
  tube(cabin, [V(cx + fl * 0.36, top + 0.09, -fw * 0.32), V(cx + fl * 0.36, top + 0.09, fw * 0.32)], 0.016, toon(0xdfe5e2), { seg: 6, rseg: 5 });
  for (const sz of [-fw * 0.32, fw * 0.32]) cyl(cabin, 0.014, 0.014, 0.09, 5, toon(0xdfe5e2), cx + fl * 0.36, top + 0.045, sz, { cast: false });
}

// ============================================================ sport-fishing boat
function buildSportBoat(ctx, spec) {
  const { L, B, seed = 1, stripe, name = 'Sea Breeze', flagColor = 0xe06a45, home } = spec;
  const g = new THREE.Group();
  const hullWhite = toon(0xf2f4ef);
  const teal = toon(stripe ?? 0x3f8d93);
  const deckMat = toon(0xe8ece7);
  const glassMat = makeGlassMat(0xdff2f4, 0.17);

  const hullMat = toon(0xffffff, { map: T.texBoatHull(seed, spec.stripeHex ?? '#3f8d93') });
  const { mesh: hull, hp } = buildHull(L, B, hullMat, { draft: 0.27 });
  g.add(hull);
  g.add(buildDeck(hp, deckMat));
  g.add(buildTransom(hp, hullWhite));
  addGunwale(g, hp, 0.045, hullWhite);

  // keel / chine rubbing strake for silhouette
  const strakeMat = toon(0x3f7f88);
  tube(g, [V(-L / 2 + 0.06, 0.02, B / 2 * 0.78), V(-0.4, 0.0, B / 2 * 0.93), V(0.5, 0.02, B / 2 * 0.82)], 0.022, strakeMat, { seg: 12, rseg: 5, cast: false });
  tube(g, [V(-L / 2 + 0.06, 0.02, -B / 2 * 0.78), V(-0.4, 0.0, -B / 2 * 0.93), V(0.5, 0.02, -B / 2 * 0.82)], 0.022, strakeMat, { seg: 12, rseg: 5, cast: false });

  // ---------------- cabin ----------------
  const cabin = new THREE.Group(); g.add(cabin);
  const fl = 0.98, fw = 0.86, cx = 0.12, floorY = 0.50, wallTop = 1.32;
  box(cabin, fl, 0.16, fw - 0.06, hullWhite, cx, floorY - 0.1, 0); // raised base skirt
  addCabinShell(cabin, { cx, fw, fl, floorY, wallTop, hullWhite, teal, glassMat, style: 'sport', ctx });
  addCabinInterior(cabin, { cx, fw, fl, floorY, glassH: 0.48, style: 'sport', ctx });
  cabinRoofGear(cabin, { cx, fw, fl, wallTop, roofT: 0.06, style: 'sport', ctx, teal, seed });

  // ---------------- aft cockpit: sunshade frame, cooler, rods ----------------
  const iron = toon(0x34545c);
  {
    const y0 = 0.31, yTop = 1.52;
    const xs = [-0.55, -1.45];
    for (const px of xs) for (const sz of [-0.43, 0.43]) {
      cyl(g, 0.016, 0.02, yTop - y0 + 0.15, 6, iron, px, (y0 + yTop) / 2 - 0.03, sz);
    }
    // top frame
    box(g, 0.03, 0.03, 0.92, iron, xs[0], yTop, 0);
    box(g, 0.03, 0.03, 0.92, iron, xs[1], yTop, 0);
    for (const sz of [-0.43, 0.43]) box(g, xs[0] - xs[1] + 0.05, 0.03, 0.03, iron, (xs[0] + xs[1]) / 2, yTop, sz);
    // slats
    for (const sx of [-0.78, -1.02, -1.26]) box(g, 0.025, 0.025, 0.86, iron, sx, yTop + 0.01, 0);
    // rolled canopy canvas lashed to the front bar
    const roll = grp(g, xs[0] + 0.06, yTop + 0.07, 0);
    cyl(roll, 0.055, 0.055, 0.84, 10, toon(0xe8e2cc), 0, 0, 0, { rx: Math.PI / 2 });
    for (const tz of [-0.3, 0.0, 0.3]) torus(roll, 0.057, 0.008, toon(0x8a6a4a), 0, 0, tz, { rx: Math.PI / 2, rx2: 0, cast: false });
  }
  // cooler under the shade
  box(g, 0.46, 0.28, 0.32, toon(0xf0f3ef), -0.86, 0.31 + 0.14, 0.08);
  box(g, 0.48, 0.04, 0.34, toon(0x5d9aa2), -0.86, 0.31 + 0.3, 0.08);
  // fishing rod holders on the aft gunwale
  for (const [rx, side] of [[-1.25, 1], [-1.05, 1], [-1.2, -1]]) {
    const rg = grp(g, rx, hp.gunY((rx + L / 2) / L), side * hp.halfBeamAt((rx + L / 2) / L) * 0.92);
    rg.rotation.x = -side * 0.5;
    cyl(rg, 0.028, 0.032, 0.16, 7, toon(0xd6dcd8), 0, 0.02, 0);
    cyl(rg, 0.008, 0.013, 1.25, 5, toon(0x3e5a62), 0, 0.5, 0, { rx: side * 0.28 });
  }
  // small crate & rope coil aft
  box(g, 0.34, 0.2, 0.28, toon(0xe6ebe6), -1.12, 0.42, -0.18, { ry: 0.3 });

  // ---------------- exterior fittings ----------------
  // life rings on the cabin rear wall sides
  const ringMat = toon(0xffffff, { map: T.texLifeRing() });
  for (const s of [-1, 1]) {
    const rg = grp(g, cx - fl / 2 - 0.045, 1.0, s * 0.33, Math.PI / 2);
    torus(rg, 0.145, 0.045, ringMat, 0, 0, 0, { rseg: 8, tseg: 22 });
    // rope strap
    box(rg, 0.03, 0.3, 0.02, toon(0xd8c8a8), 0, 0, 0.05, { cast: false });
  }
  // life rings on the roof side rails (visible from the sides)
  for (const side of [-1, 1]) {
    const rg2 = grp(g, cx + 0.18, wallTop + 0.30, side * (fw / 2 + 0.05), side > 0 ? 0 : Math.PI);
    torus(rg2, 0.13, 0.04, ringMat, 0, 0, 0, { rseg: 8, tseg: 22 });
    box(rg2, 0.03, 0.26, 0.02, toon(0xd8c8a8), 0, 0, 0.045, { cast: false });
  }
  // tire fenders outside hull
  const tireMat = toon(0x394349);
  const addFender = (fx, side) => {
    const t = (fx + L / 2) / L;
    const zz = side * (hp.halfBeamAt(t) + 0.085);
    const yTop = hp.gunY(t);
    const fg = grp(g, fx, Math.max(0.02, hp.yAt(t, side * 0.82) - 0.02), zz);
    torus(fg, 0.145, 0.062, tireMat, 0, 0, 0, { ry: side * 0.12, rseg: 8, tseg: 18 });
    cyl(fg, 0.012, 0.012, yTop - fg.position.y - 0.02, 5, toon(0xc9b48a), 0, (yTop - fg.position.y) / 2 + 0.06, -side * 0.02, { cast: false });
  };
  addFender(-1.0, 1); addFender(-0.15, 1); addFender(-0.75, -1); addFender(0.3, -1);

  // cleats (also recorded for mooring ropes)
  const cleatPos = [];
  const darkMetal = toon(0x556468);
  const addCleat = (lx, side, key) => {
    const t = (lx + L / 2) / L;
    const y = hp.gunY(t) + 0.02;
    const z = side * hp.halfBeamAt(t) * 0.86;
    cyl(g, 0.018, 0.018, 0.14, 6, darkMetal, lx, y + 0.03, z, { rx: Math.PI / 2 });
    cyl(g, 0.016, 0.02, 0.07, 6, darkMetal, lx, y, z);
    cleatPos.push({ key, pos: V(lx, y + 0.04, z * 1.04) });
  };
  addCleat(L / 2 - 0.42, 1, 'bowR'); addCleat(L / 2 - 0.42, -1, 'bowL');
  addCleat(-L / 2 + 0.34, 1, 'sternR'); addCleat(-L / 2 + 0.34, -1, 'sternL');

  // name plates on both bow sides
  const nameTex = T.texNamePlate(name, '#f2f4ee', '#2c515c');
  for (const side of [-1, 1]) {
    const t = 0.8;
    const px = hp.xAt(t), py = hp.yAt(t, side * 0.72) + 0.02, pz = hp.zAt(t, side * 0.97) + side * 0.012;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.125), toon(0xffffff, { map: nameTex }));
    pl.position.set(px, py, pz);
    // face outward: normal = +Z rotated by hull side flare
    pl.rotation.y = side > 0 ? 0.18 : Math.PI - 0.18;
    g.add(pl);
  }
  // anchor roller & bow eye
  box(g, 0.16, 0.04, 0.07, toon(0xaab4b6), L / 2 - 0.12, hp.gunY(0.95) + 0.05, 0);

  g.position.set(home.x, 0, home.z);
  g.rotation.y = home.ry;
  // annotate
  g.userData = { cleats: cleatPos, hp, L, B, type: 'sport', home, seed };
  return g;
}

// ============================================================ small fishing boat with wheelhouse
function buildSmallFishingBoat(ctx, spec) {
  const { L, B, seed = 2, name = '第八太阳丸', home } = spec;
  const g = new THREE.Group();
  const hullWhite = toon(0xf2f4ef);
  const teal = toon(0x3f7f88);
  const glassMat = makeGlassMat(0xdff2f4, 0.17);
  const woodDeck = toon(0xffffff, { map: T.texWood([156, 130, 96], [102, 82, 60], 71, 5) });

  const hullMat = toon(0xffffff, { map: T.texBoatHull(seed, '#3f7f88') });
  const { mesh: hull, hp } = buildHull(L, B, hullMat, { draft: 0.25 });
  g.add(hull);
  g.add(buildDeck(hp, woodDeck));
  g.add(buildTransom(hp, hullWhite));
  addGunwale(g, hp, 0.045, hullWhite);
  // timber rub rail
  tube(g, [V(-L / 2 + 0.04, hp.gunY(0.05) - 0.09, hp.halfBeamAt(0.05) + 0.02), V(-0.3, 0.33, B / 2 + 0.015), V(0.55, 0.36, B / 2 * 0.86)], 0.03, toon(0x9a7a54), { seg: 14, rseg: 5 });
  tube(g, [V(-L / 2 + 0.04, hp.gunY(0.05) - 0.09, -(hp.halfBeamAt(0.05) + 0.02)), V(-0.3, 0.33, -(B / 2 + 0.015)), V(0.55, 0.36, -(B / 2 * 0.86))], 0.03, toon(0x9a7a54), { seg: 14, rseg: 5 });

  // ---------------- compact wheelhouse ----------------
  const cabin = new THREE.Group(); g.add(cabin);
  const fl = 0.72, fw = 0.78, cx = 0.42, floorY = 0.50, wallTop = 1.27;
  box(cabin, fl, 0.16, fw - 0.06, hullWhite, cx, floorY - 0.1, 0);
  addCabinShell(cabin, { cx, fw, fl, floorY, wallTop, hullWhite, teal, glassMat, style: 'fishing', ctx });
  addCabinInteriorMini(cabin, { cx, fw, fl, floorY, ctx });
  cabinRoofGear(cabin, { cx, fw, fl, wallTop, roofT: 0.055, style: 'fishing', ctx, teal, seed });

  // ---------------- mast with boom, stays, lamp, lantern ----------------
  {
    const mx = 0.02, my0 = 0.33;
    const mastTop = 2.5;
    cyl(g, 0.045, 0.06, mastTop - my0, 8, toon(0xe6e9e2), mx, (my0 + mastTop) / 2, 0);
    // red band near top
    cyl(g, 0.05, 0.052, 0.18, 8, toon(0xd94f45), mx, mastTop - 0.28, 0, { cast: false });
    // boom (derrick) angled aft-up
    const boom = grp(g, mx, my0 + 1.0, 0);
    boom.rotation.z = 0.72; // tilts back (-X) & up
    cyl(boom, 0.03, 0.042, 1.45, 7, toon(0x9a7a54), -0.72, 0, 0, { rz: Math.PI / 2 });
    const tip = V(mx - 1.45 * Math.cos(0.72), my0 + 1.0 + 1.45 * Math.sin(0.72), 0);
    // stays
    const wire = toon(0x5a6a70);
    tube(g, [V(mx, mastTop - 0.06, 0), V(L / 2 - 0.1, hp.gunY(0.96) + 0.02, 0)], 0.011, wire, { seg: 4, rseg: 4, cast: false });
    tube(g, [V(mx, mastTop - 0.06, 0), V(-L / 2 + 0.12, hp.gunY(0.06) + 0.02, 0.12)], 0.011, wire, { seg: 4, rseg: 4, cast: false });
    tube(g, [V(mx, mastTop - 0.06, 0), V(-L / 2 + 0.12, hp.gunY(0.06) + 0.02, -0.12)], 0.011, wire, { seg: 4, rseg: 4, cast: false });
    tube(g, [V(mx, mastTop - 0.06, 0), V(0.6, 1.35, B / 2 * 0.88)], 0.009, wire, { seg: 4, rseg: 4, cast: false });
    tube(g, [V(mx, mastTop - 0.06, 0), V(0.6, 1.35, -B / 2 * 0.88)], 0.009, wire, { seg: 4, rseg: 4, cast: false });
    // hoist cable from boom tip down to hook
    tube(g, [tip, V(tip.x - 0.05, tip.y - 0.9, 0), V(tip.x - 0.03, tip.y - 1.3, 0)], 0.011, wire, { seg: 8, rseg: 4, cast: false });
    torus(g, 0.06, 0.02, toon(0x7a5c40), tip.x - 0.03, tip.y - 1.36, 0, { arc: Math.PI * 1.4, rz: 0.8, cast: false });
    // masthead lantern
    const lm = toon(0xfff2c8, { emissive: 0xffd780, emissiveIntensity: 0.9 });
    sphere(g, 0.055, lm, mx, mastTop + 0.05, 0, { cast: false });
    cyl(g, 0.015, 0.015, 0.14, 5, teal, mx, mastTop, 0);
    sprite(g, 0xffe4a4, 0.6, mx, mastTop + 0.05, 0, 0.4);
    // radar reflector cross
    for (const a of [0.4, 1.4]) box(g, 0.02, 0.22, 0.02, toon(0xd9dfdc), mx + 0.05, my0 + 1.6, 0.0, { rz: a, cast: false });
  }

  // ---------------- working deck aft: crates, net heap, hatch, rope ----------------
  const crateSide = toon(0xffffff, { map: T.texCrate() });
  const crateTop = toon(0xeef1ec);
  const crateMats = [crateSide, crateSide, crateTop, crateTop, crateSide, crateSide];
  const basketSide = toon(0xffffff, { map: T.texBasket() });
  const basketMats = [basketSide, basketSide, toon(0x2a5580), toon(0x2a5580), basketSide, basketSide];
  const crateAt = (x, y, z, ry, blue = false) => {
    const w = blue ? 0.5 : 0.58, h = blue ? 0.27 : 0.25, d = blue ? 0.36 : 0.4;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), blue ? basketMats : crateMats);
    m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m);
  };
  crateAt(-0.25, 0.34, 0.22, 0.1); crateAt(-0.22, 0.59, 0.2, -0.06);
  crateAt(-0.28, 0.34, -0.22, -0.1, true); crateAt(-0.75, 0.33, 0.1, 0.3, false);
  crateAt(-0.78, 0.58, -0.05, 0.16, true);
  // fish hold hatch
  box(g, 0.5, 0.07, 0.34, toon(0x4f8a92), -0.66, 0.335, -0.2, { ry: 0.05 });
  box(g, 0.44, 0.03, 0.28, toon(0x6fa6ac), -0.66, 0.375, -0.2, { ry: 0.05, cast: false });
  // net heap aft-most
  {
    const heapMat = toon(0xffffff, { map: T.texNet('#4c7f80', 20), transparent: true, alphaTest: 0.15, side: THREE.DoubleSide });
    const heap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 7, 0, TAU, 0, Math.PI / 2), heapMat);
    heap.scale.set(1.15, 0.5, 0.85); heap.position.set(-1.12, 0.33, 0.08); heap.rotation.y = 0.4;
    heap.castShadow = true; heap.layers.set(L.FX); g.add(heap);
    // floats tangled
    for (const [fx, fy, fz, c] of [[-1.05, 0.47, 0.2, 0xf08a3c], [-1.12, 0.49, -0.02, 0xf4f2e6], [-0.98, 0.46, 0.06, 0x4bb5ad], [-1.2, 0.46, 0.12, 0xf2c53d]]) sphere(g, 0.045, toon(c), fx, fy, fz);
  }
  // rope coil
  for (let i = 0; i < 3; i++) torus(g, 0.14 - i * 0.02, 0.028, toon(0xdcb27a), -0.95, 0.36 + i * 0.05, -0.28, { rx: Math.PI / 2, ry: i * 0.5, cast: false });

  // ---------------- exterior fittings ----------------
  const ringMat = toon(0xffffff, { map: T.texLifeRing() });
  for (const s of [-1, 1]) {
    const rg = grp(g, cx - fl / 2 - 0.045, 0.98, s * 0.27, Math.PI / 2);
    torus(rg, 0.135, 0.042, ringMat, 0, 0, 0, { rseg: 8, tseg: 22 });
  }
  const tireMat = toon(0x394349);
  const addFender = (fx, side) => {
    const t = (fx + L / 2) / L;
    const zz = side * (hp.halfBeamAt(t) + 0.085);
    const yTop = hp.gunY(t);
    const fg = grp(g, fx, Math.max(0.02, hp.yAt(t, side * 0.82) - 0.02), zz);
    torus(fg, 0.14, 0.06, tireMat, 0, 0, 0, { ry: side * 0.12, rseg: 8, tseg: 18 });
    cyl(fg, 0.012, 0.012, yTop - fg.position.y - 0.02, 5, toon(0xc9b48a), 0, (yTop - fg.position.y) / 2 + 0.06, -side * 0.02, { cast: false });
  };
  addFender(-0.9, 1); addFender(-0.3, 1); addFender(-0.65, -1); addFender(0.1, -1);

  // stern flag staff
  const fs = grp(g, -L / 2 + 0.12, hp.gunY(0.05), 0.22);
  fs.rotation.z = 0.25;
  cyl(fs, 0.012, 0.016, 0.9, 5, toon(0x8a6a4a), 0, 0.45, 0);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22, 4, 1), toon(0xe06a45, { side: THREE.DoubleSide }));
  flag.position.set(-0.17, 0.76, 0); flag.castShadow = true; fs.add(flag);

  const cleatPos = [];
  const darkMetal = toon(0x556468);
  const addCleat = (lx, side, key) => {
    const t = (lx + L / 2) / L;
    const y = hp.gunY(t) + 0.02, z = side * hp.halfBeamAt(t) * 0.86;
    cyl(g, 0.018, 0.018, 0.14, 6, darkMetal, lx, y + 0.03, z, { rx: Math.PI / 2 });
    cyl(g, 0.016, 0.02, 0.07, 6, darkMetal, lx, y, z);
    cleatPos.push({ key, pos: V(lx, y + 0.04, z * 1.04) });
  };
  addCleat(L / 2 - 0.4, 1, 'bowR'); addCleat(L / 2 - 0.4, -1, 'bowL');
  addCleat(-L / 2 + 0.3, 1, 'sternR'); addCleat(-L / 2 + 0.3, -1, 'sternL');

  const nameTex = T.texNamePlate(name, '#f2f4ee', '#2c515c');
  for (const side of [-1, 1]) {
    const t = 0.8;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.12), toon(0xffffff, { map: nameTex }));
    pl.position.set(hp.xAt(t), hp.yAt(t, side * 0.72) + 0.02, hp.zAt(t, side * 0.97) + side * 0.012);
    pl.rotation.y = side > 0 ? 0.18 : Math.PI - 0.18;
    g.add(pl);
  }

  g.position.set(home.x, 0, home.z);
  g.rotation.y = home.ry;
  g.userData = { cleats: cleatPos, hp, L, B, type: 'fishing', home, seed, flag };
  return g;
}

// compact interior for the small wheelhouse (same required details, smaller)
function addCabinInteriorMini(cabin, cfg) {
  const { cx, fw, fl, floorY, ctx } = cfg;
  const consoleX = cx + fl / 2 - 0.14;
  const white = toon(0xe9efeb), dark = toon(0x2c3e46);
  box(cabin, 0.24, 0.34, fw - 0.14, white, consoleX, floorY + 0.17, 0);
  box(cabin, 0.26, 0.04, fw - 0.12, toon(0x35606a), consoleX + 0.01, floorY + 0.36, 0);
  // helm wheel
  {
    const wg = grp(cabin, consoleX - 0.16, floorY + 0.4, -0.12);
    wg.rotation.z = -0.35;
    torus(wg, 0.1, 0.016, toon(0x4a3a2e), 0, 0, 0, { ry: Math.PI / 2 });
    for (let i = 0; i < 3; i++) box(wg, 0.014, 0.19, 0.014, toon(0x6b5540), 0, 0, 0, { rx: i * Math.PI / 3, cast: false });
    cyl(cabin, 0.026, 0.03, 0.09, 8, dark, consoleX - 0.12, floorY + 0.38, -0.12, { rz: 0.6 });
  }
  // screens
  const st = screenTextures();
  const addScreen = (z, y, w, h, tex, color) => {
    const sg = grp(cabin, consoleX - 0.125, floorY + y, z);
    sg.rotation.set(0, -Math.PI / 2, 0);
    box(sg, w + 0.03, h + 0.03, 0.03, dark, 0, 0, -0.01);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(0xffffff, { map: tex }));
    scr.position.z = 0.01; sg.add(scr);
    sprite(sg, color, 0.36, 0, 0, 0.05, 0.4);
  };
  addScreen(0.12, 0.58, 0.17, 0.13, st.radar, 0x7df0c4);
  addScreen(-0.1, 0.56, 0.15, 0.11, st.sonar, 0xffc866);
  // chart & tide table
  {
    const cg = grp(cabin, consoleX - 0.02, floorY + 0.39, 0.2);
    cg.rotation.order = 'YXZ'; cg.rotation.set(-1.12, Math.PI, 0);
    box(cg, 0.2, 0.26, 0.018, toon(0x8a6a4a), 0, 0, 0);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.22), toon(0xffffff, { map: T.texChart() }));
    paper.position.z = 0.011; cg.add(paper);
  }
  {
    const tg = grp(cabin, consoleX - 0.02, floorY + 0.385, -0.23);
    tg.rotation.order = 'YXZ'; tg.rotation.set(-1.15, Math.PI + 0.1, 0);
    tg.add(new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.15), toon(0xffffff, { map: st.tide })));
  }
  // thermos & mug
  {
    const tg = grp(cabin, consoleX + 0.04, floorY + 0.38, 0.16);
    cyl(tg, 0.034, 0.038, 0.15, 12, toon(0xd96a4a), 0, 0.075, 0);
    cyl(tg, 0.03, 0.034, 0.045, 12, toon(0xf1ead8), 0, 0.17, 0);
    const mg = grp(cabin, consoleX + 0.03, floorY + 0.38, 0.25);
    cyl(mg, 0.032, 0.027, 0.06, 12, toon(0xf3f1e6), 0, 0.03, 0);
    torus(mg, 0.032, 0.005, toon(0x3f7ea0), 0, 0.06, 0, { rx: Math.PI / 2, cast: false });
  }
  // yellow raincoat hanging by the door
  {
    const rx = cx - fl / 2 + 0.11, rz = -(fw / 2 - 0.085);
    const rg = grp(cabin, rx, floorY + 0.5, rz);
    const yellow = toon(0xeec23c), yellowD = toon(0xd9a62c);
    cyl(rg, 0.075, 0.115, 0.36, 10, yellow, 0, -0.18, 0, { sz: 0.55 });
    sphere(rg, 0.06, yellowD, 0, 0.02, -0.01, { sy: 0.9, sz: 0.7 });
    for (const s of [-1, 1]) cyl(rg, 0.035, 0.045, 0.22, 8, yellow, s * 0.09, -0.17, 0.01, { rz: s * 0.28, sz: 0.7 });
  }
  // charm & photos on the windows
  {
    const z = fw / 2 - 0.03;
    const t1 = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.09), toon(0xffffff, { map: T.texTalisman(), side: THREE.DoubleSide }));
    t1.position.set(cx + fl / 2 - 0.17, floorY + 0.72, z); cabin.add(t1);
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), toon(0xffffff, { map: T.texPhoto(2), side: THREE.DoubleSide }));
    p1.position.set(cx + fl / 2 - 0.28, floorY + 0.74, z + 0.002); cabin.add(p1);
  }
  // ceiling caustics & interior fill
  const cTex = T.texCaustics().clone(); cTex.needsUpdate = true; cTex.wrapS = cTex.wrapT = THREE.RepeatWrapping; cTex.repeat.set(1.0, 0.8);
  const cMat = new THREE.MeshBasicMaterial({ map: cTex, color: 0xa8ece4, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(fl * 0.8, fw * 0.76), cMat);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(cx + 0.03, floorY + 0.72, 0);
  ceil.layers.set(L.FX); cabin.add(ceil);
  const floorCaustic2 = new THREE.Mesh(new THREE.PlaneGeometry(fl * 0.72, fw * 0.68), cMat);
  floorCaustic2.rotation.x = -Math.PI / 2; floorCaustic2.position.set(cx + 0.03, floorY + 0.06, 0);
  floorCaustic2.layers.set(L.FX); cabin.add(floorCaustic2);
  if (ctx.cabinCaustics) ctx.cabinCaustics.push({ mat: cMat, tex: cTex, phase: cx * 2.1 });
  const fill = sprite(cabin, 0xfff3d6, 0.8, cx - 0.05, floorY + 0.42, 0.04, 0.15);
  fill.layers.set(L.FX);
  const sMat = makeShaftMat(0xffe1a4, 0.28);
  if (ctx.shaftMats) ctx.shaftMats.push({ mat: sMat, kind: 'cabin' });
  const dir = U.sunDir.value.clone().negate().normalize();
  addShaft(cabin, V(cx + fl / 2 - 0.05, floorY + 0.72, 0.06), dir, 0.95, 0.44, sMat, 'cabin');
}

// ============================================================ assemble all boats + mooring ropes
export function buildBoats(scene, ctx) {
  const root = grp(scene, 0, 0, 0);
  ctx.boats = {};
  ctx.cabinCaustics = [];
  ctx.shaftMats = ctx.shaftMats || [];
  const boats = {};

  // Boat A: sport boat moored along west wall (bow north)
  boats.A = buildSportBoat(ctx, { L: 3.1, B: 1.24, seed: 1, stripe: 0x3f8d93, stripeHex: '#3f8d93', name: 'Sea Breeze', home: { x: -3.15, z: -0.4, ry: Math.PI / 2 } });
  // Boat B: small fishing boat north of A
  boats.B = buildSmallFishingBoat(ctx, { L: 2.9, B: 1.2, seed: 2, name: '第八太阳丸', home: { x: -3.15, z: -4.9, ry: Math.PI / 2 } });
  // Boat C: sport boat along south wall (bow east)
  boats.C = buildSportBoat(ctx, { L: 2.95, B: 1.2, seed: 3, stripe: 0xe0703f, stripeHex: '#e0703f', name: '潮騒', home: { x: -1.2, z: 4.02, ry: 0 } });
  // Boat D: departing white fishing boat with wheelhouse (outermost south berth)
  boats.D = buildSportBoat(ctx, { L: 3.25, B: 1.26, seed: 4, stripe: 0x2f6f88, stripeHex: '#2f6f88', name: '太阳丸', home: { x: 3.9, z: 4.02, ry: 0 } });
  // Give boat D a mast + stern flag staff like a fishing boat
  {
    const g = boats.D;
    const hp = g.userData.hp;
    const mx = -0.58, my0 = 0.32, mastTop = 2.35;
    cyl(g, 0.035, 0.05, mastTop - my0, 8, toon(0xe6e9e2), mx, (my0 + mastTop) / 2, 0.33);
    cyl(g, 0.04, 0.043, 0.16, 8, toon(0xd94f45), mx, mastTop - 0.22, 0.33, { cast: false });
    const lm = toon(0xfff2c8, { emissive: 0xffd780, emissiveIntensity: 0.9 });
    sphere(g, 0.05, lm, mx, mastTop + 0.04, 0.33, { cast: false });
    sprite(g, 0xffe4a4, 0.55, mx, mastTop + 0.04, 0.33, 0.38);
    const wire = toon(0x5a6a70);
    tube(g, [V(mx, mastTop - 0.05, 0.33), V(1.4, hp.gunY(0.93) + 0.02, 0.2)], 0.01, wire, { seg: 4, rseg: 4, cast: false });
    tube(g, [V(mx, mastTop - 0.05, 0.33), V(-1.4, hp.gunY(0.08) + 0.02, 0.25)], 0.01, wire, { seg: 4, rseg: 4, cast: false });
    const fs = grp(g, -g.userData.L / 2 + 0.14, hp.gunY(0.05), -0.24);
    fs.rotation.z = 0.28;
    cyl(fs, 0.012, 0.016, 0.85, 5, toon(0x8a6a4a), 0, 0.42, 0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2, 4, 1), toon(0x3f7f88, { side: THREE.DoubleSide }));
    flag.position.set(-0.16, 0.72, 0); flag.castShadow = true; fs.add(flag);
    g.userData.flag = flag;
  }

  for (const k of Object.keys(boats)) {
    root.add(boats[k]);
    const b = boats[k];
    b.userData.name = k;
    ctx.boats[k] = {
      key: k, group: b, L: b.userData.L, B: b.userData.B, home: b.userData.home,
      bobPhase: k.charCodeAt(0) * 1.37, bobAmp: k === 'D' ? 0.012 : 0.02, type: b.userData.type,
      worldCleats: {},
    };
  }
  // precompute world cleat positions at berth
  for (const k of Object.keys(ctx.boats)) {
    const b = ctx.boats[k];
    for (const c of b.group.userData.cleats) {
      const p = c.pos.clone().applyAxisAngle(V(0, 1, 0), b.home.ry);
      p.x += b.home.x; p.z += b.home.z;
      b.worldCleats[c.key] = p;
    }
  }

  // ---------------- mooring ropes ----------------
  const ropeTex = T.texRope().clone(); ropeTex.needsUpdate = true; ropeTex.wrapS = ropeTex.wrapT = THREE.RepeatWrapping; ropeTex.repeat.set(6, 1);
  const ropeMat = toon(0xe07a4a, { map: ropeTex });
  const ropeMatDark = toon(0xa85c3c, { map: ropeTex });
  const ropeGroup = grp(root, 0, 0, 0);
  const bollardPos = {
    south: { '-3.0': V(-3.0, 1.4, 5.45), '-1.0': V(-1.0, 1.4, 5.45), '0.7': V(0.7, 1.4, 5.45), '2.5': V(2.5, 1.4, 5.45), '5.15': V(5.15, 1.4, 5.45) },
    west: { '-6.6': V(-4.45, 1.4, -6.6), '-2.9': V(-4.45, 1.4, -2.9), '1.35': V(-4.45, 1.4, 1.35), '2.9': V(-4.45, 1.4, 2.9) },
  };
  const addRope = (parent, cleat, bollard, sag = 0.16, radius = 0.028) => {
    const a = cleat.clone(), b = V(bollard.x, bollard.y + 0.3, bollard.z);
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const s = i / 10;
      pts.push(V(lerp(a.x, b.x, s), lerp(a.y, b.y, s) - Math.sin(s * Math.PI) * sag, lerp(a.z, b.z, s)));
    }
    tube(parent, pts, radius, ropeMat, { seg: 22, rseg: 6 });
    // wrap around bollard
    const w = torus(parent, 0.13, radius, ropeMat, bollard.x, bollard.y + 0.3, bollard.z, { rx: Math.PI / 2, tseg: 16, rseg: 5 });
  };
  // Boat A (west wall)
  addRope(ropeGroup, ctx.boats.A.worldCleats.bowR, bollardPos.west['-2.9'], 0.14);
  addRope(ropeGroup, ctx.boats.A.worldCleats.sternR, bollardPos.west['1.35'], 0.14);
  // Boat B
  addRope(ropeGroup, ctx.boats.B.worldCleats.bowR, bollardPos.west['-6.6'], 0.12);
  addRope(ropeGroup, ctx.boats.B.worldCleats.sternR, bollardPos.west['-2.9'], 0.18);
  // Boat C (south wall)
  addRope(ropeGroup, ctx.boats.C.worldCleats.bowR, bollardPos.south['0.7'], 0.12);
  addRope(ropeGroup, ctx.boats.C.worldCleats.sternR, bollardPos.south['-3.0'], 0.16);
  ctx.mooringStatic = ropeGroup;

  // Boat D ropes (only shown while docked at berth)
  const dRopes = grp(root, 0, 0, 0);
  addRope(dRopes, ctx.boats.D.worldCleats.bowR, bollardPos.south['5.15'], 0.12);
  addRope(dRopes, ctx.boats.D.worldCleats.sternR, bollardPos.south['2.5'], 0.14);
  ctx.boatDRopes = dRopes;

  return boats;
}
