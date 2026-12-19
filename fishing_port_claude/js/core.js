// Core utilities: palette, deterministic RNG, texture helpers, toon material factory,
// primitive helpers and shared simulation uniforms.
import * as THREE from 'three';

export const L = { MAIN: 0, FX: 1, WATER: 2 };

export function setLayer(obj, layer) {
  obj.traverse((o) => { o.layers.set(layer); });
  return obj;
}

// ---------- deterministic RNG ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const easeInOut = (t) => t * t * (3 - 2 * t);
export const TAU = Math.PI * 2;

// ---------- canvas texture helper ----------
export function canvasTex(w, h, draw, { srgb = true, repeat = null, wrap = null, aniso = 4 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) { t.wrapS = wrap; t.wrapT = wrap; }
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// ---------- toon gradient maps ----------
function gradientTex(vals) {
  const data = new Uint8Array(vals.length * 4);
  vals.forEach((v, i) => { data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(data, vals.length, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
// coord.x = dotNL * 0.5 + 0.5 ; indices 0..3 are back-facing (0), 4..11 shaded bands
export const GRAD = {
  std: gradientTex([0, 0, 0, 0, 96, 168, 220, 244, 252, 255, 255, 255]),
  soft: gradientTex([0, 0, 0, 0, 130, 170, 210, 236, 248, 252, 255, 255]),
  round: gradientTex([0, 0, 0, 0, 70, 140, 196, 230, 246, 252, 255, 255]),
};

// ---------- shared simulation uniforms ----------
export const SIM = {
  t: 0,
  sunDir: new THREE.Vector3(0.52, 0.74, 0.42).normalize(),
  cloud: 0,          // 0..1 cloud cover on the sun
  rain: 0.65,        // 0..1 rain intensity
  gust: 0,           // legacy scalar (peak at dock) for shaders
  exportMode: false,
};

export const U = {
  time: { value: 0 },
  cloud: { value: 0 },
  rain: { value: 0.65 },
  sunDir: { value: SIM.sunDir.clone() },
  gustFront: { value: new THREE.Vector4(-999, -999, 0, 0) }, // x,z = front origin (peak), radius, strength
};

// ---------- material factory ----------
export function toon(color = 0xffffff, opts = {}) {
  const { grad = 'std', ...rest } = opts;
  const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD[grad], ...rest });
  return m;
}
export function basic(color = 0xffffff, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}
export function glow(color = 0xffffff, opacity = 1, opts = {}) {
  // additive emissive material (no lighting)
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, ...opts,
  });
}

export const PAL = {
  ink: 0x14343e,
  concrete: 0xd7ddd8,
  concreteDark: 0xaebcb8,
  concreteWet: 0x9fb3b1,
  water: 0x58c4c8,
  waterDeep: 0x2e93a3,
  waterLight: 0xa6e6dd,
  white: 0xf6f8f4,
  cream: 0xf1ead9,
  teal: 0x3f8d93,
  tealDark: 0x2c666e,
  roof: 0x567f88,
  roofRust: 0x9a6a50,
  coral: 0xe06a45,
  orange: 0xf18c3f,
  yellow: 0xf2c53d,
  gold: 0xffd98a,
  iron: 0x2a3238,
  rust: 0x9a5a3c,
  wood: 0xb08a5e,
  woodDark: 0x7a5c3f,
  grass: 0x7fbf6a,
  grassDark: 0x4f9a5c,
  leaf: 0x5cb86a,
  red: 0xd94f45,
  navy: 0x31556a,
};

// ---------- primitive helpers ----------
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
// box with bottom at yBase
export function boxB(parent, w, h, d, material, x = 0, yBase = 0, z = 0, o = {}) {
  return box(parent, w, h, d, material, x, yBase + h / 2, z, o);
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.ws || 16, o.hs || 12), material);
  m.position.set(x, y, z);
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function torus(parent, r, tube, material, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, o.rseg || 8, o.tseg || 20, o.arc || TAU), material);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

export function tube(parent, pts, radius, material, o = {}) {
  const curve = (pts instanceof THREE.Curve) ? pts : new THREE.CatmullRomCurve3(pts.map(p => p instanceof THREE.Vector3 ? p : new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, o.seg || Math.max(12, pts.length * 4), radius, o.rseg || 6, o.closed || false);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (parent) parent.add(m);
  return m;
}

// plane lying on the ground (XZ), with optional width/height in world units
export function groundRect(parent, x0, x1, z0, z1, y, material, o = {}) {
  const w = x1 - x0, d = z1 - z0;
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = o.recv !== false;
  m.castShadow = !!o.cast;
  if (parent) parent.add(m);
  return m;
}

// soft radial sprite texture (for glows)
let _glowTex = null;
export function glowTex() {
  if (_glowTex) return _glowTex;
  _glowTex = canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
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
  s.layers.set(L.FX);
  if (parent) parent.add(s);
  return s;
}
