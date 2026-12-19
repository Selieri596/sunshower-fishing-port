// The living details: harbor cat, gull flock, underwater fish, numbered buoys,
// the departing boat and its wake, a far breakwater, and all the small drips.
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, box, roundedBox, cyl, sphere, torus, tube, plane, grp, sprite, setLayer,
  canvasTex, repeatTex, mulberry32, clamp, lerp, smoothstep, easeInOut, TAU, U,
} from './core.js';
import * as T from './textures.js';
import { LAYOUT, BOATS } from './layout.js';
import { CAT_TRIP_STARTS } from './sim.js';
import { addFoamSprite } from './world.js';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

const Y = LAYOUT.base.topY;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ================================================================ far breakwater & tiny distant boat
export function buildFarHarbor(scene, ctx) {
  const root = grp(scene, 0, 0, 0);
  const pale = toon(0xa9c8cf, { grad: 'soft' });
  const pale2 = toon(0x93b5bf, { grad: 'standard' });
  const mid = toon(0x8eafb7, { grad: 'soft' });
  // long, low, hazy breakwater near the far rim of the water
  box(root, 5.4, 0.55, 0.42, pale, -0.7, 0.2, -11.5);
  box(root, 5.5, 0.13, 0.52, pale2, -0.7, 0.5, -11.5);
  box(root, 4.9, 0.18, 0.65, mid, -0.8, 0.08, -11.48);
  // western low blocks and a small beacon
  for (let i = 0; i < 3; i++) box(root, 0.72, 0.24 + i * 0.05, 0.44, pale, -3.8 + i * 0.8, 0.16, -11.42 - i * 0.035);
  cyl(root, 0.04, 0.055, 0.58, 7, pale2, 2.14, 0.82, -11.5);
  cyl(root, 0.11, 0.11, 0.09, 10, pale, 2.14, 1.13, -11.5);
  sphere(root, 0.075, toon(0xe9ab90, { grad: 'bright', emissive: 0xdb7757, emissiveIntensity: 0.5 }), 2.14, 1.2, -11.5, { ws: 9, hs: 6 });
  // a second tiny detached mole further east, almost lost in the haze
  for (let i = 0; i < 3; i++) box(root, 1.15, 0.34, 0.3, pale, 2.9 + i * 1.16, 0.15, -11.68 + i * 0.03);

  // tiny hazy boat beyond the outer loop
  const fb = grp(root, 2.3, 0.02, -11.72);
  const hull = toon(0x83a7b2, { grad: 'soft' });
  const cabin = toon(0xb7cfd2, { grad: 'soft' });
  const dark = toon(0x63838d, { grad: 'standard' });
  // narrow waterline hull
  sphere(fb, 1, hull, 0, 0.1, 0, { ws: 14, hs: 8, sx: 0.56, sy: 0.085, sz: 0.17 });
  box(fb, 0.74, 0.11, 0.27, hull, 0, 0.12, 0);
  box(fb, 0.26, 0.19, 0.22, cabin, -0.05, 0.26, 0);
  box(fb, 0.31, 0.035, 0.26, dark, -0.05, 0.37, 0);
  box(fb, 0.025, 0.24, 0.025, dark, -0.13, 0.48, 0);
  box(fb, 0.022, 0.17, 0.022, dark, 0.13, 0.44, 0);
  tube(fb, [[-0.28, 0.15, 0], [-0.55, 0.28, 0.02], [-0.82, 0.35, 0]], 0.024, dark, { seg: 8, rseg: 4, cast: false });
  box(fb, 0.14, 0.12, 0.14, cabin, 0.18, 0.28, 0);
  // little pale wake streak behind
  const wk = plane(fb, 1.35, 0.28, new THREE.MeshBasicMaterial({ color: 0xedf9f3, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }), -0.95, 0.075, 0, { rx: -Math.PI / 2, rz: 0.0 });
  wk.layers.set(LAYER.FX);
  ctx.farBoat = fb;
  return root;
}

// ================================================================ numbered buoys & floats
function makeMarkerBuoy(root, ctx, x, z, num, scale, topColor, accentColor, phase) {
  const g = grp(root, x, 0.01, z);
  const body = toon(0xe9e7d4, { grad: 'soft' });
  const deep = toon(0x3e7078, { grad: 'standard' });
  const hi = toon(0xf5f4e4, { grad: 'bright' });
  // submerged dark skirt
  cyl(g, 0.22 * scale, 0.17 * scale, 0.42 * scale, 16, toon(0x2b5d67, { grad: 'deep' }), 0, -0.16 * scale, 0, { cast: false });
  // main float with painted stripe
  cyl(g, 0.25 * scale, 0.23 * scale, 0.3 * scale, 18, body, 0, 0.11 * scale, 0);
  torus(g, 0.252 * scale, 0.045 * scale, toon(topColor, { grad: 'standard' }), 0, 0.06 * scale, 0, { rx: Math.PI / 2, rseg: 7, tseg: 24 });
  torus(g, 0.248 * scale, 0.022 * scale, toon(accentColor, { grad: 'soft' }), 0, 0.225 * scale, 0, { rx: Math.PI / 2, rseg: 5, tseg: 22, cast: false });
  // rounded top buoyancy head
  sphere(g, 0.25 * scale, toon(topColor, { grad: 'bright' }), 0, 0.3 * scale, 0, { ws: 18, hs: 10, sy: 0.62 });
  sphere(g, 0.1 * scale, hi, 0, 0.43 * scale, 0, { ws: 10, hs: 6, sy: 0.8 });
  // faded number plates on both sides
  for (const s of [1, -1]) {
    const p = plane(g, 0.34 * scale, 0.34 * scale, basic(0xffffff, { map: T.texBuoyNum(num), transparent: true, alphaTest: 0.05, toneMapped: false, side: THREE.DoubleSide }), 0, 0.14 * scale, s * (0.244 * scale), { ry: s > 0 ? 0 : Math.PI });
    p.castShadow = false;
  }
  // lifting hoop, top ring & little shaft, rope collar
  torus(g, 0.085 * scale, 0.02 * scale, deep, 0, 0.51 * scale, 0, { rx: Math.PI / 2, rseg: 5, tseg: 16 });
  sphere(g, 0.035 * scale, deep, 0, 0.57 * scale, 0, { ws: 7, hs: 5 });
  cyl(g, 0.018 * scale, 0.022 * scale, 0.26 * scale, 6, deep, 0, 0.68 * scale, 0);
  sphere(g, 0.05 * scale, toon(accentColor, { grad: 'bright' }), 0, 0.82 * scale, 0, { ws: 8, hs: 6 });
  // a small faded pennant
  const flagShape = new THREE.Shape(); flagShape.moveTo(0, 0.08); flagShape.lineTo(0.25 * scale, 0.04); flagShape.lineTo(0.2 * scale, 0); flagShape.lineTo(0.24 * scale, -0.045); flagShape.lineTo(0, -0.035); flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), toon(topColor, { grad: 'standard', side: THREE.DoubleSide }));
  flag.position.set(0.018 * scale, 0.76 * scale, 0); flag.castShadow = false; g.add(flag);
  // encrusting weed at waterline
  for (let k = 0; k < 5; k++) {
    const a = k * 1.4 + 0.4;
    sphere(g, 0.04 * scale, toon(0x73966b, { grad: 'foliage' }), Math.cos(a) * 0.235 * scale, 0.015 * scale, Math.sin(a) * 0.235 * scale, { ws: 7, hs: 4, cast: false, sy: 0.5 });
  }
  // anchor chain sinking away beneath the surface
  tube(g, [[0, 0.02, 0], [0.1, -0.2, 0.04], [0.23, -0.55, 0.02], [0.2, -1.1, -0.05]], 0.016, toon(0x485a5a, { grad: 'deep' }), { seg: 10, rseg: 4, cast: false });
  addFoamSprite(ctx, x + 0.1, z + 0.06, 0.95 * scale + 0.3, 0.37);
  return { group: g, x, z, phase, scale };
}

