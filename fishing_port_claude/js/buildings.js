// Harbor buildings with fully modelled, visible interiors: fishery cooperative warehouse
// (half-raised roller door) and the ferry waiting room (floor-to-ceiling glass).
import * as THREE from 'three';
import {
  toon, basic, glow, box, boxB, cyl, sphere, torus, tube, grp, groundRect, U, PAL, L, setLayer,
  mulberry32, clamp, lerp, smoothstep, TAU, sprite, canvasTex, glowTex,
} from './core.js';
import * as T from './tex.js';
import { quad } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const CN = '"Microsoft YaHei","SimHei","Yu Gothic","Noto Sans SC",sans-serif';
const JP = '"Yu Mincho","SimSun","MS Mincho","KaiTi",serif';

function texRollerShutter() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(808);
    ctx.fillStyle = '#c3d0cf'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      const g = ctx.createLinearGradient(0, y, 0, y + 22);
      g.addColorStop(0, '#dbe5e3'); g.addColorStop(0.4, '#b9c8c7'); g.addColorStop(0.62, '#8fa3a3'); g.addColorStop(0.72, '#d2dcdb'); g.addColorStop(1, '#a9b9b8');
      ctx.fillStyle = g; ctx.fillRect(0, y, w, 22);
    }
    for (let i = 0; i < 16; i++) {
      const x = rng() * w, len = 30 + rng() * 120;
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(150,90,52,0.5)'); g.addColorStop(1, 'rgba(150,90,52,0)');
      ctx.fillStyle = g; ctx.fillRect(x, rng() * h * 0.5, 3 + rng() * 6, len);
    }
    const r2 = mulberry32(809);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `rgba(${120 + r2() * 40},${140 + r2() * 30},${140 + r2() * 30},0.25)`;
      ctx.beginPath(); ctx.ellipse(r2() * w, r2() * h, 12 + r2() * 34, 6 + r2() * 12, r2() * 3, 0, 7); ctx.fill();
    }
  }, { wrap: THREE.RepeatWrapping });
}

