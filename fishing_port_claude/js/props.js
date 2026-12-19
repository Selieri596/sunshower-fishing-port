// Quay street props: bollards, mooring ropes, lamps & wires, crates, net rack, floats,
// winch & derrick, sign, vending machine, instrument cases, vinyl umbrella, windsock, bunting, skiff.
import * as THREE from 'three';
import {
  toon, basic, glow, box, boxB, cyl, sphere, torus, tube, grp, groundRect, U, PAL, L, setLayer,
  mulberry32, clamp, lerp, smoothstep, TAU, sprite, canvasTex,
} from './core.js';
import * as T from './tex.js';
import { windAt, gustAt, windDirAt } from './wind.js';
import { mergeGeoms } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const BOLLARDS_SOUTH = [-3.0, -1.0, 0.7, 2.5, 5.15];
export const BOLLARDS_WEST = [-6.6, -2.9, 1.35, 2.9];
export const GULL_BOLLARD = { x: 0.7, z: 5.45 };

function ropeMat(color = 0xe07a4a, repeat = 5) {
  const t = T.texRope().clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, 1);
  return toon(color, { map: t });
}

function catenaryPts(a, b, sag, n = 16) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    pts.push(V(lerp(a.x, b.x, s), lerp(a.y, b.y, s) - Math.sin(s * Math.PI) * sag, lerp(a.z, b.z, s)));
  }
  return pts;
}

// ============================================================ bollards + ropes
export function buildBollards(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const iron = toon(0x272f35);
  const rope = ropeMat();
  const ropeWet = ropeMat(0x9a5b3c, 5);
  ctx.bollards = [];

  const make = (x, z, o = {}) => {
    const bg = grp(g, x, 1.4, z);
    cyl(bg, 0.17, 0.19, 0.05, 14, iron, 0, 0.025, 0);
    cyl(bg, 0.095, 0.125, 0.36, 14, iron, 0, 0.23, 0);
    cyl(bg, 0.14, 0.12, 0.04, 14, iron, 0, 0.42, 0);
    sphere(bg, 0.145, iron, 0, 0.47, 0, { ws: 14, hs: 8, sy: 0.62 });
    // highlight rim ring
    torus(bg, 0.125, 0.018, toon(0x3d4a52), 0, 0.43, 0, { rx: Math.PI / 2, cast: false });
    const info = { x, z, group: bg, topY: 1.4 + 0.56 };
    ctx.bollards.push(info);
    if (o.coils) {
      for (let i = 0; i < o.coils; i++) {
        torus(bg, 0.14 + i * 0.012, 0.033, rope, 0, 0.14 + i * 0.065, 0, { rx: Math.PI / 2 + (i % 2 ? 0.12 : -0.08), rz: i * 0.3, rseg: 7, tseg: 18 });
      }
    }
    return info;
  };
  BOLLARDS_SOUTH.forEach((x, i) => make(x, 5.45, { coils: i === 0 ? 3 : i === 4 ? 2 : i === 2 ? 2 : 0 }));
  BOLLARDS_WEST.forEach((z, i) => make(-4.45, z, { coils: i === 0 ? 3 : i === 2 ? 2 : 0 }));

  // rope trailing from a coiled bollard into the water (west edge, z=2.9)
  {
    const a = V(-4.45, 1.58, 2.9), b = V(-4.2, 1.46, 3.0), c = V(-3.92, 1.15, 3.05), d = V(-3.78, 0.25, 3.1);
    tube(g, [a, b, c, d], 0.034, rope, { seg: 20, rseg: 6 });
    tube(g, [d, V(-3.7, -0.15, 3.16), V(-3.75, -0.55, 3.2)], 0.034, ropeWet, { seg: 10, rseg: 6 });
  }
  // rope trailing into water from bollard on south edge near breakwater corner? add at (-3.0, 5.45)
  {
    tube(g, [V(-3.0, 1.56, 5.45), V(-3.05, 1.44, 5.1), V(-3.1, 1.1, 4.92), V(-3.14, 0.3, 4.85)], 0.032, rope, { seg: 16, rseg: 6 });
    tube(g, [V(-3.14, 0.3, 4.85), V(-3.16, -0.2, 4.86), V(-3.12, -0.5, 4.95)], 0.032, ropeWet, { seg: 10, rseg: 6 });
  }
  // rope coil pile lying on the dock near the corner
  for (let i = 0; i < 4; i++) {
    torus(g, 0.2 - i * 0.02, 0.036, rope, -4.42, 1.44 + i * 0.06, 6.4 + (i % 2) * 0.02, { rx: Math.PI / 2, tseg: 18, rseg: 6, ry: i * 0.4 });
  }
  return g;
}