function buildBuoys(scene, ctx) {
  ctx.buoys = [];
  const root = grp(scene, 0, 0, 0);
  ctx.buoys.push(makeMarkerBuoy(root, ctx, 5.2, -7.4, '07', 1.02, 0xe47441, 0xf3e7bf, 0.3));
  ctx.buoys.push(makeMarkerBuoy(root, ctx, 5.15, -1.15, '12', 0.9, 0xd95e44, 0xf4e9cf, 1.8));
  ctx.buoys.push(makeMarkerBuoy(root, ctx, 2.58, -5.15, '18', 0.82, 0x4d9398, 0xf6edd3, 3.1));
  // small loose float cluster bobbing near the centre of the basin
  const fg = grp(root, 5.25, 0, -3.62);
  const cols = [0xef8a42, 0xf4f0dc, 0x4aa5ac, 0xe97054];
  [[0, 0.1, 0], [0.25, 0.1, 0.08], [0.12, 0.1, -0.2], [0.42, 0.1, -0.18], [0.22, 0.1, 0.32]].forEach(([fx, fy, fz], i) => {
    sphere(fg, 0.085, toon(cols[i % cols.length], { grad: 'bright' }), fx, fy + 0.02, fz, { ws: 11, hs: 8, sy: 0.9 });
    torus(fg, 0.035, 0.012, toon(0x4b6062, { grad: 'deep' }), fx, fy + 0.09, fz, { rx: Math.PI / 2, rseg: 5, tseg: 12, cast: false });
  });
  ctx.floatCluster = { group: fg, x: 5.25, z: -3.62 };

  ctx.extraUpdaters = ctx.extraUpdaters || [];
  ctx.extraUpdaters.push((t) => {
    for (const b of ctx.buoys) {
      const w = ctx.wakeAt ? ctx.wakeAt(b.x, b.z, t) : 0;
      b.group.position.y = 0.01 + Math.sin(t * 1.5 + b.phase) * 0.036 + Math.sin(t * 2.3 + b.phase * 2.1) * 0.013 + w * 0.075;
      b.group.rotation.x = Math.sin(t * 1.24 + b.phase) * 0.11 + w * 0.22;
      b.group.rotation.z = Math.cos(t * 1.02 + b.phase * 1.4) * 0.1 + w * 0.17;
      b.group.position.x = b.x + Math.sin(t * 0.4 + b.phase) * 0.035;
      b.group.position.z = b.z + Math.cos(t * 0.33 + b.phase) * 0.035;
    }
    const f = ctx.floatCluster;
    const w = ctx.wakeAt ? ctx.wakeAt(f.x, f.z, t) : 0;
    f.group.position.y = Math.sin(t * 1.7 + 0.4) * 0.028 + w * 0.05;
    f.group.rotation.z = Math.sin(t * 1.2) * 0.13 + w * 0.2;
    f.group.position.x = f.x + Math.sin(t * 0.31) * 0.04;
    f.group.position.z = f.z + Math.cos(t * 0.27) * 0.04;
  });
}

