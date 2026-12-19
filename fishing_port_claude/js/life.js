// Living details: fish schools, seagulls (gliding + perched/reactive), harbor cat, buoys,
// departing fishing boat & wake, dripping water, distant breakwater & far boat.
import * as THREE from 'three';
import {
  toon, basic, glow, box, boxB, cyl, sphere, torus, tube, grp, groundRect, U, PAL, L, setLayer,
  mulberry32, clamp, lerp, smoothstep, easeInOut, TAU, sprite, canvasTex,
} from './core.js';
import * as T from './tex.js';
import { windAt, gustAt, windDirAt, gustFront } from './wind.js';
import { mergeGeoms } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ============================================================ distant breakwater + far boat
export function buildFarHarbor(scene, ctx) {
  const g = grp(scene, 0, 0, 0);
  const pale = toon(0xb4ced6, { transparent: true, opacity: 0.94 });
  const paleD = toon(0x9dbbc6, { transparent: true, opacity: 0.94 });
  // low long breakwater near the north edge (washed out by haze)
  box(g, 8.4, 0.5, 0.3, pale, 0.5, 0.10, -11.5);
  box(g, 8.5, 0.07, 0.36, paleD, 0.5, 0.36, -11.5);
  // little beacon at the east head
  cyl(g, 0.03, 0.04, 0.5, 6, paleD, 4.55, 0.62, -11.5);
  cyl(g, 0.075, 0.075, 0.1, 8, pale, 4.55, 0.9, -11.5);
  sphere(g, 0.045, toon(0xe8a08a, { emissive: 0xe07050, emissiveIntensity: 0.3 }), 4.55, 0.98, -11.5, { cast: false });
  // western low blocks
  for (let i = 0; i < 3; i++) box(g, 0.7, 0.28 + i * 0.04, 0.34, pale, -3.8 + i * 0.75, 0.14, -11.42 - i * 0.04);
  // hazy faint silhouette of far shore hills on horizon? skip (sky handles)

  // far boat silhouette drifting beyond / in front of far breakwater
  const fb = grp(g, 0, 0, -11.12);
  const fbMat = toon(0xa8c4cc);
  const fbMat2 = toon(0xc4d8dc);
  box(fb, 0.72, 0.14, 0.24, fbMat, 0, 0.06, 0);
  box(fb, 0.34, 0.18, 0.2, fbMat2, -0.05, 0.2, 0);
  box(fb, 0.05, 0.28, 0.04, fbMat, -0.1, 0.36, 0);
  box(fb, 0.5, 0.05, 0.05, fbMat, -0.3, 0.45, 0, { rz: 0.6 });
  ctx.farBoat = fb;
  return g;
}

// ============================================================ buoys
function makeBuoy(ctx, x, z, num, scale = 1, colors = {}) {
  const g = grp(ctx.lifeRoot, x, 0, z);
  const main = toon(0xffffff);
  const tex = T.texBuoyNum(num);
  const texClone = tex.clone(); texClone.needsUpdate = true; texClone.wrapS = THREE.RepeatWrapping; texClone.repeat.set(1, 1);
  // round buoy: side cylinder textured + top dome
  const bodyMat = toon(0xffffff, { map: texClone });
  cyl(g, 0.2 * scale, 0.2 * scale, 0.26 * scale, 16, bodyMat, 0, 0.06 * scale, 0);
  const topMat = toon(colors.top ?? 0xe4703f);
  sphere(g, 0.2 * scale, topMat, 0, 0.19 * scale, 0, { ws: 16, hs: 8, sy: 0.55 });
  // cage / handle
  torus(g, 0.09 * scale, 0.018 * scale, toon(0x4a5a60), 0, 0.31 * scale, 0, { rx: Math.PI / 2 });
  box(g, 0.03 * scale, 0.14 * scale, 0.03 * scale, toon(0x4a5a60), 0, 0.27 * scale, 0);
  // submerged skirt
  cyl(g, 0.17 * scale, 0.15 * scale, 0.25 * scale, 14, toon(0x3d6f78), 0, -0.15 * scale, 0, { cast: false });
  // barnacle/rope loop side
  torus(g, 0.2 * scale, 0.014 * scale, toon(0xd8c8a0), 0, 0.02, 0, { rx: Math.PI / 2 + 0.25, cast: false });
  ctx.buoys.push({ group: g, x, z, phase: x * 1.7 + z * 0.9, scale });
  return g;
}
function buildBuoys(scene, ctx) {
  ctx.buoys = [];
  ctx.lifeRoot = grp(scene, 0, 0, 0);
  makeBuoy(ctx, 5.55, -1.35, '07', 1.0, { top: 0xe4703f });
  makeBuoy(ctx, 4.25, -5.25, '12', 0.82, { top: 0xd94f45 });
  // small float cluster near south quay
  {
    const fg = grp(ctx.lifeRoot, 5.85, 0, 2.55);
    const cols = [0xf08a3c, 0xf4f2e6, 0x4bb5ad];
    [[0, 0.0], [0.24, 0.1], [0.1, -0.2]].forEach(([fx, fz], i) => {
      sphere(fg, 0.085, toon(cols[i]), fx, 0.03, fz, { ws: 12, hs: 8, sy: 0.9 });
      torus(fg, 0.03, 0.008, toon(0x4a5a60), fx, 0.11, fz, { cast: false });
    });
    ctx.floatCluster = { group: fg, x: 5.85, z: 2.55 };
  }
}