function texSignPlate(text, { bg = '#f0ead8', fg = '#2f5d66', border = true, w = 384, h = 112, font = 62 } = {}) {
  return canvasTex(w, h, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (border) { ctx.strokeStyle = 'rgba(60,90,96,0.7)'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, w - 8, h - 8); }
    ctx.fillStyle = fg; ctx.font = `bold ${font}px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

function texGlassStreak() {
  return canvasTex(128, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(w * 0.15, 0); ctx.lineTo(w * 0.42, 0); ctx.lineTo(w * 0.05, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.moveTo(w * 0.58, 0); ctx.lineTo(w * 0.68, 0); ctx.lineTo(w * 0.3, h); ctx.lineTo(w * 0.2, h); ctx.closePath(); ctx.fill();
  });
}

// shared glass material factory
export function makeGlassMat(tint = 0xdcf1f4, opacity = 0.16) {
  return new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
}
export function addGlassPane(parent, w, h, mat, x, y, z, ry = 0) {
  const geo = new THREE.PlaneGeometry(w, h);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 5;
  m.layers.set(L.FX);
  parent.add(m);
  // diagonal light streak
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.3, h * 0.78), new THREE.MeshBasicMaterial({ map: texGlassStreak(), transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
  sg.position.set(x * 1 + Math.sin(ry) * 0.012, y, z + Math.cos(ry) * 0.012);
  sg.rotation.y = ry;
  sg.layers.set(L.FX); sg.renderOrder = 6;
  parent.add(sg);
  return m;
}

// light shaft material factory
export function makeShaftMat(color = 0xffdfa0, opacity = 0.55) {
  return new THREE.ShaderMaterial({
    uniforms: { uStrength: { value: 1 }, uColor: { value: new THREE.Color(color) }, uTime: U.time, uOpacity: { value: opacity } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uStrength; uniform vec3 uColor; uniform float uTime; uniform float uOpacity;
      void main(){
        float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
        float along = smoothstep(0.0, 0.06, vUv.y) * (1.0 - smoothstep(0.5, 1.0, vUv.y));
        float streak = 0.72 + 0.28 * sin(vUv.y * 46.0 + uTime * 0.6 + vUv.x * 11.0);
        float sparkle = 0.85 + 0.15 * sin(uTime * 2.1 + vUv.y * 90.0);
        float a = edge * along * streak * sparkle * uStrength * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

export function addShaft(parent, p0, dir, length, width, mat, strengthKey) {
  // p0: start (window), dir: unit travel direction
  const sg = new THREE.Group();
  sg.position.copy(p0);
  sg.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  for (let i = 0; i < 2; i++) {
    const g = new THREE.PlaneGeometry(width, length);
    g.translate(0, length / 2, 0);
    const m = new THREE.Mesh(g, mat);
    m.rotation.y = i === 0 ? 0 : Math.PI / 2;
    m.layers.set(L.FX);
    m.renderOrder = 4;
    sg.add(m);
  }
  sg.layers.set(L.FX);
  parent.add(sg);
  return sg;
}

// ============================================================ warehouse
export function buildWarehouse(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  ctx.shaftMats = ctx.shaftMats || [];
  const X0 = -11.8, X1 = -8.6, Z0 = 1.4, Z1 = 7.4, FLOOR = 1.4, H = 3.6, TOP = FLOOR + H; // 5.0
  const CX = (X0 + X1) / 2; // -10.2
  const wallTex = T.texPlaster([224, 226, 214], 311, 0.85);
  const wallMat = toon(0xffffff, { map: wallTex });
  const wallLow = toon(0xb7c4bf, { map: T.texPlaster([190, 204, 198], 312, 0.5) });
  const innerMat = toon(0xffffff, { map: T.texPlaster([238, 232, 214], 313, 0.35) });
  const roofMat = toon(0xffffff, { map: T.texCorrugated([92, 122, 130], 0.65, 14) });
  const trimMat = toon(0x3a5a62);
  const darkWood = toon(0x6c5540);

  // ---- floors ----
  box(g, X1 - X0, 0.03, Z1 - Z0, toon(0xaebfbc), CX, FLOOR + 0.012, (Z0 + Z1) / 2, { cast: false });

  // ---- exterior walls (boxes) ----
  const th = 0.16;
  // west wall
  box(g, th, H, Z1 - Z0, wallMat, X0 + th / 2, FLOOR + H / 2, (Z0 + Z1) / 2);
  // north wall z=Z0
  box(g, X1 - X0, H, th, wallMat, CX, FLOOR + H / 2, Z0 + th / 2);
  // south wall z=Z1
  box(g, X1 - X0, H, th, wallMat, CX, FLOOR + H / 2, Z1 - th / 2);
  // wainscot band outside (south & east seen)
  box(g, 0.03, 1.0, Z1 - Z0, wallLow, X0 - 0.012, FLOOR + 0.5, (Z0 + Z1) / 2, { cast: false });
  box(g, X1 - X0, 1.0, 0.03, wallLow, CX, FLOOR + 0.5, Z1 + 0.005, { cast: false });
  // east wall pieces around door opening z∈[2.95,5.85], door top y=4.0
  const DZ0 = 2.95, DZ1 = 5.85, DTOP = 4.0;
  box(g, th, H, DZ0 - Z0, wallMat, X1 - th / 2, FLOOR + H / 2, (Z0 + DZ0) / 2);
  box(g, th, H, Z1 - DZ1, wallMat, X1 - th / 2, FLOOR + H / 2, (DZ1 + Z1) / 2);
  box(g, th, TOP - DTOP, DZ1 - DZ0, wallMat, X1 - th / 2, (DTOP + TOP) / 2, (DZ0 + DZ1) / 2);
  // wainscot outside east (piers only)
  box(g, 0.03, 1.0, DZ0 - Z0, wallLow, X1 + 0.005, FLOOR + 0.5, (Z0 + DZ0) / 2, { cast: false });
  box(g, 0.03, 1.0, Z1 - DZ1, wallLow, X1 + 0.005, FLOOR + 0.5, (DZ1 + Z1) / 2, { cast: false });

  // ---- gable triangles (north & south ends) + roof ----
  {
    const tri = new THREE.Shape();
    tri.moveTo(-(X1 - X0) / 2, 0); tri.lineTo((X1 - X0) / 2, 0); tri.lineTo(0, 0.95); tri.closePath();
    for (const [zz, ry] of [[Z0 + 0.02, 0], [Z1 - 0.18, 0]]) {
      const geo = new THREE.ExtrudeGeometry(tri, { depth: 0.16, bevelEnabled: false });
      const m = new THREE.Mesh(geo, wallMat);
      m.position.set(CX, TOP, zz); m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    // roof slopes (ridge along z at x=CX, y=TOP+0.95)
    const over = 0.3, half = (X1 - X0) / 2, rise = 0.95;
    const ang = Math.atan2(rise, half);
    const run = half + over;
    const slopeLen = Math.hypot(run, rise * run / half);
    for (const s of [-1, 1]) {
      const slab = box(g, slopeLen, 0.09, (Z1 - Z0) + over * 2, roofMat, CX + s * run / 2, TOP + rise - (rise * run / half) / 2 + 0.1, (Z0 + Z1) / 2, { rz: -s * ang });
    }
    // ridge cap
    box(g, 0.16, 0.09, (Z1 - Z0) + over * 2 + 0.04, toon(0x4a6a72), CX, TOP + rise + 0.13, (Z0 + Z1) / 2);
    // rafters inside (visible through door)
    for (const zz of [2.2, 3.3, 4.4, 5.5, 6.6]) {
      for (const s of [-1, 1]) {
        box(g, slopeLen - 0.3, 0.07, 0.08, darkWood, CX + s * run / 2, TOP + rise - (rise * run / half) / 2 - 0.02, zz, { rz: -s * ang, cast: false });
      }
    }
    box(g, 0.1, 0.12, Z1 - Z0 - 0.3, darkWood, CX, TOP + rise - 0.08, (Z0 + Z1) / 2, { cast: false });
  }

  // ---- interior wall skins (lighter plaster, clearly visible inside) ----
  // west inner face x=X0+th
  quad(g, [[X0 + th + 0.005, FLOOR, Z1], [X0 + th + 0.005, FLOOR, Z0], [X0 + th + 0.005, TOP, Z0], [X0 + th + 0.005, TOP, Z1]],
    [[0, 0], [Z1 - Z0, 0], [Z1 - Z0, H], [0, H]], innerMat, { normal: [1, 0, 0], recv: true });
  // north inner face z=Z0+th
  quad(g, [[X0, FLOOR, Z0 + th + 0.005], [X1, FLOOR, Z0 + th + 0.005], [X1, TOP, Z0 + th + 0.005], [X0, TOP, Z0 + th + 0.005]],
    [[0, 0], [X1 - X0, 0], [X1 - X0, H], [0, H]], innerMat, { normal: [0, 0, 1], recv: true });
  // south inner face z=Z1-th
  quad(g, [[X1, FLOOR, Z1 - th - 0.005], [X0, FLOOR, Z1 - th - 0.005], [X0, TOP, Z1 - th - 0.005], [X1, TOP, Z1 - th - 0.005]],
    [[0, 0], [X1 - X0, 0], [X1 - X0, H], [0, H]], innerMat, { normal: [0, 0, -1], recv: true });
  // east inner lintel face
  quad(g, [[X1 - th - 0.005, DTOP, DZ0], [X1 - th - 0.005, DTOP, DZ1], [X1 - th - 0.005, TOP, DZ1], [X1 - th - 0.005, TOP, DZ0]],
    [[0, 0], [DZ1 - DZ0, 0], [DZ1 - DZ0, TOP - DTOP], [0, TOP - DTOP]], innerMat, { normal: [-1, 0, 0], recv: true });

  // ---- roller door ----
  const shTex = texRollerShutter(); shTex.repeat.set(1, 0.42);
  const shutter = box(g, 0.05, 0.98, DZ1 - DZ0 - 0.08, toon(0xffffff, { map: shTex }), X1 - 0.07, DTOP - 0.49, (DZ0 + DZ1) / 2);
  box(g, 0.07, 0.06, DZ1 - DZ0 - 0.06, toon(0x4c646c), X1 - 0.07, DTOP - 1.0, (DZ0 + DZ1) / 2);
  // door frame
  for (const zz of [DZ0, DZ1]) box(g, 0.2, DTOP - FLOOR + 0.06, 0.09, trimMat, X1 - 0.02, (FLOOR + DTOP) / 2, zz);
  box(g, 0.22, 0.14, DZ1 - DZ0 + 0.2, trimMat, X1 - 0.01, DTOP + 0.05, (DZ0 + DZ1) / 2);
  // roller housing box above door (outside)
  box(g, 0.26, 0.24, DZ1 - DZ0 + 0.1, toon(0x8fa3a3), X1 + 0.1, DTOP + 0.2, (DZ0 + DZ1) / 2);
  // handle on shutter bottom
  box(g, 0.03, 0.04, 0.36, toon(0x2e464e), X1 - 0.04, DTOP - 0.96, (DZ0 + DZ1) / 2);

  // ---- high windows on the east lintel (bright panes + frames) ----
  const panes = [3.45, 4.4, 5.35];
  ctx.shaftMats = ctx.shaftMats || [];
  for (const zz of panes) {
    const ww = 0.72, wy = 4.52, wh = 0.42;
    // exterior frame
    box(g, 0.05, wh + 0.1, ww + 0.1, trimMat, X1 + 0.005, wy, zz);
    const glowMat = basic(0xf2fbff);
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), glowMat);
    p1.position.set(X1 + 0.036, wy, zz); p1.rotation.y = Math.PI / 2; g.add(p1);
    // muntin cross
    box(g, 0.03, wh, 0.03, trimMat, X1 + 0.04, wy, zz, { cast: false });
    // interior frame
    box(g, 0.04, wh + 0.1, ww + 0.1, trimMat, X1 - th - 0.005, wy, zz);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), basic(0xfff8e6));
    p2.position.set(X1 - th - 0.03, wy, zz); p2.rotation.y = -Math.PI / 2; g.add(p2);
  }
  // small window on the south wall (exterior detail)
  {
    const sMat = makeGlassMat(0xcfe6ec, 0.55);
    box(g, 0.86, 0.62, 0.05, trimMat, -9.7, 3.55, Z1 + 0.005);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.5), sMat);
    w.position.set(-9.7, 3.55, Z1 + 0.035); w.layers.set(L.FX); g.add(w);
    box(g, 0.03, 0.5, 0.02, trimMat, -9.7, 3.55, Z1 + 0.04, { cast: false });
  }
  // sign plate above door outside
  {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), toon(0xffffff, { map: texSignPlate('漁協倉庫', { font: 68, w: 420, h: 110 }) }));
    plate.position.set(X1 + 0.045, 4.82, 4.4); plate.rotation.y = Math.PI / 2; g.add(plate);
  }
  // drain pipe on south-east corner
  cyl(g, 0.05, 0.05, H + 0.2, 8, toon(0x7f959a), X1 + 0.09, FLOOR + H / 2, Z1 - 0.12);
  cyl(g, 0.05, 0.05, 0.5, 8, toon(0x7f959a), X1 + 0.09, FLOOR + 0.25, Z1 - 0.12, { rz: 0.5 });

  // ---- interior props ----
  // fish crate stacks at the back
  const crateSide = toon(0xffffff, { map: T.texCrate() });
  const crateTop = toon(0xeef1ec);
  const crateMats = [crateSide, crateSide, crateTop, crateTop, crateSide, crateSide];
  const basketSide = toon(0xffffff, { map: T.texBasket() });
  const basketMats = [basketSide, basketSide, toon(0x2a5580), toon(0x2a5580), basketSide, basketSide];
  const rng = mulberry32(910);
  const crateAt = (x, yBase, z, ry = 0, blue = false) => {
    const w = blue ? 0.56 : 0.64, h = blue ? 0.3 : 0.28, d = blue ? 0.4 : 0.44;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), blue ? basketMats : crateMats);
    m.position.set(x, yBase + h / 2, z); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };
  // stack A (back-left corner) 4 high
  for (let i = 0; i < 4; i++) crateAt(-11.32 + (rng() - 0.5) * 0.04, FLOOR + 0.03 + i * 0.285, 2.25 + (rng() - 0.5) * 0.04, 0.05 + rng() * 0.15, false);
  for (let i = 0; i < 3; i++) crateAt(-11.3 + (rng() - 0.5) * 0.04, FLOOR + 0.03 + i * 0.285, 2.72 + (rng() - 0.5) * 0.04, -0.06 + rng() * 0.12, false);
  for (let i = 0; i < 2; i++) crateAt(-10.62 + (rng() - 0.5) * 0.05, FLOOR + 0.03 + i * 0.3, 2.35 + (rng() - 0.5) * 0.05, 0.3 + rng() * 0.2, true);
  // stack B near back-left mid (blue baskets)
  for (let i = 0; i < 3; i++) crateAt(-11.28, FLOOR + 0.03 + i * 0.3, 6.55, 0.1 * i, true);
  for (let i = 0; i < 2; i++) crateAt(-11.28, FLOOR + 0.03 + i * 0.285, 6.08, -0.08, false);
  // a stack near door edge right side (visible in silhouette)
  for (let i = 0; i < 2; i++) crateAt(-9.15, FLOOR + 0.03 + i * 0.285, 6.78, 0.2 - i * 0.15, false);
  crateAt(-9.72, FLOOR + 0.03, 6.85, 0.5, true);

  // chest freezer near back wall
  {
    const fg = grp(g, -11.15, FLOOR + 0.03, 5.35);
    box(fg, 0.72, 0.82, 1.05, toon(0xe9efec), 0, 0.41, 0);
    box(fg, 0.76, 0.08, 1.09, toon(0xcfd9d6), 0, 0.86, 0);
    box(fg, 0.02, 0.05, 0.5, toon(0x7f9296), 0.38, 0.7, 0);
    box(fg, 0.74, 0.16, 0.04, toon(0x5d8d96), 0, 0.42, -0.54);
    // small poster on side
    box(fg, 0.02, 0.2, 0.3, toon(0xe8b84a), 0.37, 0.5, -0.2, { cast: false });
  }

  // platform scale (磅秤)
  {
    const sg = grp(g, -9.95, FLOOR + 0.03, 3.2, 0.15);
    box(sg, 0.52, 0.08, 0.68, toon(0x54727b), 0, 0.04, 0);
    box(sg, 0.48, 0.03, 0.64, toon(0xb9c6c4), 0, 0.095, 0);
    cyl(sg, 0.035, 0.035, 0.72, 8, toon(0x54727b), 0.22, 0.44, -0.26);
    // dial head
    const dial = grp(sg, 0.22, 0.86, -0.26);
    cyl(dial, 0.16, 0.16, 0.07, 18, toon(0x54727b), 0, 0, 0, { rx: Math.PI / 2 });
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.135, 18), basic(0xf4f2e4));
    face.position.z = 0.041; dial.add(face);
    const needle = box(dial, 0.012, 0.12, 0.008, toon(0xd94f45), 0, 0.045, 0.05, { rz: -0.5, cast: false });
    torus(dial, 0.15, 0.018, toon(0x3e5a62), 0, 0, 0.035, { rseg: 6, tseg: 20, cast: false });
    // hanging weight pan
    box(sg, 0.3, 0.03, 0.3, toon(0x8fa2a2), -0.22, 0.42, 0.15);
    for (const [ax, az] of [[-0.1, 0.07], [0.1, 0.07], [-0.1, 0.23], [0.1, 0.23]]) cyl(sg, 0.008, 0.008, 0.33, 4, toon(0x6d8286), -0.22 + ax, 0.59, 0.15 + az, { cast: false });
  }

  // wall hooks & rain boots on the back wall
  const bootTeal = toon(0x2f5f6a);
  const bootYellow = toon(0xd9b53f);
  const bootGreen = toon(0x4f7a52);
  const addBoot = (x, y, z, mat, flip = 1) => {
    const bg = grp(g, x, y, z, Math.PI / 2); // rotate so boot faces +X (into room)
    // leg
    cyl(bg, 0.062, 0.07, 0.3, 10, mat, 0, -0.15, 0);
    // foot
    const foot = sphere(bg, 0.085, mat, 0, -0.33, 0.07 * flip, { ws: 10, hs: 7, sx: 0.9, sy: 0.72, sz: 1.7 });
    // sole rim
    box(bg, 0.17, 0.025, 0.3, toon(0x2c3a3e), 0, -0.39, 0.08 * flip);
    // hanging loop
    torus(bg, 0.03, 0.008, toon(0x9a8c6a), 0, 0.02, 0, { cast: false });
    return bg;
  };
  // hooks
  for (const hz of [4.35, 4.62, 4.9, 5.16]) {
    cyl(g, 0.012, 0.012, 0.12, 5, toon(0x3a4a50), X0 + th + 0.06, 3.62, hz, { rz: Math.PI / 2 - 0.4, cast: false });
    sphere(g, 0.02, toon(0x3a4a50), X0 + th + 0.115, 3.64, hz, { cast: false, ws: 6, hs: 5 });
  }
  addBoot(X0 + th + 0.1, 3.5, 4.42, bootTeal, 1);
  addBoot(X0 + th + 0.1, 3.5, 4.58, bootTeal, 1);
  addBoot(X0 + th + 0.1, 3.5, 4.86, bootYellow, 1);
  addBoot(X0 + th + 0.1, 3.5, 5.02, bootYellow, 1);
  addBoot(X0 + th + 0.1, 3.5, 5.3, bootGreen, 1);

  // blackboard on back wall
  {
    const bb = grp(g, X0 + th + 0.03, 2.45, 3.55);
    box(bb, 0.05, 0.86, 1.34, toon(0x8a6a4a), 0, 0, 0);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.78), toon(0xffffff, { map: T.texBlackboard() }));
    face.position.set(0.03, 0, 0); face.rotation.y = Math.PI / 2; bb.add(face);
    box(bb, 0.09, 0.03, 1.2, toon(0x8a6a4a), 0.04, -0.45, 0, { cast: false });
    // chalk & eraser
    cyl(bb, 0.008, 0.008, 0.09, 5, basic(0xf2f2ea), 0.05, -0.42, 0.3, { rz: Math.PI / 2, cast: false });
    box(bb, 0.05, 0.03, 0.12, toon(0x4a5a60), 0.04, -0.425, -0.25, { cast: false });
    // small notices pinned next to it
    const notice = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), toon(0xffffff, { map: T.texPoster(2) }));
    notice.position.set(0.032, 2.55, 4.65); notice.rotation.y = Math.PI / 2; g.add(notice);
  }

  // hanging bare bulb in the warehouse
  {
    const bg = grp(g, -10.0, TOP + 0.78, 4.4);
    cyl(bg, 0.008, 0.008, 0.9, 4, toon(0x2f3d42), 0, 0.45, 0, { cast: false });
    cyl(bg, 0.03, 0.045, 0.08, 8, toon(0x3f4d52), 0, 0.02, 0, { cast: false });
    const bulbMat = toon(0xfff3c8, { emissive: 0xffd98a, emissiveIntensity: 1.1 });
    sphere(bg, 0.06, bulbMat, 0, -0.05, 0, { cast: false });
    sprite(bg, 0xffe4a8, 1.1, 0, -0.05, 0, 0.45);
    ctx.shaftMats.push({ mat: null, kind: 'bulb', light: bg });
  }

  // scattered ice cubes & meltwater on the floor
  const iceMat = toon(0xd9f4f7, { emissive: 0x8fd0da, emissiveIntensity: 0.25, transparent: true, opacity: 0.92 });
  const iceRng = mulberry32(918);
  for (let i = 0; i < 22; i++) {
    const s = 0.045 + iceRng() * 0.05;
    const m = box(g, s, s * 0.8, s, iceMat, -10.7 + iceRng() * 1.7, FLOOR + 0.03 + s * 0.4, 3.6 + iceRng() * 2.6, { ry: iceRng() * 3, rx: iceRng() * 0.5, cast: false });
    m.receiveShadow = false;
  }

  // ---- light shafts from high windows + floor glow patches + ceiling caustics ----
  const dir = U.sunDir.value.clone().negate().normalize();
  ctx.shafts = ctx.shafts || [];
  for (const zz of panes) {
    const mat = makeShaftMat(0xffdf9e, 0.95);
    ctx.shaftMats.push({ mat, kind: 'warehouse' });
    const p0 = V(X1 - th - 0.06, 4.52, zz);
    addShaft(g, p0, dir, 4.45, 0.62, mat, 'warehouse');
    ctx.shafts.push(mat);
    // floor glow patch where the beam lands
    const floorY = FLOOR + 0.035;
    const tHit = (4.52 - floorY) / -dir.y;
    const hx = p0.x + dir.x * tHit, hz = p0.z + dir.z * tHit;
    const glowCanvas = canvasTex(128, 128, (ctx2, w, h) => {
      const gr = ctx2.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,225,150,0.85)'); gr.addColorStop(0.5, 'rgba(255,214,130,0.4)'); gr.addColorStop(1, 'rgba(255,210,120,0)');
      ctx2.fillStyle = gr; ctx2.fillRect(0, 0, w, h);
    });
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.55), new THREE.MeshBasicMaterial({ map: glowCanvas, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    fp.rotation.x = -Math.PI / 2; fp.rotation.z = -0.45;
    fp.position.set(hx, floorY, hz);
    fp.layers.set(L.FX); g.add(fp);
    ctx.shaftGlows = ctx.shaftGlows || []; ctx.shaftGlows.push(fp.material);
  }

  // ceiling caustics shimmering on the roof underside
  {
    const cTex = T.texCaustics().clone(); cTex.needsUpdate = true; cTex.wrapS = cTex.wrapT = THREE.RepeatWrapping; cTex.repeat.set(1.4, 2.2);
    ctx.causticTex = cTex;
    const cMat = new THREE.MeshBasicMaterial({ map: cTex, color: 0x9fe6e0, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    ctx.causticMats = ctx.causticMats || []; ctx.causticMats.push(cMat);
    const ang = Math.atan2(0.95, 1.6);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 5.0), cMat);
      p.position.set(CX + s * 0.78, TOP + 0.95 - (0.95 * 0.98 / 1.6) / 2 - 0.12, 4.4);
      p.rotation.set(Math.PI / 2, 0, 0);
      p.rotation.z = 0; p.rotation.y = 0;
      p.rotation.set(-Math.PI / 2, 0, s * (Math.PI / 2 - ang));
      // simpler: rotate around z axis to match slope, facing down
      p.rotation.set(Math.PI / 2, 0, 0);
      p.rotation.order = 'ZXY';
      p.rotation.z = s * ang;
      p.rotation.x = Math.PI / 2;
      p.layers.set(L.FX);
      g.add(p);
    }
    // shimmer on the upper back wall
    const wallP = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.15), cMat);
    wallP.position.set(X0 + th + 0.025, 3.75, 4.35);
    wallP.rotation.y = Math.PI / 2;
    wallP.layers.set(L.FX);
    g.add(wallP);
  }

  // puddle / wet meltwater floor patch inside (registered for the puddle shader)
  ctx.puddleSpecs = ctx.puddleSpecs || [];
  ctx.puddleSpecs.push({ x: -9.85, z: 4.75, rx: 0.75, rz: 0.45, y: FLOOR + 0.04, seed: 31 });
  ctx.puddleSpecs.push({ x: -10.65, z: 3.0, rx: 0.5, rz: 0.32, y: FLOOR + 0.04, seed: 32 });

  // small sign "OPEN"-ish inside, hanging from beam
  box(g, 0.5, 0.04, 0.04, darkWood, -9.6, 4.1, 4.4, { cast: false });
  return g;
}

// ============================================================ waiting room
export function buildWaitingRoom(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const X0 = 0.6, X1 = 5.2, Z0 = 9.6, Z1 = 11.85, FLOOR = 1.4, H = 2.9, TOP = FLOOR + H; // 4.3
  const CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
  const wallExt = toon(0xffffff, { map: T.texPlaster([232, 226, 210], 321, 0.7) });
  const wallIn = toon(0xf8f2e3);
  const frame = toon(0x3e6a72);
  const frameLight = toon(0xe9e4d2);
  const roofMat = toon(0xffffff, { map: T.texCorrugated([92, 130, 132], 0.35, 19) });
  const woodMat = toon(0xffffff, { map: T.texWood([184, 146, 98], [128, 96, 62], 325, 5) });
  const darkWood = toon(0x7a5c40);
  const th = 0.14;

  // interior floor (wood)
  groundRect(g, X0 + 0.08, X1 - 0.08, Z0 + 0.08, Z1 - 0.06, FLOOR + 0.02, woodMat);

  // walls: back (north z=Z0), east (x=X1), west (x=X0)
  box(g, X1 - X0, H, th, wallExt, CX, FLOOR + H / 2, Z0 + th / 2);
  box(g, th, H, Z1 - Z0, wallExt, X0 + th / 2, FLOOR + H / 2, CZ);
  box(g, th, H, Z1 - Z0, wallExt, X1 - th / 2, FLOOR + H / 2, CZ);
  // window in east wall
  {
    const wz = 10.7, wy = 2.75, ww = 1.25, wh = 1.0;
    // exterior frame + glass both sides facade detail
    box(g, 0.05, wh + 0.14, ww + 0.14, frame, X1 + 0.01, wy, wz);
    const gm = makeGlassMat(0xd2ebef, 0.3);
    addGlassPane(g, ww, wh, gm, X1 + 0.02, wy, wz, Math.PI / 2);
    // mullions
    box(g, 0.03, wh, 0.035, frame, X1 + 0.03, wy, wz, { cast: false });
    box(g, 0.03, 0.035, ww, frame, X1 + 0.03, wy, wz, { cast: false });
    // interior side frame
    box(g, 0.04, wh + 0.1, ww + 0.1, frame, X1 - th - 0.005, wy, wz);
  }
  // interior wall skins
  quad(g, [[X0, FLOOR, Z0 + th + 0.006], [X1, FLOOR, Z0 + th + 0.006], [X1, TOP, Z0 + th + 0.006], [X0, TOP, Z0 + th + 0.006]],
    [[0, 0], [X1 - X0, 0], [X1 - X0, H], [0, H]], wallIn, { normal: [0, 0, 1], recv: true });
  quad(g, [[X0 + th + 0.006, FLOOR, Z1], [X0 + th + 0.006, FLOOR, Z0], [X0 + th + 0.006, TOP, Z0], [X0 + th + 0.006, TOP, Z1]],
    [[0, 0], [Z1 - Z0, 0], [Z1 - Z0, H], [0, H]], wallIn, { normal: [1, 0, 0], recv: true });
  quad(g, [[X1 - th - 0.006, FLOOR, Z0], [X1 - th - 0.006, FLOOR, Z1], [X1 - th - 0.006, TOP, Z1], [X1 - th - 0.006, TOP, Z0]],
    [[0, 0], [Z1 - Z0, 0], [Z1 - Z0, H], [0, H]], wallIn, { normal: [-1, 0, 0], recv: true });
  // ceiling panel
  groundRect(g, X0, X1, Z0, Z1, TOP - 0.02, toon(0xece5d2), { recv: false }).rotation.x = Math.PI;

  // ---- front: floor-to-ceiling glass wall at z=Z1 ----
  const glassMat = makeGlassMat(0xdff2f4, 0.15);
  // low sill/base
  box(g, X1 - X0, 0.24, 0.16, toon(0xc6d2ce), CX, FLOOR + 0.12, Z1 - 0.08);
  // posts & mullions
  const postXs = [X0 + 0.07, 1.72, 2.86, 4.02, X1 - 0.07];
  for (const px of postXs) box(g, 0.11, TOP - FLOOR, 0.14, frame, px, FLOOR + (TOP - FLOOR) / 2, Z1 - 0.07);
  // top beam / fascia
  box(g, X1 - X0 + 0.16, 0.36, 0.2, frame, CX, TOP - 0.05, Z1 - 0.06);
  // glass panes between posts
  const paneY0 = FLOOR + 0.24, paneY1 = TOP - 0.23;
  for (let i = 0; i < postXs.length - 1; i++) {
    const xa = postXs[i] + 0.055, xb = postXs[i + 1] - 0.055;
    const w = xb - xa, cx = (xa + xb) / 2, hh = paneY1 - paneY0, cy = (paneY0 + paneY1) / 2;
    addGlassPane(g, w, hh, glassMat, cx, cy, Z1 - 0.07, 0);
    // transom bar
    box(g, w, 0.055, 0.08, frame, cx, paneY1 - 0.02, Z1 - 0.07, { cast: false });
    // door: third panel gets a vertical handle & kick plate
    if (i === 2) {
      box(g, 0.035, 0.5, 0.05, toon(0xd6d2c0), xa + 0.14, FLOOR + 1.25, Z1 - 0.02);
      box(g, w, 0.3, 0.02, toon(0xb7c6c6), cx, paneY0 + 0.16, Z1 - 0.06, { cast: false });
      // small "押" sticker
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), toon(0xffffff, { map: texSignPlate('押', { bg: '#3f8d93', fg: '#f4f0e0', border: false, w: 128, h: 128, font: 84 }) }));
      st.position.set(cx, cy + 0.35, Z1 - 0.058); g.add(st);
    }
  }
  // sign above glass outside
  {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.34), toon(0xffffff, { map: texSignPlate('候 船 室', { font: 66, w: 420, h: 106 }) }));
    plate.position.set(CX, TOP - 0.05, Z1 + 0.06); g.add(plate);
  }
  // small lamp above sign
  {
    const lg = grp(g, CX, TOP + 0.08, Z1 + 0.22);
    box(lg, 0.7, 0.04, 0.18, toon(0x35545c), 0, 0.02, 0);
    const bulb = sphere(lg, 0.05, toon(0xfff0c4, { emissive: 0xffd780, emissiveIntensity: 1.0 }), 0, -0.03, 0, { cast: false });
    sprite(lg, 0xffe4a4, 0.6, 0, -0.02, 0, 0.4);
  }

  // ---- roof: low gable, ridge along x ----
  {
    const half = (Z1 - Z0) / 2, rise = 0.62, over = 0.3;
    const ang = Math.atan2(rise, half);
    const run = half + over, slabLen = Math.hypot(run, rise * run / half);
    for (const s of [-1, 1]) {
      box(g, (X1 - X0) + over * 2, 0.08, slabLen, roofMat, CX, TOP + rise - (rise * run / half) / 2 + 0.09, CZ + s * run / 2, { rx: s * ang });
    }
    box(g, (X1 - X0) + over * 2 + 0.04, 0.09, 0.15, toon(0x46666e), CX, TOP + rise + 0.12, CZ);
    // gable triangles at x ends
    const tri = new THREE.Shape();
    tri.moveTo(-half, 0); tri.lineTo(half, 0); tri.lineTo(0, rise); tri.closePath();
    for (const xx of [X0 + 0.02, X1 - 0.16]) {
      const geo = new THREE.ExtrudeGeometry(tri, { depth: 0.14, bevelEnabled: false });
      const m = new THREE.Mesh(geo, wallExt);
      m.rotation.y = Math.PI / 2; m.position.set(xx, TOP, CZ);
      m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
  }

  // ---- interior furniture ----
  // wooden bench against the back wall
  {
    const bg = grp(g, 2.45, FLOOR + 0.02, 10.12);
    // seat slats
    for (let i = 0; i < 3; i++) box(bg, 2.3, 0.045, 0.11, woodMat, 0, 0.44, 0.06 + i * 0.135);
    // back slats
    for (let i = 0; i < 3; i++) box(bg, 2.3, 0.1, 0.04, woodMat, 0, 0.62 + i * 0.16, -0.13, { rx: -0.12 });
    // frame & legs (iron)
    const legMat = toon(0x344c54);
    for (const sx of [-1.05, 0, 1.05]) {
      box(bg, 0.05, 0.44, 0.05, legMat, sx, 0.22, 0.36);
      box(bg, 0.05, 0.86, 0.05, legMat, sx, 0.43, -0.13, { rx: -0.1 });
      box(bg, 0.05, 0.05, 0.46, legMat, sx, 0.42, 0.13);
    }
    // thermos & enamel mugs on the bench
    const th = grp(bg, -0.82, 0.465, 0.28);
    cyl(th, 0.058, 0.062, 0.24, 12, toon(0xd96a4a), 0, 0.12, 0);
    cyl(th, 0.05, 0.058, 0.07, 12, toon(0xf1ead8), 0, 0.27, 0);
    cyl(th, 0.04, 0.045, 0.05, 12, toon(0xbfc9c8), 0, 0.325, 0);
    torus(th, 0.06, 0.01, toon(0x3d5a62), 0.04, 0.2, 0, { arc: Math.PI, rz: -Math.PI / 2, cast: false });
    const mug = (mx, col = 0xf3f1e6, rim = 0x3f7ea0) => {
      const mg = grp(bg, mx, 0.465, 0.3);
      cyl(mg, 0.05, 0.043, 0.085, 12, toon(col), 0, 0.042, 0);
      torus(mg, 0.05, 0.007, toon(rim), 0, 0.085, 0, { rx: Math.PI / 2, cast: false });
      torus(mg, 0.03, 0.008, toon(col), 0.055, 0.045, 0, { arc: Math.PI * 1.1, rz: -Math.PI / 2, cast: false });
      // tea surface
      cyl(mg, 0.042, 0.042, 0.005, 12, toon(0xb88a4e), 0, 0.075, 0, { cast: false });
    };
    mug(-0.62); mug(-0.46, 0xf3f1e6, 0x3f7ea0); mug(0.55, 0xd9e6e2, 0xc05a3c);

    // second small bench facing the glass? keep simple: a small stool near window
  }

  // timetable & posters on the back wall
  {
    const tt = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.12), toon(0xffffff, { map: T.texTimetable() }));
    tt.position.set(1.55, 2.75, Z0 + th + 0.02); tt.receiveShadow = true; g.add(tt);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.5), toon(0xffffff, { map: T.texPoster(0) }));
    p2.position.set(4.62, 2.9, Z0 + th + 0.02); g.add(p2);
    const p3 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), toon(0xffffff, { map: T.texTicket() }));
    p3.position.set(3.55, 2.45, Z0 + th + 0.02); g.add(p3);
    // small shelf with pamphlets on left wall
    box(g, 0.16, 0.04, 0.9, woodMat, X0 + th + 0.1, 2.35, 10.6);
    for (let i = 0; i < 5; i++) box(g, 0.14, 0.16, 0.05, toon([0xe9e4cf, 0xbfd6d4, 0xe8c082][i % 3]), X0 + th + 0.1, 2.45, 10.25 + i * 0.14, { rz: 0.1 });
  }

  // old radio on a small side table (right side)
  {
    const tg = grp(g, 4.08, FLOOR + 0.02, 10.1, -0.25);
    // table
    box(tg, 0.56, 0.04, 0.42, woodMat, 0, 0.56, 0);
    for (const [lx, lz] of [[-0.24, -0.16], [0.24, -0.16], [-0.24, 0.16], [0.24, 0.16]]) cyl(tg, 0.018, 0.018, 0.56, 6, darkWood, lx, 0.28, lz);
    // radio
    const rd = grp(tg, 0, 0.58, 0, -0.25);
    box(rd, 0.36, 0.22, 0.13, toon(0x8a6242), 0, 0.11, 0);
    box(rd, 0.38, 0.025, 0.15, darkWood, 0, 0.225, 0);
    // speaker grille
    cyl(rd, 0.072, 0.072, 0.012, 16, toon(0x5c4630), -0.085, 0.11, 0.068, { rx: Math.PI / 2 });
    for (let i = -2; i <= 2; i++) box(rd, 0.12, 0.008, 0.01, toon(0x3d2f22), -0.085, 0.11 + i * 0.022, 0.078, { cast: false });
    // dial window glowing warm
    const dialMat = basic(0xffe2a0);
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.06), dialMat);
    dial.position.set(0.09, 0.155, 0.068); rd.add(dial);
    box(rd, 0.13, 0.012, 0.02, toon(0x4a3828), 0.09, 0.155, 0.07, { rz: 0.0, cast: false });
    const ndl = box(rd, 0.008, 0.045, 0.008, toon(0xd94f45), 0.1, 0.155, 0.075, { rz: 0.4, cast: false });
    // knobs
    for (const kx of [0.06, 0.12]) cyl(rd, 0.022, 0.022, 0.03, 10, toon(0x3c2d20), kx, 0.06, 0.075, { rx: Math.PI / 2 });
    // antenna
    cyl(rd, 0.004, 0.004, 0.42, 4, toon(0xb9c2c2), 0.14, 0.38, -0.03, { rz: -0.35, cast: false });
    // glow sprite
    sprite(rd, 0xffdf9a, 0.45, 0.09, 0.155, 0.1, 0.35);
    ctx.radioDial = dialMat;
  }

  // potted pothos in the corner near the glass
  {
    const pg = grp(g, 0.98, FLOOR + 0.02, 11.42);
    // wooden stand
    box(pg, 0.36, 0.05, 0.36, woodMat, 0, 0.42, 0);
    for (const [lx, lz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) cyl(pg, 0.018, 0.018, 0.42, 6, darkWood, lx, 0.21, lz);
    // pot
    cyl(pg, 0.17, 0.13, 0.26, 14, toon(0xe8dfc8), 0, 0.58, 0);
    cyl(pg, 0.155, 0.155, 0.02, 14, toon(0x5a4636), 0, 0.71, 0, { cast: false });
    torus(pg, 0.17, 0.018, toon(0xd2c5a8), 0, 0.71, 0, { rx: Math.PI / 2, cast: false });
    // vines & heart leaves
    const rngP = mulberry32(333);
    const leafMats = [toon(0x4fa85e), toon(0x69bd72), toon(0x3d9158)];
    const leafGeo = new THREE.SphereGeometry(1, 7, 5);
    const vinePts = [
      [0.02, 0.78, 0, 0.2, 0.9, 0.05], [-0.12, 0.8, 0.05, -0.3, 0.65, 0.12], [0.15, 0.8, -0.04, 0.36, 0.55, -0.1],
      [-0.05, 0.82, -0.12, -0.1, 1.0, -0.24], [0.18, 0.8, 0.1, 0.34, 0.48, 0.2],
    ];
    for (const [bx, by, bz, ex, ey, ez] of vinePts) {
      const mid = V(bx + (ex - bx) * 0.5 + (rngP() - 0.5) * 0.08, by + (ey - by) * 0.55, bz + (ez - bz) * 0.5 + (rngP() - 0.5) * 0.08);
      const curve = new THREE.CatmullRomCurve3([V(bx, by, bz), mid, V(ex, ey, ez)]);
      tube(pg, curve, 0.008, toon(0x4f8552), { seg: 8, rseg: 4, cast: false });
      for (let t = 0.15; t <= 1.01; t += 0.17) {
        const p = curve.getPoint(t);
        const leaf = new THREE.Mesh(leafGeo, leafMats[(rngP() * 3) | 0]);
        const sz = 0.055 + rngP() * 0.03;
        leaf.scale.set(sz, sz * 0.28, sz * 0.9);
        leaf.position.set(p.x + (rngP() - 0.5) * 0.06, p.y, p.z + (rngP() - 0.5) * 0.06);
        leaf.rotation.set(rngP() * 0.6 - 0.3, rngP() * TAU, rngP() * 0.5 - 0.5);
        leaf.castShadow = true; pg.add(leaf);
      }
    }
  }

  // wall clock (slightly crooked) with moving second hand
  {
    const cg = grp(g, 3.5, 3.52, Z0 + th + 0.03);
    cg.rotation.z = 0.13;
    cyl(cg, 0.25, 0.25, 0.05, 24, toon(0x3c6a70), 0, 0, 0, { rx: Math.PI / 2 });
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.225, 24), toon(0xffffff, { map: T.texClock() }));
    face.position.z = 0.03; cg.add(face);
    // hands (static hour/minute at ~16:37)
    box(cg, 0.022, 0.13, 0.012, toon(0x2f4248), 0, 0, 0.045, { rz: Math.PI * 2 * (4.6 / 12), cast: false }).translateY(0.055);
    const mh = grp(cg, 0, 0, 0.045); mh.rotation.z = -Math.PI * 2 * (37 / 60);
    box(mh, 0.016, 0.18, 0.01, toon(0x2f4248), 0, 0.08, 0, { cast: false });
    const sh = grp(cg, 0, 0, 0.052);
    box(sh, 0.008, 0.2, 0.008, toon(0xd94f45), 0, 0.085, 0, { cast: false });
    cyl(cg, 0.018, 0.018, 0.02, 8, toon(0x2f4248), 0, 0, 0.06, { rx: Math.PI / 2, cast: false });
    ctx.clockSecond = sh;
    ctx.updaters.push((t) => { sh.rotation.z = -t * 0.45 - 1.2; });
  }

  // pendant lamp inside
  {
    const pg = grp(g, 2.75, TOP - 0.05, 10.55);
    cyl(pg, 0.007, 0.007, 0.42, 4, toon(0x34464c), 0, -0.21, 0, { cast: false });
    cyl(pg, 0.075, 0.22, 0.14, 16, toon(0x3f7a80, { side: THREE.DoubleSide }), 0, -0.47, 0);
    const bulbMat = toon(0xfff2c6, { emissive: 0xffd98a, emissiveIntensity: 1.1 });
    sphere(pg, 0.055, bulbMat, 0, -0.54, 0, { cast: false });
    const halo = sprite(pg, 0xffe6b0, 0.9, 0, -0.54, 0, 0.45);
    ctx.waitingLamp = { bulbMat, halo };
    sprite(g, 0xffe8c0, 3.6, CX, 2.75, 10.9, 0.26);
  }

  // warm puddle-like glow on floor & interior sea-reflection shimmer (small)
  {
    const cTex = T.texCaustics().clone(); cTex.needsUpdate = true; cTex.wrapS = cTex.wrapT = THREE.RepeatWrapping; cTex.repeat.set(1.8, 0.9);
    ctx.causticTex2 = cTex;
    const cMat = new THREE.MeshBasicMaterial({ map: cTex, color: 0x9fe6e0, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    ctx.causticMats2 = [cMat];
    groundRect(g, 0.8, 5.0, 9.8, 11.6, FLOOR + 0.032, cMat, { recv: false }).layers.set(L.FX);
  }

  return g;
}