// ================================================================ fish schools
export function buildFish(scene, ctx) {
  const root = ctx.lifeRoot || grp(scene, 0, 0, 0);
  ctx.lifeRoot = root;
  const body = new THREE.SphereGeometry(1, 8, 6);
  body.scale(0.085, 0.045, 0.03);
  const tail = new THREE.ConeGeometry(0.045, 0.085, 4);
  tail.rotateZ(Math.PI / 2); tail.scale(1, 0.5, 1); tail.translate(-0.118, 0, 0);
  const fin = new THREE.ConeGeometry(0.026, 0.05, 3);
  fin.scale(1, 1, 0.4); fin.translate(-0.015, 0.06, 0);
  const fishGeo = mergeGeometries([body.toNonIndexed(), tail.toNonIndexed(), fin.toNonIndexed()], false);
  fishGeo.computeVertexNormals();
  const schools = [
    { center: V(9.9, -0.92, 0.55), rx: 1.28, rz: 0.86, n: 17, speed: 0.5, dir: 1, cols: [0xbfdce4, 0x8fc5d2, 0xeaf1ec, 0xeab167, 0x7fb4c4, 0xf0c070], seed: 21 },
    { center: V(5.35, -1.0, 0.15), rx: 1.35, rz: 0.9, n: 12, speed: -0.64, dir: -1, cols: [0x9bcbd7, 0xe9f0e7, 0xf1b467, 0x7ab4c2, 0xf2cd88], seed: 33 },
    { center: V(2.0, -0.92, -5.4), rx: 1.0, rz: 0.72, n: 9, speed: 0.76, dir: 1, cols: [0xa9d7df, 0xf2c068, 0xe7efe4], seed: 47 },
    { center: V(3.4, -0.82, 1.25), rx: 0.72, rz: 0.44, n: 7, speed: 0.65, dir: 1, cols: [0xb6dbe1, 0xf0b765, 0xeaf0d9], seed: 53 },
  ];
  ctx.fishSchools = [];
  for (const sc of schools) {
    const mat = toon(0xffffff, { grad: 'bright' });
    const inst = new THREE.InstancedMesh(fishGeo, mat, sc.n);
    inst.frustumCulled = false; inst.castShadow = false; inst.receiveShadow = false;
    inst.layers.set(LAYER.FX);
    const rng = mulberry32(sc.seed);
    const fish = [];
    const col = new THREE.Color();
    for (let i = 0; i < sc.n; i++) {
      col.set(sc.cols[(rng() * sc.cols.length) | 0]);
      inst.setColorAt(i, col);
      fish.push({ r: 0.5 + rng() * 0.55, a0: rng() * TAU, yOff: (rng() - 0.5) * 0.24, size: 0.72 + rng() * 0.62, phase: rng() * TAU, wob: 0.5 + rng() });
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst);
    ctx.fishSchools.push({ inst, ...sc, fish });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
  ctx.extraUpdaters = ctx.extraUpdaters || [];
  ctx.extraUpdaters.push((t, camera) => {
    const cam = camera.position;
    const lowCam = cam.y < 1.45 && cam.x > 6.5;
    for (const sc of ctx.fishSchools) {
      for (let i = 0; i < sc.fish.length; i++) {
        const f = sc.fish[i];
        const a = f.a0 + t * sc.speed * (0.82 + 0.3 * Math.sin(f.phase)) + Math.sin(t * 0.31 + f.phase) * 0.22;
        const rx = sc.rx * f.r, rz = sc.rz * f.r;
        let x = sc.center.x + Math.cos(a) * rx + Math.sin(t * 0.72 + f.phase) * 0.11;
        let z = sc.center.z + Math.sin(a) * rz + Math.cos(t * 0.88 + f.phase * 1.3) * 0.11;
        let y = sc.center.y + f.yOff + Math.sin(t * 1.08 + f.phase * 2.0) * 0.05;
        // scatter when the viewer comes close to the cutaway
        const dx = x - cam.x, dz = z - cam.z, dy = y - cam.y;
        const dist = Math.hypot(dx, dz, dy * 0.65);
        const near = lowCam ? 8.8 : 2.4;
        if (dist < near) {
          const scatter = smoothstep(near, near * 0.3, dist);
          const inv = 1 / (Math.hypot(dx, dz) + 0.06);
          x += dx * inv * scatter * 0.92;
          z += dz * inv * scatter * 0.92;
          y -= scatter * 0.1 + scatter * 0.03 * Math.sin(f.phase * 2.1) * (i % 2 ? 1 : -1);
        }
        // heading from a slightly-future point on the ellipse
        const a2 = a + 0.09;
        let x2 = sc.center.x + Math.cos(a2) * rx, z2 = sc.center.z + Math.sin(a2) * rz;
        const yaw = Math.atan2(-(z2 - z), x2 - x) + Math.sin(t * 8.5 + f.phase) * 0.17;
        e.set(0, yaw, 0, 'YXZ'); q.setFromEuler(e);
        p.set(x, y, z);
        const sz = f.size * 1.25;
        s.set(sz, sz, sz);
        m.compose(p, q, s);
        sc.inst.setMatrixAt(i, m);
      }
      sc.inst.instanceMatrix.needsUpdate = true;
    }
  });
}

// ================================================================ gulls
function makeGull(ctx, scale = 1.3) {
  const g = new THREE.Group();
  const white = toon(0xfafaf4, { grad: 'bright', side: THREE.DoubleSide });
  const wingMat = toon(0xeef2ea, { grad: 'bright', side: THREE.DoubleSide });
  const grey = toon(0xcfd9dc, { grad: 'soft', side: THREE.DoubleSide });
  const dark = toon(0x8ea4a9, { grad: 'standard' });
  const orange = toon(0xf0a03e, { grad: 'soft' });
  // body
  const body = sphere(g, 1, white, 0, 0, 0, { ws: 12, hs: 9 });
  body.scale.set(0.165, 0.068, 0.075);
  sphere(g, 0.07, white, 0.055, 0.01, 0, { ws: 10, hs: 7 });
  // tail (folded fan)
  const tg = new THREE.Shape(); tg.moveTo(0, 0.055); tg.lineTo(-0.19, 0.085); tg.lineTo(-0.2, -0.02); tg.lineTo(-0.11, -0.075); tg.lineTo(0, -0.05); tg.closePath();
  const tailGeo = new THREE.ShapeGeometry(tg); tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, grey); tail.position.set(-0.12, 0.025, 0); tail.castShadow = false; g.add(tail);
  // head
  const head = grp(g, 0.125, 0.06, 0);
  sphere(head, 0.058, white, 0, 0, 0, { ws: 12, hs: 9 });
  sphere(head, 0.041, white, -0.035, -0.02, 0, { ws: 9, hs: 7 });
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.075, 7), orange);
  beak.rotation.z = -Math.PI / 2; beak.position.set(0.075, -0.012, 0); beak.castShadow = false; head.add(beak);
  sphere(head, 0.009, dark, 0.034, 0.014, 0.036, { ws: 6, hs: 4, cast: false });
  sphere(head, 0.009, dark, 0.034, 0.014, -0.036, { ws: 6, hs: 4, cast: false });
  // grey mantle patch
  sphere(g, 0.085, grey, -0.02, 0.04, 0, { ws: 8, hs: 5, sx: 1.0, sy: 0.35, sz: 0.8, cast: false });
  // legs
  for (const s of [-1, 1]) {
    cyl(g, 0.008, 0.01, 0.095, 5, orange, 0.0, -0.09, s * 0.026, { cast: false });
    box(g, 0.06, 0.012, 0.032, orange, 0.022, -0.14, s * 0.026, { cast: false });
  }
  // wings: built with span along +Z (then mirrored for the left)
  const ws = new THREE.Shape();
  ws.moveTo(0.08, -0.01); ws.lineTo(0.15, 0.13); ws.lineTo(0.11, 0.34); ws.lineTo(0.015, 0.55);
  ws.lineTo(-0.07, 0.54); ws.lineTo(-0.075, 0.36); ws.lineTo(-0.135, 0.17); ws.lineTo(-0.1, -0.015); ws.closePath();
  const wingGeo = new THREE.ShapeGeometry(ws, 6);
  wingGeo.rotateX(-Math.PI / 2);
  const wingR = grp(g, 0.02, 0.035, 0.04);
  const wr = new THREE.Mesh(wingGeo, wingMat); wr.castShadow = false; wingR.add(wr);
  // dark tips
  sphere(wingR, 1, dark, -0.02, 0.004, 0.475, { ws: 8, hs: 4, sx: 0.026, sy: 0.007, sz: 0.037, cast: false });
  const wingL = grp(g, 0.02, 0.035, -0.04);
  const wlGeo = wingGeo.clone(); wlGeo.scale(1, 1, -1);
  const wl = new THREE.Mesh(wlGeo, wingMat); wl.castShadow = false; wingL.add(wl);
  sphere(wingL, 1, dark, -0.02, 0.004, -0.475, { ws: 8, hs: 4, sx: 0.026, sy: 0.007, sz: 0.037, cast: false });
  g.userData = { wings: [wingR, wingL], head, body, tail };
  g.scale.setScalar(scale);
  setLayer(g, LAYER.FX);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return g;
}

function setGullWings(g, elevation = 0.15, fold = 0) {
  const { wings } = g.userData;
  const [r, l] = wings;
  r.rotation.set(-(elevation * (1 - fold) + fold * 1.14), -fold * 0.92, 0);
  l.rotation.set(elevation * (1 - fold) + fold * 1.14, fold * 0.92, 0);
}