// ============================================================ lamp posts, wires
export function buildLamps(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const postMat = toon(0x33545c);
  const darkMat = toon(0x243e46);
  const lampPos = [[-5.0, 5.85], [-4.6, -2.15], [7.05, 9.25], [11.3, 5.7]];
  ctx.lamps = [];
  const makeLamp = (x, z, h = 3.15) => {
    const lg = grp(g, x, 1.4, z);
    cyl(lg, 0.12, 0.16, 0.26, 10, postMat, 0, 0.13, 0);
    cyl(lg, 0.042, 0.068, h, 10, postMat, 0, 0.26 + h / 2, 0);
    // collars
    for (const yy of [0.34, 0.26 + h * 0.52, 0.26 + h]) cyl(lg, 0.072, 0.072, 0.05, 10, darkMat, 0, yy, 0);
    const topY = 0.26 + h;
    // ring-shaped shade (torus ring) with warm lamp inside
    torus(lg, 0.24, 0.05, postMat, 0, topY + 0.07, 0, { rx: Math.PI / 2, rseg: 8, tseg: 22 });
    // inner dish & glow
    cyl(lg, 0.215, 0.16, 0.05, 14, toon(0xf2ead2), 0, topY + 0.02, 0);
    const bulbMat = toon(0xfff2c8, { emissive: 0xffd780, emissiveIntensity: 1.2 });
    sphere(lg, 0.095, bulbMat, 0, topY - 0.04, 0, { cast: false });
    const halo = sprite(lg, 0xffe4a4, 0.8, 0, topY - 0.02, 0, 0.5);
    // top finial
    cyl(lg, 0.025, 0.042, 0.18, 8, darkMat, 0, topY + 0.25, 0);
    sphere(lg, 0.038, darkMat, 0, topY + 0.35, 0, { cast: false });
    // little brackets under ring
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + 0.4;
      box(lg, 0.018, 0.018, 0.24, darkMat, Math.cos(a) * 0.12, topY + 0.015, Math.sin(a) * 0.12, { ry: -a + Math.PI / 2, cast: false });
    }
    const info = { x, z, group: lg, topY: 1.4 + topY + 0.07, bulbMat, halo };
    ctx.lamps.push(info);
    return info;
  };
  const lamps = lampPos.map(([x, z], i) => makeLamp(x, z, i === 1 ? 3.35 : 3.15));

  // utility pole on the hill foot for wires crossing the basin
  const pole = grp(g, 6.05, 0, -5.15);
  const ph = 4.1;
  const py0 = hillHeightAt(6.05, -5.15);
  cyl(pole, 0.07, 0.1, ph, 8, toon(0x6f6a5c), 0, py0 + ph / 2 - 0.2, 0);
  box(pole, 0.9, 0.07, 0.07, toon(0x5e5a50), 0, py0 + ph - 0.55, 0);
  box(pole, 0.7, 0.06, 0.06, toon(0x5e5a50), 0, py0 + ph - 0.95, 0);
  ctx.utilityPoleTop = V(6.05, py0 + ph - 0.5, -5.15);

  // thin wires
  const wireMat = basic(0x2c4850);
  const wireMat2 = basic(0x3a565e);
  const addWire = (a, b, sag, r = 0.0085, m = wireMat) => {
    const pts = catenaryPts(a, b, sag, 22);
    return tube(g, pts, r, m, { seg: 24, rseg: 4, cast: false });
  };
  const L1 = lamps[0], L2 = lamps[1], L3 = lamps[2], L4 = lamps[3];
  addWire(V(L1.x, L1.topY + 0.3, L1.z), V(L2.x, L2.topY + 0.3, L2.z), 0.5);
  addWire(V(L2.x, L2.topY + 0.32, L2.z), ctx.utilityPoleTop, 0.75, 0.0085);
  addWire(V(L1.x, L1.topY + 0.24, L1.z), V(-8.55, 5.0, 7.3), 0.42, 0.0085);
  addWire(V(L3.x, L3.topY + 0.3, L3.z), V(L4.x, L4.topY + 0.3, L4.z), 0.55, 0.0085, wireMat2);
  addWire(V(L3.x, L3.topY + 0.24, L3.z), V(5.0, 4.3, 11.4), 0.28, 0.0075, wireMat2);
  addWire(V(L4.x, L4.topY + 0.26, L4.z), V(11.3, 4.3, 11.5), 0.35, 0.0075);
  return g;
}
function hillHeightAt(x, z) {
  // local copy of hill height function to avoid circular dependency
  const dx = (x - 9.2) / 3.9, dz = (z + 8.6) / 3.7;
  const q = 1 - dx * dx - dz * dz;
  if (q <= 0) return 0;
  const s = q * q * (3 - 2 * q);
  return Math.max(0, 3.15 * Math.pow(s, 0.9));
}

// ============================================================ crates & baskets
export function buildCrates(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const crateSide = toon(0xffffff, { map: T.texCrate() });
  const crateTop = toon(0xeef1ec);
  const crateMats = [crateSide, crateSide, crateTop, crateTop, crateSide, crateSide];
  const basketSide = toon(0xffffff, { map: T.texBasket() });
  const basketIn = toon(0x2a5580);
  const basketMats = [basketSide, basketSide, basketIn, basketIn, basketSide, basketSide];
  const rng = mulberry32(555);
  const crate = (parent, x, y, z, ry = 0, blue = false) => {
    const w = blue ? 0.56 : 0.64, h = blue ? 0.3 : 0.28, d = blue ? 0.4 : 0.44;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), blue ? basketMats : crateMats);
    m.position.set(x, y + h / 2, z); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true; parent.add(m);
    // rim highlight
    return m;
  };
  const stack = (px, pz, levels, blue, ry = 0) => {
    for (let i = 0; i < levels; i++) {
      crate(g, px + (rng() - 0.5) * 0.06, 1.4 + i * (blue ? 0.3 : 0.285), pz + (rng() - 0.5) * 0.05, ry + (rng() - 0.5) * 0.25, blue);
    }
  };
  // near warehouse front (east wall x=-8.6)
  stack(-8.0, 2.05, 3, false, 0.08); stack(-7.95, 2.6, 2, false, -0.12);
  stack(-8.02, 3.12, 3, true, 0.05); stack(-7.45, 2.25, 1, false, 0.4);
  stack(-7.42, 2.9, 2, true, -0.3);
  // near the corner street
  stack(-5.75, 7.15, 2, false, 0.25); stack(-5.2, 6.95, 1, true, -0.15);
  // near waiting room east side
  stack(5.55, 9.55, 2, true, 0.1); stack(5.62, 10.02, 1, false, -0.2);
  // near slipway top
  stack(8.45, 6.85, 1, false, 0.3); crate(g, 8.62, 1.4, 6.35, 1.1, true);
  return g;
}