// ============================================================ fish schools
export function buildFish(scene, ctx) {
  const root = ctx.lifeRoot || grp(scene, 0, 0, 0);
  // fish geometry: body ellipsoid + tail fin
  const body = new THREE.SphereGeometry(1, 8, 6);
  body.scale(0.085, 0.045, 0.03);
  const tail = new THREE.ConeGeometry(0.04, 0.08, 4);
  tail.rotateZ(Math.PI / 2); tail.scale(1, 0.5, 1); tail.translate(-0.12, 0, 0);
  const finTop = new THREE.ConeGeometry(0.025, 0.05, 3);
  finTop.scale(1, 1, 0.4); finTop.translate(-0.01, 0.06, 0);
  const geo = mergeGeoms([body.toNonIndexed(), tail.toNonIndexed(), finTop.toNonIndexed()]);
  const schools = [
    { center: V(5.7, -0.74, 0.4), rx: 1.6, rz: 1.05, n: 16, speed: 0.55, dir: 1, cols: [0xbfdce4, 0x8fc2d0, 0xe8f0f2, 0x7fb4c4, 0xf0c070], seed: 21 },
    { center: V(0.5, -0.86, -4.5), rx: 1.15, rz: 0.8, n: 10, speed: -0.75, dir: -1, cols: [0xf09a5a, 0xf4e6c8, 0xe8784a, 0xf2c26a], seed: 33 },
    { center: V(9.6, -0.82, 1.0), rx: 0.8, rz: 0.6, n: 7, speed: 0.8, dir: 1, cols: [0xa8d8e0, 0xe8f2f0, 0xf0a860], seed: 47 },
  ];
  ctx.fishSchools = [];
  for (const sc of schools) {
    const mat = toon(0xffffff, {});
    const inst = new THREE.InstancedMesh(geo, mat, sc.n);
    inst.frustumCulled = false;
    inst.castShadow = false; inst.receiveShadow = false;
    const rng = mulberry32(sc.seed);
    const col = new THREE.Color();
    const fish = [];
    for (let i = 0; i < sc.n; i++) {
      const c = new THREE.Color(sc.cols[(rng() * sc.cols.length) | 0]);
      inst.setColorAt(i, c);
      fish.push({
        r: 0.55 + rng() * 0.55, a0: rng() * TAU, yOff: (rng() - 0.5) * 0.24, size: 0.75 + rng() * 0.6,
        phase: rng() * TAU, wob: 0.5 + rng(),
      });
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst);
    ctx.fishSchools.push({ inst, ...sc, fish, mat });
  }
  ctx.extraUpdaters = ctx.extraUpdaters || [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), p2 = new THREE.Vector3();
  const euler = new THREE.Euler();
  ctx.extraUpdaters.push((t, camera) => {
    const cam = camera.position;
    for (const sc of ctx.fishSchools) {
      for (let i = 0; i < sc.fish.length; i++) {
        const f = sc.fish[i];
        const a = f.a0 + t * sc.speed * (0.85 + 0.3 * Math.sin(f.phase)) + Math.sin(t * 0.3 + f.phase) * 0.25;
        const rx = sc.rx * f.r, rz = sc.rz * f.r;
        let x = sc.center.x + Math.cos(a) * rx + Math.sin(t * 0.7 + f.phase) * 0.12;
        let z = sc.center.z + Math.sin(a) * rz + Math.cos(t * 0.9 + f.phase * 1.3) * 0.12;
        let y = sc.center.y + f.yOff + Math.sin(t * 1.1 + f.phase * 2.0) * 0.05;
        // repelled by close camera (interactive & export-camera reactive)
        const dx = x - cam.x, dz = z - cam.z;
        const dist = Math.hypot(dx, dz, (y - cam.y) * 0.6);
        let scatter = 0;
        if (dist < 2.6) {
          scatter = smoothstep(2.6, 0.7, dist);
          const inv = 1 / (Math.hypot(dx, dz) + 0.05);
          x += dx * inv * scatter * 0.95;
          z += dz * inv * scatter * 0.95;
          y -= scatter * 0.12;
        }
        // heading: derivative approximation
        const a2 = a + 0.08;
        const x2 = sc.center.x + Math.cos(a2) * rx, z2 = sc.center.z + Math.sin(a2) * rz;
        const hx = (x2 - x), hz = (z2 - z);
        const yaw = Math.atan2(-hz, hx);
        const wag = Math.sin(t * 9.0 + f.phase) * 0.18;
        euler.set(0, yaw + wag, 0, 'YXZ');
        q.setFromEuler(euler);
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

// ============================================================ seagulls
function makeGull(ctx, scale = 1) {
  const g = new THREE.Group();
  const white = toon(0xf6f7f3);
  const grey = toon(0xcfd9dc);
  const dark = toon(0x3a474e);
  const orange = toon(0xf0a03c);
  // body
  const body = sphere(g, 1, white, 0, 0, 0, { ws: 10, hs: 8 });
  body.scale.set(0.15, 0.062, 0.062);
  // chest bump
  sphere(g, 0.055, white, 0.055, -0.01, 0, { ws: 8, hs: 6 });
  // head group
  const head = grp(g, 0.115, 0.045, 0);
  sphere(head, 0.046, white, 0, 0, 0, { ws: 10, hs: 8, sy: 0.95 });
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.065, 6), orange);
  beak.rotation.z = -Math.PI / 2; beak.position.set(0.065, -0.006, 0); beak.castShadow = false; head.add(beak);
  sphere(head, 0.008, dark, 0.025, 0.012, 0.03, { cast: false, ws: 5, hs: 4 });
  sphere(head, 0.008, dark, 0.025, 0.012, -0.03, { cast: false, ws: 5, hs: 4 });
  // legs (tucked in flight, standing when perched)
  for (const s of [-1, 1]) {
    cyl(g, 0.008, 0.009, 0.075, 5, orange, 0.01, -0.085, s * 0.022, { cast: false });
    box(g, 0.05, 0.01, 0.03, orange, 0.025, -0.125, s * 0.022, { cast: false });
  }
  // tail
  const tailGeo = new THREE.PlaneGeometry(0.12, 0.09);
  tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, grey);
  tail.position.set(-0.16, 0.01, 0); tail.castShadow = true; g.add(tail);
  // wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.03); wingShape.lineTo(0.15, 0.05); wingShape.lineTo(0.1, 0.2); wingShape.lineTo(0.04, 0.36); wingShape.lineTo(-0.04, 0.3); wingShape.lineTo(-0.1, 0.16); wingShape.lineTo(-0.11, 0.04); wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  wingGeo.rotateX(Math.PI / 2); // lie flat in XZ, +Y becomes -Z? let's map: shape y -> z
  // Shape is in XY (x forward, y span). rotateX(PI/2): y -> z? (y,z): y'= y cos - z sin = 0? point (x,y,0) -> (x, 0, y). good: span along +Z.
  const wingGeoR = wingGeo;
  const wingGeoL = wingGeo.clone(); wingGeoL.scale(-1, 1, 1);
  const wingR = grp(g, 0.0, 0.02, 0.035);
  const wr = new THREE.Mesh(wingGeoR, white); wr.castShadow = true; wingR.add(wr);
  const wingL = grp(g, 0.0, 0.02, -0.035);
  const wl = new THREE.Mesh(wingGeoL, white); wl.castShadow = true; wingL.add(wl);
  // grey wing tips
  const tipGeo = new THREE.PlaneGeometry(0.075, 0.11); tipGeo.rotateX(Math.PI / 2);
  const tipR = new THREE.Mesh(tipGeo, dark); tipR.position.set(0.02, 0.002, 0.31); wingR.add(tipR);
  const tipL = new THREE.Mesh(tipGeo, dark); tipL.position.set(0.02, 0.002, -0.31); wingL.add(tipL);
  g.scale.setScalar(scale);
  g.userData = { wings: [wingR, wingL], head, body, tail };
  return g;
}

function setGullWings(g, flap, fold = 0) {
  const { wings } = g.userData;
  // flap: radians (+ = up), fold 0..1
  const r = wings[0], l = wings[1];
  r.rotation.x = -flap * (1 - fold) - fold * 1.25;
  l.rotation.x = flap * (1 - fold) + fold * 1.25;
  r.rotation.y = fold * 1.25;
  l.rotation.y = -fold * 1.25;
  r.rotation.z = 0; l.rotation.z = 0;
}

export function buildGulls(scene, ctx) {
  const root = ctx.lifeRoot || grp(scene, 0, 0, 0);
  ctx.gulls = { flock: [], perched: [] };
  // ---- gliding flock ----
  const flockSpecs = [
    { cx: 0.5, cz: -1.5, R: 5.6, y: 5.6, w: 0.26, ph: 0.3, fl: 0.9, scale: 1.05 },
    { cx: 1.0, cz: -2.0, R: 7.2, y: 6.6, w: 0.21, ph: 2.1, fl: 1.1, scale: 0.95 },
    { cx: -0.5, cz: 1.0, R: 4.6, y: 4.6, w: 0.31, ph: 4.0, fl: 0.8, scale: 0.9 },
    { cx: 2.5, cz: -4.0, R: 6.4, y: 7.4, w: 0.19, ph: 5.2, fl: 1.2, scale: 1.0 },
    { cx: 0.0, cz: 2.5, R: 8.0, y: 5.0, w: 0.17, ph: 1.2, fl: 0.7, scale: 0.85 },
    { cx: 4.0, cz: 0.0, R: 5.0, y: 8.0, w: 0.24, ph: 3.2, fl: 1.0, scale: 0.88 },
  ];
  for (const s of flockSpecs) {
    const g = makeGull(ctx, s.scale);
    root.add(g);
    ctx.gulls.flock.push({ group: g, ...s });
  }
  // ---- perched gulls ----
  const perches = [
    { id: 'bollard', x: 0.7, y: 2.075, z: 5.45, yaw: -1.15, react: 2.65, scale: 1.05, kind: 'bollard' },
    { id: 'boatC', x: -0.95, y: 1.405, z: 4.25, yaw: -1.9, react: 2.1, scale: 0.95, kind: 'boat' },
    { id: 'boatB', x: -3.15, y: 1.335, z: -5.25, yaw: 0.2, react: 2.1, scale: 0.95, kind: 'boat' },
    { id: 'water', x: 6.9, y: 0.02, z: -4.6, yaw: 1.9, react: 2.4, scale: 1.0, kind: 'water' },
    { id: 'lamp', x: 11.3, y: 5.2, z: 5.7, yaw: 2.4, react: 2.2, scale: 0.9, kind: 'lamp' },
  ];
  for (const p of perches) {
    const g = makeGull(ctx, p.scale);
    root.add(g);
    ctx.gulls.perched.push({ group: g, ...p, state: 'perched', trigT: -999, lastT: 0, endT: -999, headYaw: 0 });
  }
  ctx.resetFns = ctx.resetFns || [];
  ctx.resetFns.push(() => {
    for (const p of ctx.gulls.perched) { p.state = 'perched'; p.trigT = -999; p.endT = -999; p.headYaw = 0; }
  });
  ctx.extraUpdaters = ctx.extraUpdaters || [];
  const tmp = V();
  ctx.extraUpdaters.push((t, camera, env) => {
    // gliding flock
    for (const s of ctx.gulls.flock) {
      const a = s.ph + t * s.w;
      const x = s.cx + Math.cos(a) * s.R, z = s.cz + Math.sin(a) * s.R * 0.72;
      const y = s.y + Math.sin(t * 0.55 + s.ph) * 0.7 + Math.sin(t * 1.3 + s.ph * 2) * 0.18;
      const dx = -Math.sin(a) * s.w * s.R, dz = Math.cos(a) * s.w * s.R * 0.72;
      const yaw = Math.atan2(-dz, dx);
      const g = s.group;
      g.position.set(x, y, z);
      g.rotation.order = 'YXZ';
      g.rotation.set(-0.34 * Math.sign(s.w) + Math.sin(t * 0.8 + s.ph) * 0.08, yaw, Math.sin(t * 0.55 + s.ph) * 0.08);
      // flap cycles with rest glides
      const cycle = 0.5 + 0.5 * Math.sin(t * 0.5 + s.ph * 1.7);
      const flapping = smoothstep(0.55, 0.85, cycle);
      const flap = Math.sin(t * s.fl * 7.0 + s.ph * 3) * (0.1 + 0.5 * flapping) + 0.1;
      setGullWings(g, flap, 0);
      g.userData.head.rotation.y = Math.sin(t * 0.9 + s.ph) * 0.25;
      // wing subtle sweep
    }
    // perched gulls
    for (const p of ctx.gulls.perched) {
      const g = p.group;
      const camPos = camera.position;
      const perch = tmp.set(p.x, p.y + (p.kind === 'water' ? Math.sin(t * 1.5 + 1.3) * 0.022 : 0) + (p.kind === 'boat' ? Math.sin(t * 1.1 + p.x) * 0.018 : 0), p.z);
      // state machine
      if (p.state === 'perched') {
        const d = camPos.distanceTo(perch);
        if (d < p.react && t - p.endT > 2.2) {
          p.state = 'flee'; p.trigT = t;
        }
      } else if (p.state === 'flee') {
        const f = (t - p.trigT) / 4.2;
        if (f >= 1) {
          p.state = 'perched'; p.endT = t;
        }
      }
      if (p.state === 'flee') {
        const age = t - p.trigT;
        const f = clamp(age / 4.2, 0, 1);
        // direction away from camera (horizontal)
        const away = V(p.x - camPos.x, 0, p.z - camPos.z);
        if (away.lengthSq() < 0.01) away.set(0.5, 0, -0.8);
        away.normalize();
        const side = V(-away.z, 0, away.x);
        const rad = Math.sin(Math.PI * clamp(f * 1.0, 0, 1)) * 1.55;
        const ang = f * TAU * 1.05;
        const up = smoothstep(0.0, 0.18, f) * (1 - smoothstep(0.82, 1.0, f));
        const off = 0.95 * smoothstep(0.0, 0.22, f) * (1 - smoothstep(0.7, 1.0, f));
        const fwd = rad * (0.72 + 0.28 * Math.cos(ang));
        const sideOff = rad * 0.42 * Math.sin(ang);
        const px = p.x + away.x * (off + fwd) + side.x * sideOff;
        const pz = p.z + away.z * (off + fwd) + side.z * sideOff;
        const py = p.y + 0.045 * smoothstep(0.0, 0.2, f) * (1 - smoothstep(0.8, 1.0, f)) + up * (1.15 + 0.35 * Math.sin(f * Math.PI));
        g.position.set(px, py, pz);
        // heading via small forward delta
        const eps = 0.005;
        const fe = clamp(f + eps, 0, 1);
        const rade = Math.sin(Math.PI * fe) * 1.55;
        const ange = fe * TAU * 1.05;
        const offe = 0.95 * smoothstep(0.0, 0.22, fe) * (1 - smoothstep(0.7, 1.0, fe));
        const fwde = rade * (0.72 + 0.28 * Math.cos(ange));
        const sideOffe = rade * 0.42 * Math.sin(ange);
        const pxe = p.x + away.x * (offe + fwde) + side.x * sideOffe;
        const pze = p.z + away.z * (offe + fwde) + side.z * sideOffe;
        const dx = pxe - px, dz = pze - pz;
        const yaw = Math.atan2(-dz, dx);
        g.rotation.order = 'YXZ';
        g.rotation.set(0.25 * Math.sin(f * TAU), yaw, 0);
        const flap = Math.sin(age * 24) * 0.95 + 0.15;
        setGullWings(g, flap, 0);
        g.userData.head.rotation.y = 0;
      } else {
        // perched / idle
        const bob = p.kind === 'water' ? Math.sin(t * 1.6 + 0.5) * 0.015 : Math.sin(t * 2.0 + p.x) * 0.004;
        g.position.set(p.x, p.y + bob, p.z);
        g.rotation.order = 'YXZ';
        g.rotation.set(p.kind === 'water' ? Math.sin(t * 1.3) * 0.06 : 0, p.yaw + Math.sin(t * 0.4 + p.x) * 0.12, 0);
        // folded wings, tiny body settle
        const settle = Math.sin(t * 1.7 + p.z) * 0.04;
        setGullWings(g, settle, 1);
        // head look-around
        const look = Math.sin(t * 0.7 + p.x * 2.1) * 0.6 + Math.sin(t * 1.9 + p.z) * 0.2;
        g.userData.head.rotation.y = look;
        g.userData.head.rotation.z = Math.sin(t * 0.9 + p.z) * 0.1;
        if (p.kind === 'water') g.position.y = p.y - 0.02 + bob;
      }
      g.updateMatrixWorld();
    }
  });
}

// ============================================================ harbor cat
export function buildCat(scene, ctx) {
  const root = ctx.lifeRoot || grp(scene, 0, 0, 0);
  const g = new THREE.Group();
  const orange = toon(0xe6914a);
  const orangeD = toon(0xc97434);
  const cream = toon(0xf6ecd8);
  const dark = toon(0x3a3028);
  const pink = toon(0xe8a0a0);
  // body pivot (allows lying vs walking pose)
  const body = grp(g, 0, 0, 0);
  const torso = sphere(body, 1, orange, 0, 0, 0, { ws: 12, hs: 9 });
  torso.scale.set(0.19, 0.082, 0.098);
  // stripes
  for (const sx of [-0.1, -0.02, 0.06]) {
    const st = box(body, 0.028, 0.02, 0.185, orangeD, sx, 0.07, 0, { rx: 0.05, cast: false });
  }
  // chest & belly cream
  sphere(body, 1, cream, 0.1, -0.02, 0, { ws: 10, hs: 7, sx: 0.085, sy: 0.07, sz: 0.085 });
  // head group
  const head = grp(body, 0.2, 0.045, 0);
  sphere(head, 0.078, orange, 0, 0, 0, { ws: 12, hs: 9, sx: 1.0, sy: 0.9, sz: 1.0 });
  // ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.065, 4), orange);
    ear.position.set(-0.01, 0.07, s * 0.048); ear.rotation.x = s * 0.25; ear.castShadow = true; head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 4), pink);
    inner.position.set(0.0, 0.065, s * 0.047); inner.rotation.x = s * 0.25; head.add(inner);
  }
  // muzzle
  sphere(head, 1, cream, 0.058, -0.02, 0, { ws: 8, hs: 6, sx: 0.036, sy: 0.03, sz: 0.045 });
  sphere(head, 0.012, pink, 0.09, -0.01, 0, { ws: 6, hs: 5 });
  // eyes
  for (const s of [-1, 1]) {
    sphere(head, 0.014, dark, 0.048, 0.014, s * 0.036, { ws: 6, hs: 5 });
    sphere(head, 0.005, basic(0xffffff), 0.056, 0.021, s * 0.043, { ws: 4, hs: 3, cast: false });
  }
  // whiskers
  for (const s of [-1, 1]) for (const wy of [-0.005, 0.01]) {
    const w = cyl(head, 0.0022, 0.0022, 0.11, 4, toon(0xfaf6ea), 0.075, wy - 0.01, s * (0.055 + wy), { ry: s * 0.6, rx: s * 0.15, cast: false });
  }
  // head stripe
  box(head, 0.14, 0.02, 0.02, orangeD, -0.005, 0.068, 0, { cast: false });
  // legs
  const legs = [];
  for (const [lx, lz] of [[0.11, 0.055], [0.11, -0.055], [-0.11, 0.055], [-0.11, -0.055]]) {
    const lg = grp(body, lx, -0.05, lz);
    cyl(lg, 0.022, 0.026, 0.1, 7, orange, 0, -0.04, 0);
    sphere(lg, 0.03, cream, 0.012, -0.095, 0, { ws: 7, hs: 5, sy: 0.6 });
    legs.push(lg);
  }
  // tail: curved, animated
  const tail = grp(body, -0.185, 0.02, 0);
  const tailCurve = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.09, 0.05, 0.02), V(-0.15, 0.14, 0.04), V(-0.13, 0.22, 0.02)]);
  tube(tail, tailCurve, 0.022, orange, { seg: 10, rseg: 6 });
  sphere(tail, 0.024, cream, -0.13, 0.22, 0.02, { ws: 6, hs: 5 });
  for (const ry of [0.05, 0.12]) torus(tail, 0.022, 0.007, orangeD, -0.1 + ry * 0.2, ry, 0.025, { rx: 0.3, cast: false });
  g.scale.setScalar(0.92);
  root.add(g);
  const cat = {
    group: g, body, head, legs, tail,
    state: 'shelter',        // shelter | out | return
    home: V(9.42, 1.42, 6.06), yawHome: -1.15,
    path: [], seg: 0, segT: 0, outDist: 0,
    tripIdx: 0, lastDip: -1, lowT: 0, stateT: 0,
    lookYaw: 0, lookPitch: 0, pose: 0, lastUpdateT: null, lastT: 0,
    walkSpeed: 0.82, runSpeed: 2.45, maxDist: 2.9,
    pos: V(9.42, 1.42, 6.06), yaw: -1.15, moving: 0,
  };
  ctx.cat = cat;
  ctx.resetFns = ctx.resetFns || [];
  ctx.resetFns.push(() => {
    cat.state = 'shelter'; cat.tripIdx = 0; cat.lastDip = -1; cat.lowT = 0; cat.stateT = 0;
    cat.path = []; cat.seg = 0; cat.segT = 0; cat.outDist = 0;
    cat.pos.set(cat.home.x, cat.home.y, cat.home.z); cat.yaw = cat.yawHome;
    cat.lookYaw = 0; cat.lookPitch = 0; cat.pose = 0; cat.moving = 0; cat.lastUpdateT = null;
  });

  const buildTrip = (idx) => {
    const rng = mulberry32(900 + idx * 37);
    // corridor along the quay from the skiff towards the street corner
    const base = [[9.42, 6.06], [9.05, 6.85], [8.2, 7.55], [6.85, 8.1], [5.5, 7.95], [4.1, 8.25], [2.7, 8.15], [1.3, 8.45]];
    // choose how far the cat goes this time (each trip different)
    const reach = 2 + ((rng() * 3.4) | 0); // number of segments
    const pts = [V(base[0][0], 1.42, base[0][1])];
    let total = 0;
    for (let i = 1; i <= reach; i++) {
      const jx = (rng() - 0.5) * 0.35, jz = (rng() - 0.5) * 0.35;
      const prev = pts[pts.length - 1];
      const p = V(lerp(base[i][0], base[i][0], 1) + jx, 1.42, base[i][1] + jz);
      total += p.distanceTo(prev);
      pts.push(p);
    }
    return { pts, total };
  };

  ctx.extraUpdaters.push((t, camera, env) => {
    const dt = cat.lastUpdateT === null ? 0 : clamp(t - cat.lastUpdateT, 0, 0.1);
    cat.lastUpdateT = t;
    const rain = env.rain;
    // detect dip events (for trip variety)
    cat.stateT += dt;
    if (cat.state === 'shelter') {
      if (rain < 0.34) cat.lowT += dt; else cat.lowT = 0;
      if (cat.lowT > 0.9 && t - cat.lastT > 6.0) {
        cat.lastT = t; cat.tripIdx++;
        const trip = buildTrip(cat.tripIdx);
        cat.path = trip.pts; cat.seg = 0; cat.segT = 0; cat.outDist = 0;
        cat.state = 'out'; cat.stateT = 0; cat.maxDist = Math.min(2.9, trip.total);
      }
    } else if (cat.state === 'out') {
      if (rain > 0.4 || cat.outDist > cat.maxDist || cat.stateT > 7.0) {
        cat.state = 'return'; cat.stateT = 0;
      }
    }
    // movement along path
    let targetSpeed = 0;
    if (cat.state === 'out') targetSpeed = cat.walkSpeed;
    else if (cat.state === 'return') targetSpeed = cat.runSpeed;
    if (cat.state === 'out' || cat.state === 'return') {
      let remaining = targetSpeed * dt;
      // advance along polyline
      while (remaining > 1e-5 && cat.path.length > 1) {
        let a = cat.path[cat.seg], b = cat.path[cat.seg + 1];
        if (cat.state === 'return') { a = cat.path[cat.seg + 1]; b = cat.path[cat.seg]; }
        const segLen = a.distanceTo(b);
        const left = segLen - cat.segT;
        if (remaining < left) { cat.segT += remaining; remaining = 0; }
        else {
          remaining -= left; cat.segT = 0;
          if (cat.state === 'out') { cat.seg++; if (cat.seg >= cat.path.length - 1) { cat.state = 'return'; cat.stateT = 0; cat.seg = cat.path.length - 2; cat.segT = 0; break; } }
          else { cat.seg--; if (cat.seg < 0) { cat.state = 'shelter'; cat.lowT = 0; cat.pos.set(cat.home.x, cat.home.y, cat.home.z); cat.yaw = cat.yawHome; break; } }
        }
      }
      if (cat.state === 'out' || cat.state === 'return') {
        let a = cat.path[cat.seg], b = cat.path[cat.seg + 1];
        if (cat.state === 'return') { a = cat.path[cat.seg + 1]; b = cat.path[cat.seg]; }
        const f = clamp(cat.segT / Math.max(a.distanceTo(b), 1e-4), 0, 1);
        cat.pos.set(lerp(a.x, b.x, f), 1.42, lerp(a.z, b.z, f));
        const dx = b.x - a.x, dz = b.z - a.z;
        const targetYaw = Math.atan2(-dz, dx);
        let dy = targetYaw - cat.yaw;
        while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
        cat.yaw += clamp(dy, -6 * dt, 6 * dt);
        if (cat.state === 'out') cat.outDist += targetSpeed * dt;
      }
    } else {
      // shelter: return pos home
      cat.pos.lerp(cat.home, clamp(dt * 4, 0, 1));
      let dy = cat.yawHome - cat.yaw;
      while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
      cat.yaw += clamp(dy, -5 * dt, 5 * dt);
    }
    // pose: 0 lying, 1 walking/standing
    const wantPose = cat.state === 'shelter' ? 0 : 1;
    cat.pose += (wantPose - cat.pose) * clamp(dt * 5 + (dt === 0 ? 0 : 0), 0, 1);
    const moving = (cat.state === 'out' || cat.state === 'return') ? 1 : 0;
    cat.moving += (moving - cat.moving) * clamp(dt * 8, 0, 1);
    // apply transform
    g.position.set(cat.pos.x, cat.pos.y, cat.pos.z);
    g.rotation.y = cat.yaw;
    const pose = cat.pose;
    // body: lying flat vs raised
    body.position.y = lerp(-0.02, 0.015, pose);
    body.rotation.z = lerp(0.0, -0.04, pose);
    // legs: hidden when lying, swing when moving
    const stepF = cat.state === 'return' ? 15 : 9.5;
    legs.forEach((lg, i) => {
      const swing = Math.sin(t * stepF + (i % 2 ? Math.PI : 0) + (i < 2 ? 0 : Math.PI * 0.5)) * 0.55 * cat.moving;
      lg.rotation.z = swing;
      lg.scale.setScalar(lerp(0.01, 1, pose));
      lg.visible = pose > 0.25;
    });
    // tail sway
    tail.rotation.y = Math.sin(t * (cat.state === 'shelter' ? 1.2 : 2.2) + 0.5) * (cat.state === 'shelter' ? 0.35 : 0.25) + 0.4 * Math.sin(t * 0.7);
    tail.rotation.z = Math.sin(t * 1.7) * 0.12 + (cat.state === 'shelter' ? 0.55 : 0.15);
    // head looks at camera when close
    const camPos = camera.position;
    const headWorld = V(cat.pos.x + Math.cos(cat.yaw) * 0.18, cat.pos.y + 0.08, cat.pos.z - Math.sin(cat.yaw) * 0.18);
    const d = camPos.distanceTo(headWorld);
    let wantYaw = Math.sin(t * 0.45 + 1.0) * 0.25, wantPitch = 0;
    if (d < 4.5) {
      const dx = camPos.x - headWorld.x, dy = camPos.y - headWorld.y, dz = camPos.z - headWorld.z;
      const worldYaw = Math.atan2(-dz, dx);
      let rel = worldYaw - cat.yaw;
      while (rel > Math.PI) rel -= TAU; while (rel < -Math.PI) rel += TAU;
      const k = smoothstep(4.5, 2.2, d);
      wantYaw = clamp(rel, -1.0, 1.0) * k + Math.sin(t * 0.5) * 0.12 * (1 - k);
      wantPitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.5, 0.35) * k;
    }
    // smooth (dt may be 0 on first frame)
    const sm = dt > 0 ? clamp(dt * 5, 0, 1) : 1;
    cat.lookYaw += (wantYaw - cat.lookYaw) * sm;
    cat.lookPitch += (wantPitch - cat.lookPitch) * sm;
    head.rotation.set(0, cat.lookYaw * 0.9, clamp(cat.lookPitch, -0.4, 0.45));
    // walking body bob
    if (pose > 0.5) body.position.y += Math.abs(Math.sin(t * stepF * 0.5)) * 0.012 * cat.moving;
    g.updateMatrixWorld();
  });
}