export function buildGulls(scene, ctx) {
  const root = ctx.lifeRoot || grp(scene, 0, 0, 0);
  ctx.gulls = { flock: [], perched: [] };
  const flockSpecs = [
    { cx: 0.4, cz: -1.6, R: 6.0, y: 5.8, w: 0.25, ph: 0.3, fl: 0.82, scale: 1.42 },
    { cx: 1.0, cz: -2.2, R: 7.8, y: 6.8, w: 0.2, ph: 2.1, fl: 1.0, scale: 1.28 },
    { cx: -0.5, cz: 1.0, R: 5.0, y: 4.9, w: 0.3, ph: 4.0, fl: 0.76, scale: 1.24 },
    { cx: 2.4, cz: -4.0, R: 6.8, y: 7.6, w: 0.18, ph: 5.2, fl: 1.08, scale: 1.36 },
    { cx: 0.2, cz: 2.6, R: 8.4, y: 5.2, w: 0.16, ph: 1.2, fl: 0.68, scale: 1.16 },
    { cx: 4.0, cz: 0.1, R: 5.2, y: 8.2, w: 0.23, ph: 3.2, fl: 0.9, scale: 1.22 },
    { cx: -2.5, cz: -3.6, R: 4.2, y: 6.0, w: 0.27, ph: 0.1, fl: 0.86, scale: 1.12 },
  ];
  for (const s of flockSpecs) {
    const g = makeGull(ctx, s.scale); root.add(g);
    ctx.gulls.flock.push({ group: g, ...s });
  }
  // perches: bollard by the steps (the star of the close-up), boat roofs, the lamp ring, a buoy and the breakwater top
  const perches = [
    { id: 'bollard', x: 6.62, y: 2.145, z: 4.69, yaw: -1.0, react: 2.8, scale: 1.38, kind: 'bollard' },
    { id: 'boatB', x: 0.02, y: 1.98, z: 2.38, yaw: 0.42, react: 2.0, scale: 1.2, kind: 'boat' },
    { id: 'boatC', x: -2.62, y: 2.09, z: -2.24, yaw: 1.7, react: 2.0, scale: 1.14, kind: 'boat' },
    { id: 'water', x: 5.12, y: 0.055, z: -2.35, yaw: 1.05, react: 2.4, scale: 1.26, kind: 'water' },
    { id: 'lamp', x: 8.68, y: 6.13, z: 5.52, yaw: 2.35, react: 2.0, scale: 1.03, kind: 'lamp' },
    { id: 'rock', x: 0.35, y: 1.66, z: -7.48, yaw: 1.2, react: 2.3, scale: 1.12, kind: 'rock' },
  ];
  for (const p of perches) {
    const g = makeGull(ctx, p.scale); root.add(g);
    ctx.gulls.perched.push({ group: g, ...p, state: 'perched', trigT: -999, endT: -999, awayX: 1, awayZ: 0.6, headYaw: 0, baseHeadY: 0 });
  }
  ctx.resetFns = ctx.resetFns || [];
  ctx.resetFns.push(() => {
    for (const p of ctx.gulls.perched) { p.state = 'perched'; p.trigT = -999; p.endT = -999; }
  });
  ctx.extraUpdaters = ctx.extraUpdaters || [];
  const tmp = V(), tmp2 = V();
  ctx.extraUpdaters.push((t, camera, env) => {
    // ----- gliding flock
    for (const s of ctx.gulls.flock) {
      const a = s.ph + t * s.w;
      const x = s.cx + Math.cos(a) * s.R, z = s.cz + Math.sin(a) * s.R * 0.72;
      const y = s.y + Math.sin(t * 0.55 + s.ph) * 0.66 + Math.sin(t * 1.3 + s.ph * 2) * 0.18;
      const dx = -Math.sin(a) * s.w * s.R, dz = Math.cos(a) * s.w * s.R * 0.72;
      const yaw = Math.atan2(-dz, dx);
      const g = s.group;
      g.position.set(x, y, z);
      g.rotation.order = 'YXZ';
      g.rotation.set(0.26 * Math.sign(s.w) + Math.sin(t * 0.7 + s.ph) * 0.09, yaw, Math.sin(t * 0.55 + s.ph) * 0.07 + 0.05);
      const cycle = 0.5 + 0.5 * Math.sin(t * 0.48 + s.ph * 1.65);
      const flapping = smoothstep(0.5, 0.82, cycle);
      const elev = 0.11 + Math.sin(t * s.fl * 6.4 + s.ph * 3) * (0.12 + 0.46 * flapping);
      setGullWings(g, elev, 0);
      g.userData.head.rotation.y = Math.sin(t * 0.8 + s.ph) * 0.28;
      g.userData.head.rotation.z = Math.sin(t * 1.1 + s.ph * 2) * 0.08;
    }
    // ----- perched gulls & reaction to a close camera
    for (const p of ctx.gulls.perched) {
      const g = p.group;
      const camPos = camera.position;
      const bob = p.kind === 'water' ? Math.sin(t * 1.5 + 1.3) * 0.025 : (p.kind === 'boat' ? Math.sin(t * 1.1 + p.x) * 0.016 : 0);
      const perch = tmp.set(p.x, p.y + bob - 0.02, p.z);
      if (p.state === 'perched') {
        const d = camPos.distanceTo(perch);
        if (d < p.react && t - p.endT > 2.2) {
          p.state = 'flee'; p.trigT = t;
          const ax = p.x - camPos.x, az = p.z - camPos.z;
          const l = Math.hypot(ax, az) || 1;
          p.awayX = ax / l; p.awayZ = az / l;
          if (Math.abs(p.awayX) + Math.abs(p.awayZ) < 0.2) { p.awayX = 0.6; p.awayZ = -0.8; }
        }
      } else if (p.state === 'flee') {
        if ((t - p.trigT) / 4.2 >= 1) { p.state = 'perched'; p.endT = t; }
      }
      if (p.state === 'flee') {
        const age = t - p.trigT;
        const f = clamp(age / 4.2, 0, 1);
        const away = tmp2.set(p.awayX, 0, p.awayZ);
        const side = new THREE.Vector3(-away.z, 0, away.x);
        const rad = Math.sin(Math.PI * f) * 1.48;
        const ang = f * TAU * 1.04;
        const up = smoothstep(0, 0.2, f) * (1 - smoothstep(0.82, 1, f));
        const off = 0.92 * smoothstep(0, 0.22, f) * (1 - smoothstep(0.7, 1, f));
        const fwd = rad * (0.72 + 0.28 * Math.cos(ang));
        const sideOff = rad * 0.42 * Math.sin(ang);
        const px = p.x + away.x * (off + fwd) + side.x * sideOff;
        const pz = p.z + away.z * (off + fwd) + side.z * sideOff;
        const py = p.y + 0.045 * smoothstep(0, 0.2, f) * (1 - smoothstep(0.8, 1, f)) + up * (1.1 + 0.34 * Math.sin(f * Math.PI));
        g.position.set(px, py, pz);
        // heading from a second, slightly later point on the same arc
        const fe = clamp(f + 0.008, 0, 1);
        const re = Math.sin(Math.PI * fe) * 1.48, ae = fe * TAU * 1.04;
        const fwe = re * (0.72 + 0.28 * Math.cos(ae)), soe = re * 0.42 * Math.sin(ae);
        const offe = 0.92 * smoothstep(0, 0.22, fe) * (1 - smoothstep(0.7, 1, fe));
        const wdx = away.x * (offe + fwe - off - fwd) + side.x * (soe - sideOff);
        const wdz = away.z * (offe + fwe - off - fwd) + side.z * (soe - sideOff);
        g.rotation.order = 'YXZ';
        g.rotation.set(0.22 * Math.sin(f * TAU), Math.atan2(-wdz, wdx), 0);
        const elev = Math.sin(age * 23) * 0.92 + 0.12;
        setGullWings(g, elev, 0);
        g.userData.head.rotation.set(0.1, 0, 0);
      } else {
        // idle on the perch
        g.position.set(p.x, p.y + bob, p.z);
        g.rotation.order = 'YXZ';
        g.rotation.set(p.kind === 'water' ? Math.sin(t * 1.35) * 0.06 : 0, p.yaw + Math.sin(t * 0.4 + p.x) * 0.12, 0);
        setGullWings(g, 0, 1);
        const look = Math.sin(t * 0.72 + p.x * 2.1) * 0.58 + Math.sin(t * 1.9 + p.z) * 0.2;
        g.userData.head.rotation.set(Math.sin(t * 0.9 + p.z) * 0.06, look, Math.sin(t * 0.9 + p.z) * 0.08);
        if (p.kind === 'water') g.position.y = p.y - 0.015 + bob;
      }
      g.updateMatrixWorld();
    }
  });
}