// ============================================================ net rack + float bulb strings + bunting
export function buildDryingRack(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const iron = toon(0x3a464c);
  const rx = -2.7, rz = 6.6;
  // frame: two A-frames with top bar
  const frame = grp(g, rx, 1.4, rz);
  for (const fx of [-0.95, 0.95]) {
    cyl(frame, 0.035, 0.045, 1.5, 7, iron, fx, 0.75, 0.28, { rx: -0.2 });
    cyl(frame, 0.035, 0.045, 1.5, 7, iron, fx, 0.75, -0.28, { rx: 0.2 });
    box(frame, 0.06, 0.04, 0.66, iron, fx, 1.38, 0);
  }
  cyl(frame, 0.035, 0.035, 2.2, 8, iron, 0, 1.42, 0, { rz: Math.PI / 2 });
  // small pegs
  for (const fx of [-0.8, -0.3, 0.3, 0.8]) cyl(frame, 0.015, 0.015, 0.14, 5, iron, fx, 1.42, 0.1, { rx: Math.PI / 2 - 0.5, cast: false });

  // ---- draped fishing net (parametric cloth, CPU updated) ----
  const NU = 18, NV = 14;
  const netGeo = new THREE.BufferGeometry();
  const base = new Float32Array((NU + 1) * (NV + 1) * 3);
  const uvs = new Float32Array((NU + 1) * (NV + 1) * 2);
  const idx = [];
  const width = 2.0;
  // drape path param v: 0 front bottom -> 0.42 top bar front -> 0.52 over bar -> 1 back bottom
  const drape = (u, v) => {
    const x = (u - 0.5) * width + Math.sin(v * 7) * 0.02;
    let y, z;
    if (v < 0.42) {
      const t = v / 0.42;
      y = lerp(1.72, 2.86, t); z = lerp(0.44, 0.05, Math.pow(t, 1.5)) + Math.sin(u * 9) * 0.03 * (1 - t);
    } else if (v < 0.54) {
      const t = (v - 0.42) / 0.12;
      const a = t * Math.PI;
      y = 2.86 + Math.sin(a) * 0.06; z = Math.cos(a) * 0.05;
    } else {
      const t = (v - 0.54) / 0.46;
      y = lerp(2.86, 1.82, t); z = lerp(-0.05, -0.38, Math.pow(t, 1.2)) + Math.cos(u * 8) * 0.03 * (1 - t);
    }
    return [x, y, z];
  };
  for (let iv = 0; iv <= NV; iv++) for (let iu = 0; iu <= NU; iu++) {
    const u = iu / NU, v = iv / NV;
    const [x, y, z] = drape(u, v);
    const k = iv * (NU + 1) + iu;
    base[k * 3] = x; base[k * 3 + 1] = y; base[k * 3 + 2] = z;
    uvs[k * 2] = u * 2.4; uvs[k * 2 + 1] = v * 2.2;
  }
  for (let iv = 0; iv < NV; iv++) for (let iu = 0; iu < NU; iu++) {
    const a = iv * (NU + 1) + iu, b = a + 1, c = a + NU + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  netGeo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  netGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  netGeo.setIndex(idx);
  netGeo.computeVertexNormals();
  const netTex = T.texNet('#4f8484', 22);
  const netMat = toon(0xffffff, { map: netTex, transparent: true, alphaTest: 0.18, side: THREE.DoubleSide, depthWrite: true });
  const net = new THREE.Mesh(netGeo, netMat);
  net.position.set(rx, 0, rz);
  net.castShadow = true; net.receiveShadow = false;
  net.layers.set(L.FX);
  g.add(net);
  ctx.netMesh = net;
  const posAttr = netGeo.attributes.position;
  ctx.updaters.push((t, sim) => {
    const w = windAt(rx, rz, t);
    const gust = gustAt(rx, rz, t);
    const wd = windDirAt(t);
    const arr = posAttr.array;
    for (let iv = 0; iv <= NV; iv++) {
      const v = iv / NV;
      const dist = v < 0.48 ? (0.48 - v) * 2 : (v - 0.48) * 2; // 0 at bar
      const k0 = Math.pow(clamp(dist, 0, 1), 1.25);
      for (let iu = 0; iu <= NU; iu++) {
        const u = iu / NU;
        const k = (iv * (NU + 1) + iu) * 3;
        const wave = Math.sin(t * 2.1 + u * 5.0 + v * 4.0) * (0.012 + 0.045 * w + 0.09 * gust);
        const wave2 = Math.sin(t * 4.3 + u * 9.0 - v * 3.0) * (0.008 + 0.03 * w + 0.06 * gust);
        const out = (wave + 0.05 * gust) * k0;
        arr[k] = base[k] + (wave2 * 0.5) * k0 + wd.x * out * 0.9;
        arr[k + 1] = base[k + 1] + Math.abs(wave) * 0.25 * k0 * (0.4 + 0.3 * Math.sin(t * 1.3 + u * 3));
        arr[k + 2] = base[k + 2] + wd.y * out * 0.9 + wave * 0.6 * k0;
      }
    }
    posAttr.needsUpdate = true;
    netGeo.computeVertexNormals();
  });

  // ---- float-bulb string hanging from rack end towards lamp post ----
  {
    const A = V(-1.62, 2.86, 6.6), B = V(-4.95, 4.2, 5.86); // top bar end -> lamp post
    const mat = new THREE.LineBasicMaterial({ color: 0x35606a });
    const N = 30;
    const pts = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false; g.add(line);
    const bulbCols = [0xf08a3c, 0xf4f2e6, 0x4bb5ad, 0xf2c53d];
    const bulbs = [];
    for (let i = 0; i < 12; i++) {
      const mat = toon(bulbCols[i % bulbCols.length]);
      const b = sphere(g, 0.058, mat, 0, 0, 0, { ws: 10, hs: 8 });
      // little neck
      cyl(b, 0.02, 0.02, 0.04, 6, toon(0xd8d4c4), 0, 0.055, 0, { cast: false });
      bulbs.push(b);
    }
    const curvePos = (s, t, w, gust, wd, out) => {
      const sag = 0.42 + 0.05 * Math.sin(t * 1.2) + 0.16 * w;
      const sw = (0.10 + 0.22 * w) * Math.sin(t * 2.4 + s * 4.0) + 0.55 * gust + 0.28 * Math.max(0, gust) * Math.sin(t * 5.1 + s * 3);
      out.set(
        lerp(A.x, B.x, s) + wd.x * sw * 0.8,
        lerp(A.y, B.y, s) - sag * 4 * s * (1 - s) + Math.abs(sw) * 0.12,
        lerp(A.z, B.z, s) + wd.y * sw * 0.8
      );
      return out;
    };
    const tmp = V();
    ctx.updaters.push((t) => {
      const w = windAt(-3.2, 6.2, t), gust = gustAt(-3.2, 6.2, t), wd = windDirAt(t);
      for (let i = 0; i < N; i++) curvePos(i / (N - 1), t, w, gust, wd, tmp);
      for (let i = 0; i < N; i++) { curvePos(i / (N - 1), t, w, gust, wd, tmp); pts[i * 3] = tmp.x; pts[i * 3 + 1] = tmp.y; pts[i * 3 + 2] = tmp.z; }
      geo.attributes.position.needsUpdate = true;
      bulbs.forEach((b, i) => {
        const s = (i + 0.8) / 12.8;
        curvePos(s, t, w, gust, wd, tmp);
        b.position.set(tmp.x, tmp.y - 0.05, tmp.z);
        b.rotation.z = Math.sin(t * 3 + i) * 0.15 * (0.4 + w);
      });
    });
    // ensure first frame positions
    ctx.initialUpdaters = ctx.initialUpdaters || [];
    ctx.initialUpdaters.push(() => ctx.updaters[ctx.updaters.length - 1](0, { t: 0 }));
  }

  // ---- bunting flags between windsock pole & lamp post ----
  {
    const A = V(-3.68, 3.82, 7.46), B = V(-4.96, 3.45, 5.88);
    const cols = [0xe06a45, 0xf4f0e0, 0x4bb0a8, 0xf2c53d, 0xf18c3f, 0xf4f0e0, 0xe06a45];
    const flags = [];
    const lineGeo = new THREE.BufferGeometry();
    const LN = 16;
    const lpts = new Float32Array(LN * 3);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(lpts, 3));
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x3c6068 }));
    line.frustumCulled = false; g.add(line);
    const triGeo = new THREE.BufferGeometry();
    triGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.16, 0, 0, 0.08, -0.19, 0], 3));
    triGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    triGeo.setIndex([0, 1, 2]);
    cols.forEach((c, i) => {
      const m = new THREE.Mesh(triGeo, toon(c, { side: THREE.DoubleSide }));
      m.castShadow = true; g.add(m); flags.push(m);
    });
    const dirLine = V().subVectors(B, A);
    const yaw = Math.atan2(-dirLine.z, dirLine.x);
    const curve = (s, t, w, gust, wd, out) => {
      const sw = (0.05 + 0.20 * w) * Math.sin(t * 2.8 + s * 3.5) + 0.3 * gust;
      out.set(
        lerp(A.x, B.x, s) + wd.x * sw * 0.5,
        lerp(A.y, B.y, s) - (0.16 + 0.08 * w) * 4 * s * (1 - s) + Math.abs(sw) * 0.06,
        lerp(A.z, B.z, s) + wd.y * sw * 0.5
      );
      return out;
    };
    const tmp = V();
    ctx.updaters.push((t) => {
      const w = windAt(-4.3, 6.7, t), gust = gustAt(-4.3, 6.7, t), wd = windDirAt(t);
      for (let i = 0; i < LN; i++) { curve(i / (LN - 1), t, w, gust, wd, tmp); lpts[i * 3] = tmp.x; lpts[i * 3 + 1] = tmp.y; lpts[i * 3 + 2] = tmp.z; }
      lineGeo.attributes.position.needsUpdate = true;
      flags.forEach((f, i) => {
        const s = (i + 0.9) / (flags.length + 0.8);
        curve(s, t, w, gust, wd, tmp);
        f.position.copy(tmp);
        const flap = Math.sin(t * 5.2 + i * 1.1) * (0.18 + 0.5 * w + 0.35 * gust);
        const lift = (0.15 + 0.9 * w + 0.5 * gust) * (0.55 + 0.45 * Math.sin(t * 3.7 + i));
        f.rotation.set(lift, yaw, flap, 'YXZ');
      });
    });
  }
  return g;
}

