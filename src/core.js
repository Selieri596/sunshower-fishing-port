// Core helpers: palette, deterministic RNG, cel materials, primitive builders,
// procedural canvas utilities and shared render/simulation uniforms.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t) => t * t * (3 - 2 * t);
export const fract = (x) => x - Math.floor(x);

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Render layers.  MAIN receives the ink outline pass; the others are exempt so
// water, glass, foliage fragments, rain and glows stay clean and luminous.
export const LAYER = {
  MAIN: 0,
  FX: 1,
  WATER: 2,
  GLASS: 3,
  RAIN: 4,
  DECAL: 5,
  TINY: 6, // small details: colour pass only (no ink outline, no reflection re-render)
};

export function setLayer(obj, layer) {
  obj.traverse((o) => { o.layers.set(layer); });
  return obj;
}

export const PAL = {
  ink: 0x153740,
  inkSoft: 0x2c555c,
  concrete: 0xdce4dc,
  concreteLight: 0xf0f2e9,
  concreteMid: 0xb9c8c4,
  concreteDark: 0x8fa8a5,
  concreteShadow: 0x6f8f8e,
  foam: 0xf4fbf6,
  white: 0xfafbf5,
  cream: 0xf5edda,
  paper: 0xf2ead1,
  sky: 0xd8f2f0,
  skyHigh: 0xa9deeb,
  water: 0x58c5c3,
  waterLight: 0x9ce6dd,
  waterDeep: 0x1d7f92,
  teal: 0x3a8d94,
  tealDark: 0x235b64,
  tealMid: 0x2f747d,
  roof: 0x52777e,
  roofDark: 0x365862,
  roofRust: 0x99664e,
  rust: 0x9e5a3b,
  rustLight: 0xc98156,
  orange: 0xee8441,
  orangeDeep: 0xda6731,
  coral: 0xd9573f,
  red: 0xd74d43,
  redDeep: 0xb53a34,
  yellow: 0xf4c544,
  gold: 0xffd68a,
  brass: 0xd6aa5e,
  wood: 0xb48a5a,
  woodLight: 0xd0aa76,
  woodDark: 0x7a5a3c,
  woodWet: 0x5c4734,
  iron: 0x29383e,
  ironMid: 0x42575d,
  grass: 0x7bbd6b,
  grassLight: 0x9bd27e,
  grassDark: 0x4f9560,
  leaf: 0x5eb56a,
  leafDark: 0x39855a,
  leafLight: 0xa3d578,
  pine: 0x3c7b66,
  pink: 0xe79a9b,
  lilac: 0x9b94c7,
  navy: 0x34566b,
  grey: 0x99a9aa,
  silver: 0xb8c4c5,
};

// ---------- cel shading ramps ----------
function ramp(values) {
  const data = new Uint8Array(values.length * 4);
  values.forEach((v, i) => {
    data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255;
  });
  const tex = new THREE.DataTexture(data, values.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
// dot(N,L) is mapped to 0..1.  The first four entries cover back-facing light.
export const GRAD = {
  soft: ramp([0, 0, 0, 0, 68, 108, 148, 184, 214, 237, 251, 255]),
  standard: ramp([0, 0, 0, 0, 50, 90, 133, 174, 209, 234, 250, 255]),
  bright: ramp([0, 0, 0, 0, 98, 140, 178, 209, 231, 246, 255, 255]),
  deep: ramp([0, 0, 0, 0, 34, 70, 106, 144, 182, 216, 240, 255]),
  foliage: ramp([0, 0, 0, 0, 42, 76, 114, 152, 188, 220, 243, 255]),
};

export function toon(color = 0xffffff, opts = {}) {
  const { grad = 'standard', ...rest } = opts;
  return new THREE.MeshToonMaterial({ color, gradientMap: GRAD[grad], ...rest });
}

export function basic(color = 0xffffff, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}

export function glowMat(color = 0xffe8b0, opacity = 1, opts = {}) {
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, ...opts,
  });
}

export function glassMat(tint = 0xd6f2f0, opacity = 0.16, opts = {}) {
  return new THREE.MeshPhongMaterial({
    color: tint, specular: 0xffffff, shininess: 130,
    transparent: true, opacity, depthWrite: false,
    side: THREE.DoubleSide, ...opts,
  });
}

export function silverMat(color = 0xbfcbcc, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.36, metalness: 0.5, ...opts,
  });
}

// ---------- canvas texture utilities ----------
export function canvasTex(w, h, draw, opts = {}) {
  const { srgb = true, repeat = null, wrap = false, aniso = 4, name = '' } = opts;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap || repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  t.name = name;
  t.needsUpdate = true;
  return t;
}