// ================================================================ harbor cat (pure function of time)
function makeCat(root, ctx) {
  const g = new THREE.Group();
  const orange = toon(0xe8954d, { grad: 'soft' });
  const orangeD = toon(0xc67533, { grad: 'standard' });
  const cream = toon(0xf7eed9, { grad: 'bright' });
  const dark = toon(0x3b302a, { grad: 'deep' });
  const pink = toon(0xe8a2a0, { grad: 'soft' });
  const body = grp(g, 0, 0, 0);
  const torso = sphere(body, 1, orange, 0, 0, 0, { ws: 14, hs: 9 });
  torso.scale.set(0.205, 0.088, 0.105);
  // tiger stripes
  for (const sx of [-0.12, -0.035, 0.06]) {
    const st = sphere(body, 1, orangeD, sx, 0.075, 0, { ws: 8, hs: 5, sx: 0.023, sy: 0.019, sz: 0.095, cast: false });
    st.rotation.x = 0.1;
  }
  // chest & belly
  sphere(body, 1, cream, 0.105, -0.025, 0, { ws: 11, hs: 7, sx: 0.085, sy: 0.07, sz: 0.084 });
  // head
  const head = grp(body, 0.205, 0.045, 0);
  sphere(head, 0.083, orange, 0, 0, 0, { ws: 14, hs: 9, sy: 0.92 });
  sphere(head, 1, cream, 0.06, -0.022, 0, { ws: 9, hs: 6, sx: 0.042, sy: 0.032, sz: 0.052 });
  sphere(head, 0.014, pink, 0.098, -0.012, 0, { ws: 7, hs: 5 });
  // ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.07, 4), orange);
    ear.position.set(-0.012, 0.073, s * 0.05); ear.rotation.x = s * 0.27; ear.castShadow = true; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.044, 4), pink);
    inner.position.set(-0.004, 0.067, s * 0.049); inner.rotation.x = s * 0.27; inner.castShadow = false; head.add(inner);
  }
  // eyes with highlights, nose, mouth
  for (const s of [-1, 1]) {
    sphere(head, 0.015, dark, 0.051, 0.014, s * 0.037, { ws: 8, hs: 6 });
    sphere(head, 0.0055, basic(0xffffff), 0.059, 0.022, s * 0.044, { ws: 5, hs: 4, cast: false });
    sphere(head, 0.0028, basic(0xfff5cf), 0.052, 0.018, s * 0.033, { ws: 4, hs: 3, cast: false });
    for (const wy of [-0.006, 0.011]) {
      tube(head, [[0.076, wy - 0.012, s * 0.036], [0.125, wy + 0.01, s * (0.075 + wy)], [0.155, wy - 0.005, s * (0.1 + wy)]], 0.0025, toon(0xfaf5e8, { grad: 'bright' }), { seg: 6, rseg: 3, cast: false });
    }
  }
  // forehead tabby M
  for (const s of [-1, 0, 1]) sphere(head, 1, orangeD, 0.02, 0.072, s * 0.02, { ws: 6, hs: 4, sx: 0.014, sy: 0.013, sz: 0.01, cast: false });
  // red collar & little bell
  torus(body, 0.082, 0.013, toon(0xc65543, { grad: 'standard' }), 0.145, 0.018, 0, { ry: 0.28, rx: Math.PI / 2 + 0.3, rseg: 5, tseg: 18, cast: false });
  sphere(body, 0.025, toon(0xe7c35e, { grad: 'bright' }), 0.16, -0.06, 0.0, { ws: 8, hs: 6 });
  // legs
  const legs = [];
  for (const [lx, lz] of [[0.115, 0.058], [0.115, -0.058], [-0.115, 0.058], [-0.115, -0.058]]) {
    const lg = grp(body, lx, -0.052, lz);
    cyl(lg, 0.025, 0.029, 0.105, 7, orange, 0, -0.04, 0);
    sphere(lg, 0.031, cream, 0.013, -0.098, 0, { ws: 8, hs: 5, sy: 0.6 });
    for (let t = 0; t < 3; t++) sphere(lg, 0.012, orangeD, 0.036, -0.1, (t - 1) * 0.015, { ws: 5, hs: 3, sx: 0.6, sy: 0.5, sz: 0.8, cast: false });
    legs.push(lg);
  }
  // tail
  const tail = grp(body, -0.19, 0.025, 0);
  const tc = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.085, 0.065, 0.025), V(-0.145, 0.15, 0.04), V(-0.12, 0.235, 0.025), V(-0.065, 0.19, -0.03)]);
  tube(tail, tc, 0.024, orange, { seg: 14, rseg: 6 });
  for (const u of [0.36, 0.56, 0.76]) {
    const p = tc.getPointAt(u);
    sphere(tail, 0.026, orangeD, p.x, p.y, p.z, { ws: 7, hs: 5, sx: 0.97, sy: 0.9, sz: 0.97, cast: false });
  }
  sphere(tail, 0.026, cream, -0.066, 0.192, -0.03, { ws: 8, hs: 5 });
  g.scale.setScalar(0.95);
  root.add(g);
  return { group: g, body, head, legs, tail, torso };
}