// ============================================================ windsock
export function buildWindsock(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const px = -3.7, pz = 7.5, poleH = 2.6;
  const pg = grp(g, px, 1.4, pz);
  cyl(pg, 0.034, 0.05, poleH, 8, toon(0xe3e7e2), 0, poleH / 2, 0);
  // red bands
  cyl(pg, 0.062, 0.062, 0.14, 8, toon(0xd94f45), 0, 0.5, 0, { cast: false });
  cyl(pg, 0.062, 0.062, 0.14, 8, toon(0xd94f45), 0, poleH - 0.35, 0, { cast: false });
  cyl(pg, 0.14, 0.16, 0.05, 10, toon(0x455a60), 0, 0.025, 0);
  sphere(pg, 0.05, toon(0xe8c05a), 0, poleH + 0.03, 0, { cast: false });

  // windsock mesh: rings x sides, updated each frame
  const R = 9, S = 10, LEN = 0.64;
  const verts = R * S;
  const pos = new Float32Array(verts * 3);
  const col = new Float32Array(verts * 3);
  const idx = [];
  for (let i = 0; i < R; i++) {
    const stripe = i < 2 ? 0 : i < 4 ? 1 : i < 6 ? 0 : i < 8 ? 1 : 0;
    const c = stripe ? [0.98, 0.96, 0.9] : [0.95, 0.42, 0.15];
    for (let j = 0; j < S; j++) {
      const k = (i * S + j) * 3;
      col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2];
    }
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) {
    const a = i * S + j, b = i * S + (j + 1) % S, c = a + S, d = b + S;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  const sock = new THREE.Mesh(geo, mat);
  sock.castShadow = true; sock.frustumCulled = false;
  g.add(sock);
  const baseY = 1.4 + poleH - 0.12;
  ctx.windsock = { x: px, z: pz, mesh: sock };

  ctx.updaters.push((t) => {
    const w = windAt(px, pz, t);
    const gust = gustAt(px, pz, t);
    const wd = windDirAt(t);
    const str = clamp((w - 0.08) / 1.0, 0, 1.15);
    const droop = lerp(1.2, 0.07, clamp(str, 0, 1)) + 0.04 * Math.sin(t * 2.3);
    const phi = Math.atan2(wd.y, wd.x) + 0.12 * Math.sin(t * 1.7) * (0.4 + str);
    const dx = Math.cos(phi) * Math.cos(droop), dy = -Math.sin(droop), dz = Math.sin(phi) * Math.cos(droop);
    // basis: u horizontal perpendicular, v = cross(axis, u)
    const ux = -Math.sin(phi), uy = 0, uz = Math.cos(phi);
    // v = axis × u
    let vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    const vl = Math.hypot(vx, vy, vz) || 1; vx /= vl; vy /= vl; vz /= vl;
    for (let i = 0; i < R; i++) {
      const f = i / (R - 1);
      const l = f * LEN;
      const radius = lerp(0.092, 0.038, f) * (1 + 0.06 * Math.sin(t * 9 - f * 4) * str);
      const flut = (0.016 + 0.022 * str) * f * Math.sin(t * 8.5 - f * 5.5) + 0.012 * Math.sin(t * 5.1 - f * 3);
      const cx = px + dx * l + ux * flut * 0.7;
      const cy = baseY + dy * l + vy * flut * 0.7 - f * f * 0.05 * str * Math.abs(Math.sin(t * 6.2 - f * 3));
      const cz = pz + dz * l + uz * flut * 0.7 + vz * flut * 0.4;
      for (let j = 0; j < S; j++) {
        const a = j / S * TAU;
        const ca = Math.cos(a) * radius, sa = Math.sin(a) * radius;
        const k = (i * S + j) * 3;
        pos[k] = cx + ux * ca + vx * sa;
        pos[k + 1] = cy + uy * ca + vy * sa;
        pos[k + 2] = cz + uz * ca + vz * sa;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return g;
}

// ============================================================ winch & derrick
export function buildWinchAndDerrick(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const rust = toon(0x9a603c);
  const rustDark = toon(0x6d4936);
  const rope = ropeMat(0xc98a5a, 4);
  const iron = toon(0x37434a);

  // derrick at west edge z=-2.3 (over water gap between boats)
  const der = grp(g, -4.45, 1.4, -2.3);
  cyl(der, 0.06, 0.085, 2.2, 8, rust, 0, 1.1, 0);
  cyl(der, 0.16, 0.2, 0.12, 8, toon(0xb9c2be), 0, 0.06, 0);
  // boom toward +X (water), tilted up slightly
  const boom = grp(der, 0, 1.92, 0);
  boom.rotation.z = 0.42; // tip up
  cyl(boom, 0.035, 0.05, 1.9, 7, rust, 0.95, 0, 0, { rz: Math.PI / 2 });
  // stay cable from post top to boom tip
  tube(der, [V(0.03, 2.16, 0), V(0.72, 2.47, 0)], 0.011, iron, { seg: 6, rseg: 4, cast: false });
  // pulley at tip
  torus(boom, 0.07, 0.025, rustDark, 1.86, -0.02, 0, { cast: false });
  // hoist cable down + hook
  const tipW = V(-4.45 + 1.82 * Math.cos(0.42), 1.4 + 1.92 + 1.82 * Math.sin(0.42), -2.3);
  tube(g, [V(tipW.x, tipW.y, tipW.z), V(tipW.x - 0.02, tipW.y - 1.15, tipW.z + 0.06), V(tipW.x, tipW.y - 1.85, tipW.z + 0.1)], 0.012, iron, { seg: 10, rseg: 4, cast: false });
  const hook = grp(g, tipW.x, tipW.y - 1.95, tipW.z + 0.1);
  torus(hook, 0.075, 0.022, rustDark, 0, 0, 0, { arc: Math.PI * 1.4, rz: 0.8, cast: false });
  box(hook, 0.06, 0.1, 0.06, rustDark, 0, 0.12, 0);

  // hand winch on dock near derrick
  const wn = grp(g, -4.85, 1.4, -3.3, 0.25);
  box(wn, 0.5, 0.06, 0.62, toon(0x7c8884), 0, 0.03, 0); // base plate
  for (const s of [-1, 1]) {
    // A-frame side plates
    box(wn, 0.05, 0.42, 0.36, rustDark, s * 0.2, 0.25, 0);
    cyl(wn, 0.055, 0.055, 0.14, 8, rust, s * 0.2, 0.36, 0, { rz: Math.PI / 2 });
  }
  // drum with wound rope
  cyl(wn, 0.135, 0.135, 0.32, 14, rust, 0, 0.36, 0, { rz: Math.PI / 2, rx: 0 });
  cyl(wn, 0.155, 0.155, 0.26, 14, toon(0xb88a5e), 0, 0.36, 0, { rz: Math.PI / 2 });
  for (let i = 0; i < 5; i++) torus(wn, 0.157, 0.017, rope, -0.1 + i * 0.05, 0.36, 0, { ry: 0, rx: 0, rz: Math.PI / 2, cast: false });
  // crank wheel & handle
  const wheel = grp(wn, 0.27, 0.36, 0);
  torus(wheel, 0.17, 0.022, rust, 0, 0, 0, { ry: Math.PI / 2, cast: false });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU;
    box(wheel, 0.02, 0.33, 0.02, rustDark, 0, 0, 0, { rx: a, cast: false });
  }
  cyl(wheel, 0.022, 0.022, 0.16, 6, rustDark, 0.08, 0, 0.14, { rx: Math.PI / 2, cast: false });
  // cable from drum up to derrick post
  tube(g, [V(-4.7, 1.76, -3.25), V(-4.47, 2.9, -2.5), V(-4.42, 3.3, -2.32)], 0.013, iron, { seg: 10, rseg: 4, cast: false });
  return g;
}

// ============================================================ dip net, buckets
export function buildWallProps(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  // leaning against warehouse front wall (x=-8.6)
  const pole = grp(g, -8.38, 1.4, 6.72);
  pole.rotation.z = -0.32; // lean toward wall (-x)
  cyl(pole, 0.022, 0.026, 1.75, 7, toon(0xc9b07a), 0, 0.85, 0);
  // hoop
  const hoop = grp(pole, 0, 1.72, 0);
  torus(hoop, 0.17, 0.02, toon(0x3f6068), 0, 0.05, 0, { rx: 0.2, cast: false });
  // net bag (cone)
  const bagMat = toon(0xffffff, { map: T.texNet('#5c8f8a', 16), transparent: true, opacity: 0.9, alphaTest: 0.05, side: THREE.DoubleSide });
  const bag = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 10, 3, true), bagMat);
  bag.position.set(0, -0.14, 0); bag.rotation.x = Math.PI; bag.castShadow = true;
  bag.layers.set(L.FX);
  hoop.add(bag);

  // buckets near wall
  const bucketMat = toon(0xa9c4cc);
  const bucket = (x, z, ry, r = 0.16, h = 0.28, col = bucketMat) => {
    const bg = grp(g, x, 1.4, z, ry);
    cyl(bg, r, r * 0.82, h, 14, col, 0, h / 2, 0);
    cyl(bg, r * 0.86, r * 0.86, 0.02, 14, toon(0x35545e), 0, h - 0.01, 0, { cast: false });
    torus(bg, r, 0.014, toon(0x7f9aa2), 0, h, 0, { rx: Math.PI / 2, cast: false, tseg: 20 });
    torus(bg, r, 0.011, toon(0x6d858c), 0, h - 0.02, 0, { arc: Math.PI, rz: 0.4, cast: false });
    return bg;
  };
  bucket(-8.15, 6.35, 0.3, 0.17, 0.3, toon(0xc7d2d0));
  bucket(-8.02, 6.0, 0.9, 0.14, 0.24, toon(0x5f8e9a));
  return g;
}

// ============================================================ signboard
export function buildSignboard(scene, ctx) {
  const g = grp(scene, 8.1, 1.4, 6.4, 0.42);
  const wood = toon(0xffffff, { map: T.texWood([140, 118, 90], [92, 78, 60], 21, 4) });
  for (const s of [-1, 1]) {
    box(g, 0.07, 1.55, 0.07, wood, s * 0.62, 0.775, 0);
    box(g, 0.11, 0.06, 0.2, toon(0x8b98a0), s * 0.62, 1.58, 0);
  }
  const signMat = toon(0xffffff, { map: T.texSignboard() });
  const board = box(g, 1.52, 0.78, 0.05, toon(0xb9b29a), 0, 1.15, 0.04);
  // front face decal
  const geo = new THREE.PlaneGeometry(1.5, 0.76);
  const face = new THREE.Mesh(geo, signMat);
  face.position.set(0, 1.15, 0.068); face.receiveShadow = true; g.add(face);
  // small brace
  box(g, 0.05, 0.05, 0.3, wood, -0.4, 0.78, -0.1, { rx: 0.5 });
  return g;
}

// ============================================================ vending machine + awning + fence
export function buildVending(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const vm = grp(g, 6.35, 1.4, 10.78, 0.0);
  const bodyMat = toon(0xc9d9d7);
  const frontTex = T.texVending();
  const frontMat = toon(0xffffff, { map: frontTex, emissiveMap: frontTex, emissive: 0xbfe3e0, emissiveIntensity: 0.42 });
  const backMat = toon(0xb9cbc9);
  const mats = [bodyMat, bodyMat, bodyMat, bodyMat, frontMat, backMat];
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.8, 0.68), mats);
  body.position.set(0, 0.9, 0); body.castShadow = true; body.receiveShadow = true; vm.add(body);
  // side depth detail: top cap
  box(vm, 0.88, 0.05, 0.72, toon(0x9fb6b8), 0, 1.82, 0);
  // awning: rusty corrugated sheet above front
  const awnTex = T.texCorrugated([130, 96, 74], 0.85, 7);
  const awnMat = toon(0xffffff, { map: awnTex });
  const awn = box(vm, 1.05, 0.04, 0.42, awnMat, 0, 2.02, 0.3, { rx: 0.28 });
  // supports
  for (const s of [-1, 1]) cyl(vm, 0.02, 0.02, 0.34, 5, toon(0x6d4936), s * 0.45, 1.95, 0.32, { rx: 0.25, cast: false });
  // base plinth
  box(vm, 0.9, 0.08, 0.72, toon(0x869ca0), 0, 0.04, 0);
  // glow sprite at the lightbox
  const halo = sprite(vm, 0xd6f3f0, 1.1, 0, 1.6, 0.42, 0.22);
  // wooden fence behind
  const fenceMat = toon(0xffffff, { map: T.texWood([168, 150, 122], [110, 96, 76], 33, 7) });
  box(g, 1.9, 1.0, 0.06, fenceMat, 6.35, 1.9, 11.3);
  box(g, 2.0, 0.06, 0.1, toon(0x8d7a64), 6.35, 2.42, 11.3);
  for (const s of [-0.9, 0.9]) box(g, 0.09, 1.15, 0.09, toon(0x7c6a56), 6.35 + s, 1.9, 11.34);
  ctx.vendingGlow = halo;
  return g;
}