// ============================================================ departing boat D + wake
export function buildBoatDynamics(scene, ctx) {
  const bd = ctx.boats.D;
  const g = bd.group;
  // closed loop curve (dimensions in XZ, y=0)
  const pts = [
    [3.9, 4.02], [5.3, 3.95], [6.65, 3.15], [7.65, 1.5], [8.12, -1.2], [7.45, -4.3],
    [5.95, -7.2], [4.4, -9.55], [3.05, -10.65], [2.4, -10.45], [2.5, -8.85],
    [2.05, -6.1], [1.35, -3.1], [1.02, 0.4], [1.15, 2.6], [2.35, 3.92],
  ].map(([x, z]) => V(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
  const length = curve.getLength();
  const TRIP_START = 6.0, TRIP_END = 29.0, PERIOD = 37.0;
  // wake ribbon
  const NW = 26;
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
      void main(){ float edge = smoothstep(0.12, 0.72, abs(vS)); vec3 foam = vec3(1.28, 1.32, 1.3); vec3 trough = vec3(0.025, 0.24, 0.42); float fizz = 0.78 + 0.22 * sin(vS * 7.0 + vA * 23.0); vec3 col = mix(mix(trough, foam, fizz), trough, edge * 0.9) * (1.0 - 0.18 * uCloud); float a = clamp(vA * mix(1.0, 0.92, edge), 0.0, 1.0); gl_FragColor = vec4(col, a); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
  wakeMesh.frustumCulled = false; wakeMesh.renderOrder = 3; wakeMesh.layers.set(L.WATER);
  scene.add(wakeMesh);

  // helper: time-warp for trip schedule
  const tripU = (t) => {
    const tc = ((t % PERIOD) + PERIOD) % PERIOD;
    if (tc < TRIP_START || tc >= TRIP_END) return { u: 0, moving: false, tc, s: 0 };
    const s = (tc - TRIP_START) / (TRIP_END - TRIP_START);
    return { u: easeInOut(s), moving: true, tc, s };
  };
  // wake emitters for other floaters (precomputed along path for the trip)
  const emitFracs = [0.08, 0.2, 0.34, 0.48, 0.62, 0.76, 0.9];
  const emitters = emitFracs.map((s) => {
    const su = easeInOut(s);
    const p = curve.getPointAt(su);
    return { p, tFrac: s * (TRIP_END - TRIP_START) };
  });
  ctx.wakeAt = (x, z, t) => {
    let v = 0;
    const kNow = Math.floor((t - TRIP_START) / PERIOD);
    for (let k = kNow; k >= kNow - 1; k--) {
      for (const e of emitters) {
        const te = k * PERIOD + TRIP_START + e.tFrac;
        const d = Math.hypot(x - e.p.x, z - e.p.z);
        const dt = t - te - d / 1.15;
        if (dt > 0 && dt < 2.4) {
          const amp = Math.exp(-dt * 1.05) * Math.exp(-d * 0.12) * (2.4 - d) / 2.4;
          if (amp > 0) v += Math.sin(dt * 6.0) * amp * 1.1;
        }
      }
    }
    return v;
  };
  ctx.boatDState = { curve, length, TRIP_START, TRIP_END, PERIOD, tripU, moving: false, u: 0, pos: V(3.9, 0, 4.02), heading: 0, speed: 0 };

  const tmp = V(), tmp2 = V();
  ctx.extraUpdaters = ctx.extraUpdaters || [];
  ctx.extraUpdaters.push((t, camera, env) => {
    const st = ctx.boatDState;
    const tr = tripU(t);
    const tc = tr.tc;
    st.moving = tr.moving; st.u = tr.u;
    let pos, heading, speed = 0, bobAmp = 1, rollExtra = 0, pitchExtra = 0;
    if (tr.moving) {
      const s = tr.s;
      const u = tr.u;
      pos = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      heading = Math.atan2(-tan.z, tan.x);
      const ds = 2 * (1 - 2 * s) * 6 / (TRIP_END - TRIP_START); // derivative of easeInOut * 6? easeInOut'(s)=6s(1-s); du/dt = 6s(1-s)/(dt)
      speed = (length * 6 * s * (1 - s)) / (TRIP_END - TRIP_START);
      // slight heel into turns
      const u2 = clamp(u + 0.01, 0, 1);
      const tan2 = curve.getTangentAt(u2 >= 1 ? 1 : u2);
      const turn = (Math.atan2(-tan2.z, tan2.x) - heading);
      let tt = turn; while (tt > Math.PI) tt -= TAU; while (tt < -Math.PI) tt += TAU;
      rollExtra = clamp(tt * 2.2, -0.14, 0.14) * clamp(speed / 1.5, 0, 1);
      pitchExtra = -0.03 * clamp(speed / 2, 0, 1) + Math.sin(t * 2.6) * 0.01 * clamp(speed, 0, 1);
    } else {
      pos = V(bd.home.x, 0, bd.home.z);
      heading = bd.home.ry;
    }
    st.pos.copy(pos); st.heading = heading; st.speed = speed;
    const wake = ctx.wakeAt(bd.home.x, bd.home.z, t) || 0;
    const bob = Math.sin(t * 1.25 + 0.7) * 0.018 * bobAmp;
    g.position.set(pos.x, bob, pos.z);
    g.rotation.order = 'YXZ';
    g.rotation.set(pitchExtra + Math.sin(t * 1.1 + 0.4) * 0.012 * (tr.moving ? 0.5 : 1), heading, rollExtra + Math.sin(t * 0.95 + 1.4) * 0.014 * (tr.moving ? 0.6 : 1));
    // ropes visible only when docked
    ctx.boatDRopes.visible = !tr.moving;
    // wave slap when a wake passes the docked boat
    if (!tr.moving && Math.abs(wake) > 0.02) {
      g.position.y += wake * 0.018;
      g.rotation.z += wake * 0.03;
    }
    // ---- wake ribbon ----
    if (tr.moving && speed > 0.15) {
      const uNow = tr.u;
      // convert arc progress back: easiest use s & approx arc-length: u is fraction of length because centripetal getPointAt uses arc-length param!
      const backU = (dist) => { let u = uNow - dist / length; if (u < 0) u += 1; return u; };
      const maxTrail = Math.min(length * 0.22, 0.35 + speed * 2.2);
      for (let i = 0; i < NW; i++) {
        const f = i / (NW - 1);
        const dist = f * maxTrail;
        const uu = backU(dist);
        const p = curve.getPointAt(uu);
        const tn = curve.getTangentAt(uu);
        const nx = -tn.z, nz = tn.x; // lateral
        const w = 0.24 + f * 0.85 * (0.5 + speed * 0.35);
        // jagged edges
        const jag = Math.sin(t * 3 + i * 1.7) * 0.06 * f;
        const a = Math.pow(1 - f, 1.15) * clamp(speed / 1.2, 0, 1) * 0.95;
        wakePos[i * 6] = p.x + nx * (w + jag); wakePos[i * 6 + 1] = 0.025; wakePos[i * 6 + 2] = p.z + nz * (w + jag);
        wakePos[i * 6 + 3] = p.x - nx * (w + jag); wakePos[i * 6 + 4] = 0.025; wakePos[i * 6 + 5] = p.z - nz * (w + jag);
        wakeAlpha[i * 2] = a; wakeAlpha[i * 2 + 1] = a;
      }
      wakeGeo.attributes.position.needsUpdate = true;
      wakeGeo.attributes.aAlpha.needsUpdate = true;
      wakeMesh.visible = true;
    } else {
      wakeMesh.visible = false;
    }
    // flag flutter on boat D & B
    for (const k of ['D', 'B']) {
      const b = ctx.boats[k];
      const flag = b.group.userData.flag;
      if (flag) {
        const w = windAt(pos.x, pos.z, t) + (k === 'D' && tr.moving ? 0.8 : 0);
        const posAttr = flag.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const base = flag.userData.baseX ? null : 0;
          // store base positions once
          if (!flag.userData.base) flag.userData.base = Array.from({ length: posAttr.count }, (_, j) => [posAttr.getX(j), posAttr.getY(j), posAttr.getZ(j)]);
          const b0 = flag.userData.base[i];
          const fx = clamp((-b0[0]) / 0.34, 0, 1); // 0 at staff, 1 at tip
          posAttr.setZ(i, Math.sin(t * (7 + 4 * w) - fx * 4.5 + b0[1] * 6) * 0.045 * fx * (0.35 + w));
          posAttr.setY(i, b0[1] - fx * fx * 0.04 * (0.4 + w));
          posAttr.setX(i, b0[0]);
        }
        posAttr.needsUpdate = true;
      }
    }
  });
}

// ============================================================ dripping water
export function buildDrips(scene, ctx) {
  const root = ctx.lifeRoot || grp(scene, 0, 0, 0);
  const emitters = [];
  const addEmitter = (getPos, groundY, period, offset, fallFrac = 0.32, size = 1) => {
    const bead = sphere(root, 0.016 * size, new THREE.MeshBasicMaterial({ color: 0xdff6f8, transparent: true, opacity: 0.85, toneMapped: false }), 0, -10, 0, { cast: false, recv: false, ws: 6, hs: 5 });
    const drop = sphere(root, 0.02 * size, new THREE.MeshBasicMaterial({ color: 0xf2fdfe, transparent: true, opacity: 0.92, toneMapped: false }), 0, -10, 0, { cast: false, recv: false, ws: 6, hs: 5 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.07, 20), new THREE.MeshBasicMaterial({ color: 0xe8fbfc, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.layers.set(L.FX);
    root.add(ring);
    bead.layers.set(L.FX); drop.layers.set(L.FX);
    emitters.push({ getPos, groundY, period, offset, fallFrac, size, bead, drop, ring });
  };
  const isDock = (x, z) => (x <= -4 || z >= 5) && x >= -12 && x <= 12 && z <= 12;
  // umbrella rim drips
  if (ctx.umbrellaPoints) {
    ctx.umbrellaPoints.forEach((p, i) => {
      if (i % 2 === 1) return; // 3-4 drippers
      const pp = p.clone();
      addEmitter(() => pp, isDock(pp.x, pp.z) ? 1.41 : 0.01, 2.2 + i * 0.35, i * 0.77, 0.3, 1.0);
    });
  }
  // boat gunwale drips (moored boats) - use world cleat positions slightly inboard/up
  for (const k of ['A', 'B', 'C']) {
    const b = ctx.boats[k];
    if (!b) continue;
    const keys = ['bowR', 'sternR'];
    keys.forEach((key, i) => {
      const p = b.worldCleats[key].clone(); p.y += 0.06;
      addEmitter(() => p, 0.01, 2.6 + i * 0.6 + k.charCodeAt(0) * 0.13, i * 1.1 + k.charCodeAt(0) * 0.37, 0.3, 1.1);
    });
  }
  // boat D gunwale drip follows the boat (hidden when far)
  {
    const b = ctx.boats.D;
    const local = V(-1.2, 0.45, 0.55);
    const wp = V();
    addEmitter(() => { wp.copy(local).applyMatrix4(b.group.matrixWorld); return wp; }, 0.01, 3.1, 0.4, 0.3, 1.1);
  }
  // lamp ring drips
  for (const lamp of ctx.lamps) {
    const p = V(lamp.x, lamp.topY - 0.12, lamp.z + 0.3);
    addEmitter(() => p, 1.41, 3.4 + (lamp.x % 1) * 1.3, lamp.z * 0.7, 0.22, 1.1);
  }
  // warehouse roller door edge drips
  {
    const p = V(-8.5, 3.1, 4.15);
    addEmitter(() => p, 1.41, 2.9, 1.3, 0.3, 1.0);
    const p2 = V(-8.45, 4.25, 5.3);
    addEmitter(() => p2, 1.41, 3.6, 2.2, 0.28, 1.0);
  }

  ctx.extraUpdaters = ctx.extraUpdaters || [];
  const tmp = V();
  ctx.extraUpdaters.push((t, camera, env) => {
    for (const e of emitters) {
      const p = e.getPos().clone();
      const cyc = (((t + e.offset) % e.period) + e.period) % e.period / e.period; // 0..1
      const waitEnd = 1 - e.fallFrac - 0.18;
      const fallEnd = waitEnd + e.fallFrac;
      if (cyc < waitEnd) {
        // bead swelling at the edge
        const grow = cyc / waitEnd;
        e.bead.visible = true;
        e.bead.position.set(p.x, p.y - 0.012 - grow * 0.01, p.z);
        e.bead.scale.setScalar(0.55 + grow * 0.75);
        e.drop.visible = false; e.ring.visible = false;
      } else if (cyc < fallEnd) {
        const f = (cyc - waitEnd) / e.fallFrac;
        const yy = lerp(p.y - 0.03, e.groundY, f * f);
        e.bead.visible = false;
        e.drop.visible = true;
        e.drop.position.set(p.x, yy, p.z);
        e.drop.scale.setScalar(1 + f * 0.4);
        e.ring.visible = false;
      } else {
        const f = (cyc - fallEnd) / 0.18;
        e.bead.visible = false; e.drop.visible = false;
        e.ring.visible = f < 1;
        e.ring.position.set(p.x, e.groundY + 0.012, p.z);
        const sc = 0.5 + f * 2.2;
        e.ring.scale.set(sc, sc, 1);
        e.ring.material.opacity = 0.65 * (1 - f);
      }
    }
  });
}

// ============================================================ summary builder
export function buildLife(scene, ctx) {
  buildFarHarbor(scene, ctx);
  buildBuoys(scene, ctx);
  buildFish(scene, ctx);
  buildGulls(scene, ctx);
  buildCat(scene, ctx);
  buildBoatDynamics(scene, ctx);
}