function buildCat(scene, ctx) {
  const root = ctx.lifeRoot || grp(scene, 0, 0, 0);
  ctx.lifeRoot = root;
  const cat = makeCat(root, ctx);
  const home = LAYOUT.catHome;
  const homeYaw = -0.72;
  const WALK = 0.78, RUN = 2.32, PAUSE = 0.55, TRIP_PERIOD = 64;
  const BASE = [[9.76, 6.62], [9.26, 7.28], [8.26, 7.92], [6.9, 8.19], [5.5, 8.36], [4.08, 8.55], [2.66, 8.62], [1.48, 8.86]];
  const REACH = [2, 4, 3];
  const cache = new Map();
  function makeTrip(j, cycle) {
    const key = j + '|' + cycle;
    if (cache.has(key)) return cache.get(key);
    const rng = mulberry32(830 + j * 47 + cycle * 113);
    const reach = REACH[(j + cycle * 3) % REACH.length];
    const pts = [];
    let total = 0;
    for (let i = 0; i <= reach; i++) {
      const jx = i === 0 ? 0 : (rng() - 0.5) * 0.36;
      const jz = i === 0 ? 0 : (rng() - 0.5) * 0.3;
      const p = V(BASE[i][0] + jx, 1.45, BASE[i][1] + jz);
      if (i > 0) total += p.distanceTo(pts[pts.length - 1]);
      pts.push(p);
    }
    const outT = total / WALK;
    const runT = total / RUN;
    const totalT = outT + PAUSE + runT;
    const trip = { pts, total, outT, runT, totalT, reach };
    cache.set(key, trip);
    return trip;
  }
  const posAt = (trip, d) => {
    if (d <= 0) return trip.pts[0];
    let acc = 0;
    for (let i = 0; i < trip.pts.length - 1; i++) {
      const a = trip.pts[i], b = trip.pts[i + 1], sl = a.distanceTo(b);
      if (d <= acc + sl) return a.clone().lerp(b, (d - acc) / sl);
      acc += sl;
    }
    return trip.pts[trip.pts.length - 1];
  };
  ctx.cat = cat;
  ctx.extraUpdaters = ctx.extraUpdaters || [];
  ctx.extraUpdaters.push((t, camera) => {
    // locate an active outing among the three scheduled trips (and the previous cycle)
    let active = null;
    for (let cyc = Math.floor(t / TRIP_PERIOD) + 1; cyc >= Math.floor(t / TRIP_PERIOD) - 1; cyc--) {
      for (let j = 0; j < CAT_TRIP_STARTS.length; j++) {
        const start = CAT_TRIP_STARTS[j] + cyc * TRIP_PERIOD;
        const trip = makeTrip(j, cyc);
        if (t >= start && t <= start + trip.totalT) {
          active = { trip, start, j, cyc, te: t - start };
          break;
        }
      }
      if (active) break;
    }
    const g = cat.group;
    let pos, yaw, moving = 0, pose = 0, walking = false;
    if (active) {
      const { trip, te } = active;
      let d, dirSign = 1;
      if (te < trip.outT) { d = te * WALK; walking = true; moving = 1; dirSign = 1; }
      else if (te < trip.outT + PAUSE) { d = trip.total; moving = 0; dirSign = 1; }
      else { d = trip.total - (te - trip.outT - PAUSE) * RUN; moving = 1; dirSign = -1; walking = true; }
      d = clamp(d, 0, trip.total);
      pos = posAt(trip, d);
      // yaw along path direction (for both outbound and return)
      let ahead = posAt(trip, clamp(d + 0.16 * dirSign, 0, trip.total));
      let behind = posAt(trip, clamp(d - 0.16 * dirSign, 0, trip.total));
      let ax = ahead.x - behind.x, az = ahead.z - behind.z;
      if (Math.hypot(ax, az) < 1e-4) { ax = 1; az = 0; dirSign = 1; }
      yaw = Math.atan2(-az, ax);
      pose = 1;
    } else {
      pos = V(home.x, 1.45, home.z);
      yaw = homeYaw + Math.sin(t * 0.35) * 0.05;
      pose = 0; moving = 0;
    }
    // smooth pose (analytic in time near the trip start/end would be complex; the quick settle works)
    // root height: walking feet touch quay, lying belly rests under the skiff
    const rootY = lerp(1.452, 1.562, pose);
    g.position.set(pos.x, rootY, pos.z);
    g.rotation.y = yaw;
    // breathing & walking bounce
    cat.body.position.y = lerp(-0.035, 0.012, pose) + (walking ? Math.abs(Math.sin(t * 9.1)) * 0.012 : Math.sin(t * 1.8) * 0.004);
    cat.body.rotation.z = lerp(0.0, -0.035, pose) + (walking ? Math.sin(t * 9.1) * 0.025 : 0);
    // legs
    cat.legs.forEach((lg, i) => {
      lg.visible = pose > 0.4;
      if (lg.visible) {
        const swing = walking ? Math.sin(t * (moving ? 9.1 : 0) + (i % 2 ? Math.PI : 0) + (i < 2 ? 0 : Math.PI * 0.5)) * 0.6 : 0;
        lg.rotation.z = swing;
        lg.scale.setScalar(pose);
      }
    });
    // tail: curls around the body while resting, sways when walking
    if (pose > 0.5) {
      cat.tail.rotation.y = Math.sin(t * 2.1 + 0.5) * 0.28 + 0.1 * Math.sin(t * 0.7);
      cat.tail.rotation.z = Math.sin(t * 1.7) * 0.12 + 0.1;
      cat.tail.rotation.x = 0;
    } else {
      cat.tail.rotation.y = 0.55 + Math.sin(t * 1.15 + 0.5) * 0.18;
      cat.tail.rotation.z = 0.42 + Math.sin(t * 1.25) * 0.08;
      cat.tail.rotation.x = -0.28;
    }
    // head looks at the viewer when close, otherwise watches the harbor
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const hw = V(pos.x + 0.2 * c, rootY + 0.085, pos.z - 0.2 * s);
    const dx = camera.position.x - hw.x, dy = camera.position.y - hw.y, dz = camera.position.z - hw.z;
    const dist = Math.hypot(dx, dy, dz);
    const k = smoothstep(4.5, 2.0, dist);
    let rel = Math.atan2(-dz, dx) - yaw;
    while (rel > Math.PI) rel -= TAU; while (rel < -Math.PI) rel += TAU;
    const idleYaw = Math.sin(t * 0.5 + 1.0) * 0.3 + Math.sin(t * 1.3) * 0.08;
    const idlePitch = Math.sin(t * 0.7) * 0.05 + (pose < 0.5 ? 0.06 : 0);
    const wantYaw = lerp(idleYaw, clamp(rel, -1.1, 1.1), k);
    const wantUp = Math.atan2(dy, Math.hypot(dx, dz));
    const wantPitch = lerp(idlePitch, clamp(wantUp, -0.25, 0.55), k);
    cat.head.rotation.set(0, wantYaw, wantPitch);
    // head tilt while looking up at the camera
    cat.head.rotation.x = lerp(0, 0.14, k) + (pose < 0.5 ? -0.06 : 0);
    g.updateMatrixWorld();
  });
  ctx.catDebug = { home, homeYaw };
}