// ============================================================ instrument cases + umbrella
export function buildCasesAndUmbrella(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  // --- two silver-grey instrument hard cases side by side ---
  const stadium = (len, wid) => {
    const r = wid / 2, h = len / 2 - r;
    const s = new THREE.Shape();
    s.absarc(h, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.absarc(-h, 0, r, Math.PI / 2, Math.PI * 3 / 2, false);
    s.closePath();
    return s;
  };
  const caseGeo = (len, wid, dep) => {
    const geo = new THREE.ExtrudeGeometry(stadium(len, wid), { depth: dep, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 });
    geo.rotateX(-Math.PI / 2); // flat on ground; thickness along Y (centered around y=0? extends -dep..+bevel)
    geo.translate(0, dep / 2 + 0.03, 0);
    return geo;
  };
  const silverA = toon(0xd2d8d8);
  const silverB = toon(0xbfc7c8);
  const darkTrim = toon(0x59686c);
  const brass = toon(0xc9a23f);
  const mkCase = (x, z, ry, len, wid, mat, seed) => {
    const cg = grp(g, x, 1.4, z, ry);
    const m = new THREE.Mesh(caseGeo(len, wid, 0.15), mat);
    m.castShadow = true; m.receiveShadow = true; cg.add(m);
    // seam band around middle
    const band = box(cg, len * 0.98, 0.028, wid + 0.068, darkTrim, 0, 0.105, 0, { cast: false });
    // latches
    for (const s of [-0.3, 0.3]) box(cg, 0.07, 0.05, 0.03, brass, s, 0.11, wid / 2 + 0.045);
    // handle on the side
    const h = box(cg, 0.22, 0.035, 0.05, darkTrim, 0, 0.11, -(wid / 2 + 0.055));
    // end bumper caps
    for (const s of [-1, 1]) box(cg, 0.05, 0.14, wid * 0.5, darkTrim, s * (len / 2 - 0.02), 0.1, 0);
    // small sticker
    box(cg, 0.12, 0.006, 0.08, toon([0xe06a45, 0x4b9aa0][seed % 2]), len * 0.22, 0.225, -wid * 0.1, { cast: false, ry: 0.2 });
    return cg;
  };
  mkCase(2.85, 6.72, 0.22, 0.86, 0.3, silverA, 0);
  mkCase(3.42, 6.92, -0.14, 0.78, 0.28, silverB, 1);
  // strap handle lying on second case
  box(g, 0.16, 0.05, 0.06, toon(0x4b3a30), 3.42, 1.4 + 0.26, 6.92, { ry: -0.14 });

  // --- transparent umbrella leaning against the bollard by the stairs ---
  const ug = grp(g, 4.86, 1.41, 5.83);
  ug.rotation.order = 'YXZ';
  ug.rotation.set(-0.5, -0.6435, 0);
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xcfeaf2, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xf7fdfd, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
  const shaftMat = toon(0xe8ece8);
  const handleMat = toon(0xf1f3ef);
  const ribMat = toon(0xeef2f0);
  // shaft from handle bottom (0) up to apex (0.95)
  cyl(ug, 0.011, 0.011, 0.96, 6, shaftMat, 0, 0.48, 0);
  // J handle at bottom
  torus(ug, 0.06, 0.017, handleMat, 0.06, 0.0, 0, { arc: Math.PI, rz: Math.PI, cast: false });
  // canopy: clear vinyl cone from apex (y=0.96) flaring to rim radius 0.47 at y=0.68
  const canopyGeo = new THREE.ConeGeometry(0.47, 0.28, 16, 1, true);
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.position.y = 0.96 - 0.14;
  canopy.renderOrder = 7;
  canopy.layers.set(L.FX);
  ug.add(canopy);
  // second faint inner sheen layer
  const sheen = new THREE.Mesh(new THREE.ConeGeometry(0.455, 0.27, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  sheen.position.y = 0.96 - 0.145; sheen.layers.set(L.FX); sheen.renderOrder = 8;
  ug.add(sheen);
  // rim ring
  const rim = torus(ug, 0.47, 0.011, rimMat, 0, 0.68, 0, { rx: Math.PI / 2, cast: false, rseg: 5, tseg: 30 });
  rim.layers.set(L.FX); rim.renderOrder = 9;
  // ribs from apex to rim
  const apex = new THREE.Vector3(0, 0.955, 0);
  for (let i = 0; i < 12; i++) {
    const a2 = i / 12 * TAU;
    const rimPt = new THREE.Vector3(Math.cos(a2) * 0.468, 0.684, Math.sin(a2) * 0.468);
    const dir = rimPt.clone().sub(apex);
    const len = dir.length();
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 4), ribMat);
    rib.position.copy(apex).add(rimPt).multiplyScalar(0.5);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    rib.castShadow = false; rib.layers.set(L.FX); rib.renderOrder = 8;
    ug.add(rib);
  }
  // small top ferrule
  cyl(ug, 0.014, 0.022, 0.07, 6, shaftMat, 0, 0.98, 0, { cast: false });
  // water beads resting on the canopy
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xf4fcfd, transparent: true, opacity: 0.9, toneMapped: false });
  const rng = mulberry32(707);
  for (let i = 0; i < 14; i++) {
    const a2 = rng() * TAU, rr = 0.08 + rng() * 0.33;
    const yb = 0.96 - 0.28 * (rr / 0.47) + 0.004;
    const b = sphere(ug, 0.013 + rng() * 0.01, beadMat, Math.cos(a2) * rr, yb, Math.sin(a2) * rr, { cast: false, recv: false, ws: 6, hs: 4 });
    b.layers.set(L.FX);
  }
  ctx.umbrella = ug;
  ctx.initialUpdaters = ctx.initialUpdaters || [];
  ctx.initialUpdaters.push(() => { ug.updateMatrixWorld(true); });
  return g;
}

