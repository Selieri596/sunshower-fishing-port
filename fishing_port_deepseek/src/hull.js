// Lofted small-boat hull builder shared by the floating boats and the upturned skiff.
import * as THREE from 'three';
import { flatShape } from './core.js';

const STATIONS = [-1, -0.86, -0.68, -0.46, -0.2, 0.08, 0.36, 0.6, 0.8, 0.92, 1.0];

export function halfBeam(s, beam) {
  const hw = beam * 0.5;
  if (s < -0.3) {
    const u = (s + 1) / 0.7;
    return hw * (0.8 + 0.2 * Math.sin(u * Math.PI * 0.5));
  }
  if (s < 0.22) {
    const u = (s + 0.3) / 0.52;
    return hw * (1.0 - 0.025 * u * u);
  }
  const u = (s - 0.22) / 0.78;
  return hw * (0.985 * Math.pow(Math.cos(u * Math.PI * 0.5), 0.72) + 0.016);
}

export function sheerAt(s, length) {
  return (0.075 * Math.pow(Math.max(0, s), 2) + 0.028 * Math.pow(Math.abs(s), 3)) * (length / 3.2);
}

export function gunwaleY(s, { freeboard, length }) {
  return freeboard + sheerAt(s, length);
}

export function createHullData({ length = 3.2, beam = 1.05, freeboard = 0.58, draft = 0.39 } = {}) {
  const pos = [], uv = [], idx = [];
  const ringAt = (s) => {
    const x = s * length * 0.5;
    const W = halfBeam(s, beam);
    const sh = sheerAt(s, length);
    const g = freeboard + sh;
    const side = freeboard * 0.64 + sh * 0.76;
    const chine = freeboard * 0.24 + sh * 0.48;
    const bilge = -draft * 0.58 + sh * 0.24;
    const keel = -draft + sh * 0.12;
    return [
      [x, g, -W], [x, side, -W * 0.966], [x, chine, -W * 0.82], [x, bilge, -W * 0.56], [x, keel, 0],
      [x, bilge, W * 0.56], [x, chine, W * 0.82], [x, side, W * 0.966], [x, g, W],
    ];
  };
  for (let i = 0; i < STATIONS.length; i++) {
    const s = STATIONS[i];
    const ring = ringAt(s);
    for (let j = 0; j < ring.length; j++) {
      pos.push(...ring[j]);
      uv.push((s + 1) * 0.5, j / 8);
    }
  }
  const at = (i, j) => i * 9 + j;
  for (let i = 0; i < STATIONS.length - 1; i++) {
    for (let j = 0; j < 8; j++) {
      const A = at(i, j), B = at(i, j + 1), C = at(i + 1, j + 1), D = at(i + 1, j);
      idx.push(A, C, B, A, D, C);
    }
  }
  // ----- transom cap
  const r0 = ringAt(STATIONS[0]);
  const cIdx = pos.length / 3;
  const cy = (r0[0][1] + r0[4][1]) * 0.5;
  pos.push(-length * 0.5 - 0.012, cy, 0); uv.push(0.03, 0.5);
  for (let j = 0; j < 9; j++) {
    const a = at(0, j), b = at(0, (j + 1) % 9);
    idx.push(cIdx, a, b);
  }
  // ----- bow stem cap
  const rl = ringAt(STATIONS[STATIONS.length - 1]);
  const sIdx = pos.length / 3;
  const sx = length * 0.5 + 0.045;
  const sy = rl[0][1] + 0.035;
  pos.push(sx, sy, 0); uv.push(1, 0.5);
  const last = STATIONS.length - 1;
  for (let j = 0; j < 9; j++) {
    const a = at(last, j), b = at(last, (j + 1) % 9);
    idx.push(sIdx, b, a);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  // Deck outline: slightly inset from the gunwale.
  const deckPts = [];
  const st = [-1, -0.86, -0.68, -0.46, -0.2, 0.08, 0.36, 0.6, 0.8, 0.92, 0.985];
  for (const s of st) deckPts.push([s * length * 0.5, halfBeam(s, beam) * 0.895]);
  for (let i = st.length - 1; i >= 0; i--) deckPts.push([st[i] * length * 0.5, -halfBeam(st[i], beam) * 0.895]);
  return { geometry, deckPts, ringAt, stations: STATIONS, length, beam, freeboard, draft };
}

export function buildHull(parent, params, hullMat, opts = {}) {
  const data = createHullData(params);
  const mesh = new THREE.Mesh(data.geometry, hullMat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh);

  const deckMat = opts.deckMat;
  let deck = null;
  if (deckMat) {
    deck = flatShape(data.deckPts, deckMat, opts.deckY ?? (params.freeboard - 0.035));
    deck.castShadow = false; deck.receiveShadow = true;
    parent.add(deck);
  }
  return { ...data, mesh, deck };
}

export function buildGunwale(parent, params, mat, opts = {}) {
  const { length, beam, freeboard } = params;
  const n = 18;
  const radius = opts.radius ?? 0.036;
  const samples = [];
  for (let i = 0; i <= n; i++) {
    const s = -1 + (2 * i) / n;
    samples.push(s);
  }
  const mkSide = (sign) => {
    const pts = samples.map((s) => new THREE.Vector3(
      s * length * 0.5,
      gunwaleY(s, params) + 0.012,
      sign * (halfBeam(s, beam) + 0.004)
    ));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    const geo = new THREE.TubeGeometry(curve, 34, radius, 6, false);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  return [mkSide(-1), mkSide(1)];
}

export function cleatWorld(localX, localZ, params, home) {
  const c = Math.cos(home.ry || 0), s = Math.sin(home.ry || 0);
  return new THREE.Vector3(
    home.x + localX * c + localZ * s,
    home.y || 0,
    home.z - localX * s + localZ * c
  );
}