// ================================================================ departing boat D & wake
function buildBoatDynamics(scene, ctx) {
  const bd = ctx.boats.D;
  const g = bd.group;
  const spec = BOATS.D;
  const pts = [
    [5.45, 2.02], [7.05, 1.24], [7.68, -0.65], [7.62, -2.7], [6.95, -4.55],
    [6.2, -6.32], [6.02, -8.35], [6.17, -9.96], [5.56, -11.02], [4.46, -11.33],
    [3.62, -10.82], [3.66, -9.74], [3.97, -8.94], [4.25, -8.05], [4.06, -6.6],
    [3.74, -4.8], [3.42, -3.04], [3.62, -1.25], [4.15, 0.55], [4.86, 1.55],
  ].map(([x, z]) => V(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
  const length = curve.getLength();
  // Two 23s circular trips per 34s cycle: first one departs during the opening
  // wide shots, the second brings D through the open basin during the final
  // boat-follow + pull-up, so its foam wake is clearly visible.
  const TRIP_START = 6.5, TRIP_END = 29.5, PERIOD = 34.0;
  const tripU = (t) => {
    const tc = ((t % PERIOD) + PERIOD) % PERIOD;
    if (tc < TRIP_START || tc >= TRIP_END) return { u: 0, moving: false, tc, s: 0 };
    const s = (tc - TRIP_START) / (TRIP_END - TRIP_START);
    return { u: easeInOut(s), moving: true, tc, s };
  };
  // ----- wake ribbon pushing out behind the stern
  const NW = 30;
  const wakePos = new Float32Array(NW * 2 * 3);
  const wakeAlpha = new Float32Array(NW * 2);
  const wakeSide = new Float32Array(NW * 2);
  for (let i = 0; i < NW; i++) { wakeSide[i * 2] = 1; wakeSide[i * 2 + 1] = -1; }
  const wakeIdx = [];
  for (let i = 0; i < NW - 1; i++) { const a = i * 2; wakeIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const wakeGeo = new THREE.BufferGeometry();
  wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakePos, 3));
  wakeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(wakeAlpha, 1));
  wakeGeo.setAttribute('aSide', new THREE.BufferAttribute(wakeSide, 1));
  wakeGeo.setIndex(wakeIdx);
  const wakeMat = new THREE.ShaderMaterial({
    uniforms: { uCloud: U.cloud },
    vertexShader: `attribute float aAlpha; attribute float aSide; varying float vA; varying float vS; void main(){ vA = aAlpha; vS = aSide; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; varying float vA; varying float vS; uniform float uCloud;
      void main(){
        // Broad, bright foam core with only a narrow aqua trough at the very edges.
        float edge = smoothstep(0.60, 0.96, abs(vS));
        vec3 foam = vec3(0.985, 1.0, 0.975); vec3 trough = vec3(0.36, 0.68, 0.70);
        float fizz = 0.76 + 0.24 * sin(vS * 8.5 + vA * 17.0);
        vec3 col = mix(mix(trough, foam, fizz), trough, edge * 0.85);
        col *= (1.0 - 0.08 * uCloud);
        float a = clamp(vA * (1.0 - 0.35 * edge), 0.0, 1.0);
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false,
  });
  const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
  wakeMesh.frustumCulled = false; wakeMesh.renderOrder = 4; wakeMesh.layers.set(LAYER.WATER); wakeMesh.visible = false;
  scene.add(wakeMesh);

  // dynamic foam puffs at the stern and bow (children of the boat group)
  const foamTex = ctx.foamTex || (ctx.foamTex = T.texFoam());
  const puffs = [];
  for (const [lx, lz, ss] of [[-spec.length * 0.46, 0.0, 1.0], [-spec.length * 0.35, 0.36, 0.66], [-spec.length * 0.35, -0.36, 0.66], [spec.length * 0.38, 0.22, 0.42]]) {
    const mat = new THREE.SpriteMaterial({ map: foamTex, color: 0xf6fdf8, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false });
    const sp = new THREE.Sprite(mat); sp.position.set(lx, 0.075, lz); sp.scale.set(ss, ss * 0.62, 1); sp.layers.set(LAYER.FX); sp.renderOrder = 4; sp.visible = false; g.add(sp);
    puffs.push({ sprite: sp, base: ss, phase: lx * 2.1 + lz * 4.3 });
  }

  // wake history helper: boat positions at a set of recent delays
  let cacheT = -999, cacheTrail = [];
  const trailAt = (t) => {
    if (t === cacheT) return cacheTrail;
    cacheT = t; cacheTrail = [];
    for (const dly of [0.35, 0.7, 1.05, 1.4, 1.8, 2.25, 2.7]) {
      const tt = t - dly;
      const tr = tripU(tt);
      if (tr.moving) {
        const p = curve.getPointAt(tr.u);
        cacheTrail.push({ x: p.x, z: p.z, d: dly, str: clamp(tr.s * 5, 0.3, 1) });
      }
    }
    return cacheTrail;
  };
  ctx.wakeAt = (x, z, t) => {
    let v = 0;
    for (const p of trailAt(t)) {
      const dx = x - p.x, dz = z - p.z;
      const sig = 0.56 + p.d * 0.24;
      const gauss = Math.exp(-(dx * dx + dz * dz) / (2 * sig * sig));
      v += Math.sin(t * 4.7 - p.d * 3.0) * Math.exp(-p.d * 0.76) * gauss * p.str;
    }
    return v;
  };
  ctx.boatDState = { curve, length, TRIP_START, TRIP_END, PERIOD, tripU, moving: false, u: 0, pos: V(spec.x, 0, spec.z), heading: 0, speed: 0 };

  ctx.extraUpdaters = ctx.extraUpdaters || [];
  ctx.extraUpdaters.push((t) => {
    const st = ctx.boatDState;
    const tr = tripU(t);
    st.moving = tr.moving; st.u = tr.u;
    let pos, heading, speed = 0, roll = 0, pitch = 0;
    if (tr.moving) {
      const s = tr.s, u = tr.u;
      pos = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      heading = Math.atan2(-tan.z, tan.x);
      speed = (length * 6 * s * (1 - s)) / (TRIP_END - TRIP_START);
      const u2 = clamp(u + 0.012, 0, 1);
      const tan2 = curve.getTangentAt(u2 >= 1 ? 1 : u2);
      let turn = Math.atan2(-tan2.z, tan2.x) - heading;
      while (turn > Math.PI) turn -= TAU; while (turn < -Math.PI) turn += TAU;
      roll = clamp(turn * 2.3, -0.13, 0.13) * clamp(speed / 1.4, 0, 1);
      pitch = -0.03 * clamp(speed / 1.8, 0, 1);
      st.pos.copy(pos); st.heading = heading; st.speed = speed;
    } else {
      pos = V(spec.x, 0, spec.z);
      heading = spec.ry || 0;
      st.pos.copy(pos); st.heading = heading; st.speed = 0;
    }
    const wake = ctx.wakeAt(spec.x, spec.z, t);
    const bob = Math.sin(t * 1.22 + 0.7) * 0.018 + Math.sin(t * 0.72 + 2.1) * 0.008 * (tr.moving ? 0.5 : 1);
    g.position.set(pos.x, bob + (tr.moving ? Math.sin(t * 2.6) * 0.008 * clamp(speed / 1.5, 0, 1) : wake * 0.02), pos.z);
    g.rotation.order = 'YXZ';
    g.rotation.set(pitch + Math.sin(t * 1.15 + 0.4) * 0.012 * (tr.moving ? 0.55 : 1), heading, roll + Math.sin(t * 0.95 + 1.4) * 0.014 * (tr.moving ? 0.6 : 1) + (tr.moving ? 0 : wake * 0.036));
    if (ctx.boatDRopes) ctx.boatDRopes.visible = !tr.moving;

    // wake ribbon
    if (tr.moving && speed > 0.1) {
      const uNow = tr.u;
      const backU = (dist) => { let u = uNow - dist / length; if (u < 0) u = 0; return u; };
      const maxTrail = Math.min(length * 1.8, 1.1 + speed * 3.4, uNow * length * 0.95);
      for (let i = 0; i < NW; i++) {
        const f = i / (NW - 1);
        const dist = f * maxTrail;
        const uu = backU(dist);
        const p = curve.getPointAt(uu);
        const tn = curve.getTangentAt(uu);
        const nx = -tn.z, nz = tn.x;
        const w = 0.3 + f * 1.25 * (0.5 + speed * 0.36);
        const jag = Math.sin(t * 3.1 + i * 1.8) * 0.065 * f;
        const a = (0.22 + 0.78 * Math.pow(1 - f, 0.85)) * clamp(speed / 1.1, 0, 1) * 0.96;
        wakePos[i * 6] = p.x + nx * (w + jag); wakePos[i * 6 + 1] = 0.048; wakePos[i * 6 + 2] = p.z + nz * (w + jag);
        wakePos[i * 6 + 3] = p.x - nx * (w + jag); wakePos[i * 6 + 4] = 0.048; wakePos[i * 6 + 5] = p.z - nz * (w + jag);
        wakeAlpha[i * 2] = a; wakeAlpha[i * 2 + 1] = a;
      }
      wakeGeo.attributes.position.needsUpdate = true;
      wakeGeo.attributes.aAlpha.needsUpdate = true;
      wakeMesh.visible = true;
    } else {
      wakeMesh.visible = false;
    }
    // foam puffs
    const spdF = clamp(speed / 1.5, 0, 1);
    for (const p of puffs) {
      p.sprite.visible = tr.moving && spdF > 0.08;
      if (p.sprite.visible) {
        const k = p.base * (0.8 + 0.24 * Math.sin(t * 2.7 + p.phase)) * (0.8 + 0.35 * spdF);
        p.sprite.scale.set(k, k * 0.62, 1);
        p.sprite.material.opacity = clamp(0.52 * spdF * (0.7 + 0.3 * Math.sin(t * 2.1 + p.phase)), 0.0, 0.72);
      }
    }
  });
}
// ================================================================ all drips
export function buildDrips(scene, ctx) {
  const root = grp(scene, 0, 0, 0);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xdff9f5, transparent: true, opacity: 0.86, toneMapped: false });
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xf4fffc, transparent: true, opacity: 0.92, toneMapped: false });
  const ringMatProto = () => new THREE.MeshBasicMaterial({ color: 0xe3fdf8, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
  const emitters = [];
  const addEmitter = (getPos, groundY, period, offset, fallFrac = 0.3, size = 1.0, ringScale = 1) => {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.015 * size, 7, 5), beadMat);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.02 * size, 7, 5), dropMat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05 * ringScale, 0.068 * ringScale, 20), ringMatProto());
    bead.layers.set(LAYER.FX); drop.layers.set(LAYER.FX); ring.layers.set(LAYER.FX);
    bead.castShadow = drop.castShadow = ring.castShadow = false;
    ring.rotation.x = -Math.PI / 2; ring.visible = false;
    root.add(bead, drop, ring);
    emitters.push({ getPos, groundY, period, offset, fallFrac, size, bead, drop, ring });
  };
  // umbrella rim
  (ctx.umbrellaPoints || []).forEach((p, i) => {
    const pp = p.clone();
    addEmitter(() => pp, Y + 0.012, 2.4 + (i % 3) * 0.45, 0.7 + i * 0.83, 0.3, 1.0, 0.8);
  });
  // canopy / stern gunwales of the moored boats; D follows its group via matrixWorld
  const bA = ctx.boats.A, bB = ctx.boats.B, bC = ctx.boats.C, bD = ctx.boats.D;
  for (const [key, b, localPts] of [
    ['A', bA, [[-0.9, 0.62, 0.44], [0.5, 0.7, 0.38]]],
    ['B', bB, [[-1.35, 1.25, 0.42], [-1.1, 0.66, 0.47]]],
    ['C', bC, [[-1.62, 1.27, 0.5], [-1.34, 0.68, 0.52]]],
    ['D', bD, [[-1.5, 1.27, 0.42], [-1.15, 0.68, 0.48]]],
  ]) {
    localPts.forEach((lp, i) => {
      const local = V(lp[0], lp[1], lp[2]);
      const wp = V();
      addEmitter(() => { wp.copy(local).applyMatrix4(b.group.matrixWorld); return wp; }, 0.03, 2.9 + i * 0.6 + localPts.length * 0.11, 0.9 + i * 1.2 + localPts.length * 0.37, 0.3, 1.15, 1.25);
    });
  }
  // ring-lamp beads
  for (const l of ctx.lamps) {
    if (l === ctx.lamps[1]) continue;
    const p = V(l.x + 0.22, l.topY - 0.07, l.z + 0.26);
    addEmitter(() => p, Y + 0.012, 3.2 + ((l.mastZ * 3.1) % 1.2), l.mastX * 0.4 + 1.3, 0.25, 1.1, 1.05);
  }
  // gutter spouts
  if (ctx.warehouseDrip) {
    const p = V(ctx.warehouseDrip.x, ctx.warehouseDrip.y, ctx.warehouseDrip.z);
    addEmitter(() => p, Y + 0.012, 2.6, 0.35, 0.3, 1.05, 0.9);
  }
  if (ctx.waitingDrip) {
    const p = V(ctx.waitingDrip.x, ctx.waitingDrip.y, ctx.waitingDrip.z);
    addEmitter(() => p, Y + 0.012, 3.0, 1.4, 0.3, 1.0, 0.9);
  }
  // derrick lantern
  {
    const p = V(-2.68, 2.1, 2.9);
    addEmitter(() => p, 0.04, 3.9, 2.2, 0.3, 0.9, 1.0);
  }

  ctx.extraUpdaters = ctx.extraUpdaters || [];
  ctx.extraUpdaters.push((t) => {
    for (const e of emitters) {
      const p = e.getPos();
      const cyc = ((((t + e.offset) % e.period) + e.period) % e.period) / e.period;
      const waitEnd = 1 - e.fallFrac - 0.17;
      const fallEnd = waitEnd + e.fallFrac;
      if (cyc < waitEnd) {
        const grow = cyc / waitEnd;
        e.bead.visible = true; e.bead.position.set(p.x, p.y - 0.012 - grow * 0.011, p.z); e.bead.scale.setScalar(0.55 + grow * 0.72);
        e.drop.visible = false; e.ring.visible = false;
      } else if (cyc < fallEnd) {
        const f = (cyc - waitEnd) / e.fallFrac;
        e.bead.visible = false; e.drop.visible = true;
        e.drop.position.set(p.x, lerp(p.y - 0.03, e.groundY, f * f), p.z);
        e.drop.scale.setScalar(1 + f * 0.36);
        e.ring.visible = false;
      } else {
        const f = (cyc - fallEnd) / 0.17;
        e.bead.visible = false; e.drop.visible = false;
        e.ring.visible = f < 1;
        e.ring.position.set(p.x, e.groundY + 0.012, p.z);
        const sc = 0.45 + f * 2.3;
        e.ring.scale.set(sc, sc, 1);
        e.ring.material.opacity = 0.62 * (1 - f);
      }
    }
  });
}

// ================================================================ assemble
export function buildLife(scene, ctx) {
  ctx.lifeRoot = grp(scene, 0, 0, 0);
  buildFarHarbor(scene, ctx);
  buildBuoys(scene, ctx);
  buildFish(scene, ctx);
  buildGulls(scene, ctx);
  buildCat(scene, ctx);
  buildBoatDynamics(scene, ctx);
}