// register drip emitters for umbrella rim, lamp rings later from dynamics via world positions
export function umbrellaDripPoints(ctx) {
  const ug = ctx.umbrella;
  if (!ug) return [];
  ug.updateMatrixWorld(true);
  const pts = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + 0.4;
    const p = V(Math.cos(a) * 0.46, 0.682, Math.sin(a) * 0.46).applyMatrix4(ug.matrixWorld);
    pts.push(p);
  }
  return pts;
}

// ============================================================ overturned wooden skiff (cat shelter)
export function buildSkiff(scene, ctx) {
  const g = grp(scene, 9.35, 1.4, 5.85, -0.14);
  const woodMat = toon(0xffffff, { map: T.texSkiffPlanks(), side: THREE.DoubleSide });
  const woodDark = toon(0x76593f);
  const woodLight = toon(0xa88a66);
  // overturned hull: upper half ellipsoid raised on chocks (cat shelter underneath)
  const hullGeo = new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI / 2);
  hullGeo.scale(1.2, 0.25, 0.42);
  const hull = new THREE.Mesh(hullGeo, woodMat);
  hull.position.y = 0.21; hull.castShadow = true; hull.receiveShadow = true;
  g.add(hull);
  // keel strip along the top
  box(g, 2.28, 0.055, 0.075, woodDark, 0, 0.47, 0, { cast: true });
  box(g, 0.12, 0.08, 0.09, woodDark, 1.15, 0.45, 0);
  // transom board at stern
  box(g, 0.05, 0.22, 0.58, woodLight, -1.13, 0.31, 0);
  // gunwale rim lines
  for (const sz of [0.405, -0.405]) {
    box(g, 2.2, 0.055, 0.055, woodDark, -0.02, 0.205, sz);
    box(g, 0.6, 0.055, 0.055, woodDark, 0.82, 0.215, sz * 0.86, { ry: sz > 0 ? -0.45 : 0.45 });
    box(g, 0.6, 0.055, 0.055, woodDark, -0.86, 0.215, sz * 0.86, { ry: sz > 0 ? 0.45 : -0.45 });
  }
  // chocks lifting the hull so the cat can shelter underneath
  box(g, 0.18, 0.2, 0.62, woodDark, 0.72, 0.1, 0);
  box(g, 0.18, 0.18, 0.62, woodDark, -0.68, 0.09, 0);
  // a coiled rope over the bow end
  const ropeM = ropeMat(0xd8c49a, 3);
  torus(g, 0.2, 0.03, ropeM, 1.0, 0.44, 0.08, { rx: Math.PI / 2 - 0.3, ry: 0.4 });
  // oar lying beside
  const oar = grp(g, 1.7, 0.045, 0.8, 0.5);
  cyl(oar, 0.018, 0.022, 1.2, 6, woodDark, 0, 0, 0, { rz: Math.PI / 2 });
  box(oar, 0.32, 0.02, 0.11, woodMat, 0.72, 0, 0);
  ctx.skiff = g;
  return g;
}