export function repeatTex(tex, rx, ry) {
  const t = tex.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export const FONT = {
  sans: '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif',
  serif: '"SimSun", "Songti SC", "Noto Serif SC", serif',
  hand: '"KaiTi", "STKaiti", "FangSong", "Microsoft YaHei", serif',
  display: '"Microsoft YaHei", "SimHei", "Segoe UI", sans-serif',
  mono: '"Consolas", "Cascadia Mono", monospace',
};

// ---------- shared simulation uniforms ----------
export const U = {
  time: { value: 0 },
  cloud: { value: 0 },
  rain: { value: 0.65 },
  gustFront: { value: new THREE.Vector4(-999, 0, 0, 0) }, // s-front, strength, dirX, dirZ
  rainSlant: { value: new THREE.Vector2(0.12, 0.04) },
};

// ---------- geometry helpers ----------
export function grp(parent, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  if (parent) parent.add(g);
  return g;
}

export function box(parent, w, h, d, material, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function boxB(parent, w, h, d, material, x = 0, yBase = 0, z = 0, o = {}) {
  return box(parent, w, h, d, material, x, yBase + h / 2, z, o);
}

export function roundedBox(parent, w, h, d, radius, material, x = 0, y = 0, z = 0, o = {}) {
  const rr = Math.min(radius, Math.min(w, h, d) * 0.48);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, o.segments || 3, rr), material);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function cyl(parent, rt, rb, h, seg, material, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, o.hseg || 1, o.open || false), material);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function sphere(parent, r, material, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.ws || 14, o.hs || 10), material);
  m.position.set(x, y, z);
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz ?? 1);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function torus(parent, r, tube, material, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, o.rseg || 8, o.tseg || 24, o.arc || TAU), material);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function tube(parent, pts, radius, material, o = {}) {
  const curve = (pts instanceof THREE.Curve) ? pts : new THREE.CatmullRomCurve3(
    pts.map(p => p instanceof THREE.Vector3 ? p : new THREE.Vector3(...p)), !!o.closed, o.type || 'catmullrom', o.tension ?? 0.5
  );
  const geo = new THREE.TubeGeometry(curve, o.seg || Math.max(12, pts.length * 5), radius, o.rseg || 5, !!o.closed);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

// Catenary-ish drooping cable between two points.
export function cable(parent, a, b, sag, radius, material, o = {}) {
  const A = a.isVector3 ? a : new THREE.Vector3(...a);
  const B = b.isVector3 ? b : new THREE.Vector3(...b);
  const n = o.seg || 14;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    pts.push(new THREE.Vector3(
      lerp(A.x, B.x, f),
      lerp(A.y, B.y, f) - 4 * sag * f * (1 - f),
      lerp(A.z, B.z, f)
    ));
  }
  return tube(parent, pts, radius, material, { seg: o.tubeSeg || 36, rseg: o.rseg || 4, cast: o.cast !== false, recv: o.recv !== false });
}

// A vertical plane facing +Z unless rotated.
export function plane(parent, w, h, material, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, o.wseg || 1, o.hseg || 1), material);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast === true;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function groundRect(parent, x0, x1, z0, z1, y, material, o = {}) {
  const w = x1 - x0, d = z1 - z0;
  const geo = new THREE.PlaneGeometry(w, d, o.wseg || 1, o.hseg || 1);
  geo.rotateX(-Math.PI / 2);
  // Map UVs in world units so large slabs tile without stretching.
  if (o.tile) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * (w / o.tile), uv.getY(i) * (d / o.tile));
    }
  }
  const m = new THREE.Mesh(geo, material);
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = o.recv !== false;
  m.castShadow = o.cast === true;
  if (parent) parent.add(m);
  return m;
}

// Flat mesh from a polygon given as [[x,z], ...]. Mostly used for decks and signs.
export function flatShape(points, material, y = 0) {
  const shape = new THREE.Shape();
  points.forEach(([x, z], i) => { if (i === 0) shape.moveTo(x, z); else shape.lineTo(x, z); });
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

export function instanced(parent, geo, mat, count) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.frustumCulled = false;
  m.castShadow = false; m.receiveShadow = false;
  if (parent) parent.add(m);
  return m;
}

// ---------- soft glow sprites ----------
let _glowTex = null;
export function glowTex() {
  if (_glowTex) return _glowTex;
  _glowTex = canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.62)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  return _glowTex;
}

export function sprite(parent, color, scale, x, y, z, opacity = 1, additive = true) {
  const mat = new THREE.SpriteMaterial({
    map: glowTex(), color, transparent: true, opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: false, toneMapped: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(scale, scale, 1);
  s.position.set(x, y, z);
  s.layers.set(LAYER.FX);
  if (parent) parent.add(s);
  return s;
}

// ---------- additive volumetric-looking light shafts ----------
let _beamTex = null;
function beamTex() {
  if (_beamTex) return _beamTex;
  _beamTex = canvasTex(128, 32, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1), v = y / (h - 1);
        const a = Math.pow(Math.sin(Math.PI * u), 0.8) * Math.pow(Math.sin(Math.PI * v), 1.5);
        const i = (y * w + x) * 4;
        img.data[i] = 255; img.data[i + 1] = 255; img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }, { srgb: false });
  return _beamTex;
}

export function addBeam(parent, a, b, w0, w1, color, opacity, ctx, kind = 'room') {
  const A = a.isVector3 ? a.clone() : new THREE.Vector3(...a);
  const B = b.isVector3 ? b.clone() : new THREE.Vector3(...b);
  const axis = B.clone().sub(A);
  const len = axis.length();
  if (len < 0.02) return null;
  axis.normalize();
  const ref = Math.abs(axis.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const s1 = new THREE.Vector3().crossVectors(axis, ref).normalize();
  const s2 = new THREE.Vector3().crossVectors(axis, s1).normalize();
  const pos = [], uvs = [], idx = [];
  function quad(side) {
    const base = pos.length / 3;
    const p = (u, v) => A.clone().addScaledVector(axis, v).addScaledVector(side, u * lerp(w0, w1, v));
    const corners = [p(-0.5, 0), p(0.5, 0), p(0.5, 1), p(-0.5, 1)];
    const uv = [[0, 0], [0, 1], [1, 1], [1, 0]];
    corners.forEach((c, i) => { pos.push(c.x, c.y, c.z); uvs.push(uv[i][0], uv[i][1]); });
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  quad(s1); quad(s2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({
    map: beamTex(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    toneMapped: false, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.layers.set(LAYER.FX);
  parent.add(mesh);
  if (ctx) {
    ctx.shaftMats = ctx.shaftMats || [];
    ctx.shaftMats.push({ mat, kind, base: opacity });
  }
  return mesh;
}