// ============================================================ dock surface details: drains, manhole, faded paint markings
export function buildDockMarkings(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const y = 1.404;
  const grateMat = toon(0x4e666c);
  const slotMat = toon(0x2c3e44);
  for (const [gx, gz, ry] of [[1.25, 6.1, 0.08], [-6.5, 5.75, -0.05], [9.9, 7.05, 0.1], [-4.8, 10.6, 1.5]]) {
    const gg = grp(g, gx, y + 0.006, gz, ry);
    box(gg, 0.52, 0.012, 0.36, grateMat, 0, 0, 0, { cast: false, recv: false });
    for (let i = -2; i <= 2; i++) box(gg, 0.42, 0.014, 0.028, slotMat, 0, 0.002, i * 0.062, { cast: false, recv: false });
  }
  // manhole cover
  const mh = grp(g, -2.3, y + 0.004, 9.35);
  cyl(mh, 0.25, 0.25, 0.014, 22, toon(0x8fa3a2), 0, 0, 0, { cast: false, recv: false });
  torus(mh, 0.2, 0.014, toon(0x6f8484), 0, 0.008, 0, { rx: Math.PI / 2, cast: false, recv: false });
  torus(mh, 0.1, 0.012, toon(0x6f8484), 0, 0.008, 0, { rx: Math.PI / 2, cast: false, recv: false });

  // faded painted markings on the concrete
  const paintPlane = (tex, w, h, px, pz, angle, opacity = 0.62) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, toneMapped: false }));
    m.rotation.order = 'YXZ';
    m.rotation.set(-Math.PI / 2, angle, 0);
    m.position.set(px, y + 0.012, pz);
    m.layers.set(1);
    m.renderOrder = 1;
    g.add(m);
    return m;
  };
  const paintTex = (draw) => canvasTex(512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); draw(c, w, h); const r = mulberry32(777 + w); for (let i = 0; i < 90; i++) { c.clearRect(r() * w, r() * h, 3 + r() * 10, 2 + r() * 5); } });
  // "徐行" (slow) on the street
  paintPlane(paintTex((c, w, h) => {
    c.fillStyle = 'rgba(244,240,220,0.85)'; c.font = 'bold 190px "Yu Gothic","SimHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('徐 行', w / 2, h / 2);
    c.font = 'bold 40px sans-serif'; c.fillText('SLOW', w / 2, h - 26);
  }), 2.0, 1.0, -0.6, 10.2, -0.12, 0.5);
  // mooring numbers along south quay edge
  paintPlane(paintTex((c, w, h) => {
    c.fillStyle = 'rgba(242,236,214,0.85)'; c.font = 'bold 76px "Yu Gothic","SimHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('係 留 禁 止', w / 2, h / 2);
    c.fillRect(40, 20, w - 80, 5); c.fillRect(40, h - 26, w - 80, 5);
  }), 1.7, 0.8, -0.85, 6.3, 0.02, 0.42);
  // yellow hatched keep-clear box near slipway
  paintPlane(paintTex((c, w, h) => {
    c.strokeStyle = 'rgba(240,200,60,0.85)'; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28);
    c.lineWidth = 10;
    for (let x = -h; x < w; x += 64) { c.beginPath(); c.moveTo(x, h - 14); c.lineTo(x + h - 28, 14); c.stroke(); }
    c.fillStyle = 'rgba(240,200,60,0.85)'; c.font = 'bold 44px "Yu Gothic","SimHei",sans-serif'; c.textAlign = 'center'; c.fillText('スロープ', w / 2, h / 2 + 14);
  }), 2.3, 1.15, 10.15, 7.35, -0.08, 0.5);
  // small painted arrow & north quay label on west street
  paintPlane(paintTex((c, w, h) => {
    c.fillStyle = 'rgba(244,240,220,0.85)'; c.font = 'bold 110px "Yu Gothic","SimHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('漁協前', w / 2, h / 2);
  }), 1.6, 0.8, -6.3, 6.55, 1.48, 0.42);
  return g;
}
