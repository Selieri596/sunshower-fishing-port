// Sky, harbor water surface (planar reflection + posterized colour blocks), water cross-section
// glass walls, puddles, rain, rainbow, mist, seaweed, underwater sediment strips.
import * as THREE from 'three';
import {
  toon, basic, glow, box, boxB, cyl, sphere, torus, tube, grp, groundRect, U, PAL, L, setLayer,
  mulberry32, clamp, lerp, smoothstep, TAU, sprite, canvasTex, glowTex,
} from './core.js';
import * as T from './tex.js';
import { REFL } from './pipeline.js';
import { quad } from './world.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const GLSL_NOISE = /* glsl */`
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  float a = hash21(i), b = hash21(i+vec2(1,0)), c = hash21(i+vec2(0,1)), d = hash21(i+vec2(1,1));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
// expanding concentric rings from a jittered grid of rain drop emitters
float rippleField(vec2 p, float t){
  float sum = 0.0;
  for (int layer = 0; layer < 2; layer++) {
    float sc = layer == 0 ? 1.5 : 2.65;
    vec2 q = p / sc + float(layer) * 17.3;
    vec2 id = floor(q); vec2 f = fract(q);
    float rnd = hash21(id + float(layer) * 5.1);
    vec2 c = vec2(hash21(id + 1.3), hash21(id + 2.7)) * 0.56 + 0.22;
    float period = 1.5 + rnd * 1.5;
    float cyc = (t + rnd * period) / period;
    float age = fract(cyc) * period / 1.25;
    float d = length(f - c) * sc;
    float radius = age * 0.30;
    float w = (d - radius) * 30.0;
    float ring = sin(w * 1.8) * exp(-w * w * 1.2) * (1.0 - smoothstep(0.75, 1.25, age)) * step(age, 1.25);
    sum += ring;
  }
  return sum;
}`;

// ============================================================ sky dome
export function buildSky(scene, ctx) {
  const geo = new THREE.SphereGeometry(120, 32, 20);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uCloud: U.cloud, uSunDir: U.sunDir },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec3 vDir;
      uniform float uTime; uniform float uCloud; uniform vec3 uSunDir;
      float hash(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.7); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + vec2(11.3, 7.1); a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.1, 1.0);
        vec3 top = vec3(0.40, 0.86, 1.30);
        vec3 midc = vec3(1.12, 1.46, 1.64);
        vec3 hor = vec3(1.95, 2.16, 2.18);
        vec3 col = mix(hor, midc, smoothstep(0.0, 0.2, h));
        col = mix(col, top, smoothstep(0.14, 0.75, h));
        // sun glow & disc
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += vec3(1.3, 1.05, 0.68) * pow(sd, 260.0) * 3.2;
        col += vec3(1.1, 0.92, 0.68) * pow(sd, 9.0) * 0.32;
        // thin high clouds drifting
        if (d.y > 0.01) {
          vec2 cp = d.xz / (d.y + 0.14) * 0.9;
          vec2 drift = vec2(uTime * 0.014, uTime * 0.005);
          float n = fbm(cp + drift) * 0.6 + fbm(cp * 2.2 - drift * 1.6 + 4.0) * 0.4;
          float cl = smoothstep(0.44, 0.72, n) * smoothstep(0.0, 0.14, d.y) * (1.0 - smoothstep(0.6, 0.95, d.y) * 0.35);
          col = mix(col, vec3(2.55, 2.6, 2.55), cl * 0.78);
        }
        // cloud cover dims and cools the sky a little
        col = mix(col, col * vec3(0.72, 0.81, 0.9), uCloud * 0.5);
        // soft haze at horizon
        col = mix(vec3(1.98, 2.18, 2.18), col, smoothstep(-0.06, 0.22, d.y));
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  sky.layers.set(L.FX);
  scene.add(sky);
  ctx.skyMat = mat;
  ctx.skyMesh = sky;
  return sky;
}

// ============================================================ water surface
export function buildWater(scene, ctx) {
  ctx.puddleSpecs = ctx.puddleSpecs || [];
  const g = grp(scene, 0, 0, 0);

  // ---------------- water surface shader ----------------
  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.time, uCloud: U.cloud, uRain: U.rain, uSunDir: U.sunDir,
      tRefl: REFL.waterTex, uReflMatrix: REFL.waterMatrix,
      uGust: U.gustFront, // vec4(sFront, strength, dirX, dirZ)
      uFoam: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) },
      uFoamCount: { value: 0 },
    },
    vertexShader: /* glsl */`
      uniform mat4 uReflMatrix;
      varying vec3 vWorld;
      varying vec4 vRefl;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vRefl = uReflMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime, uCloud, uRain;
      uniform sampler2D tRefl;
      uniform vec3 uSunDir;
      uniform vec4 uGust;
      uniform vec4 uFoam[10];
      uniform int uFoamCount;
      varying vec3 vWorld;
      varying vec4 vRefl;
      ${GLSL_NOISE}
      float waveH(vec2 p, float t){
        float h = 0.0;
        h += sin(p.x * 0.85 + p.y * 0.55 + t * 1.05) * 0.55;
        h += sin(p.x * -0.62 + p.y * 1.25 + t * 0.82) * 0.34;
        h += sin(p.x * 1.9 + p.y * 1.55 + t * 1.55) * 0.14;
        return h;
      }
      void main(){
        vec2 p = vWorld.xz;
        float t = uTime;
        float amp = 0.052;
        float eps = 0.09;
        float h0 = waveH(p, t);
        float hx = waveH(p + vec2(eps, 0.0), t);
        float hz = waveH(p + vec2(0.0, eps), t);
        vec3 n = normalize(vec3(-(hx - h0) * amp / eps, 1.0, -(hz - h0) * amp / eps));

        // gust ripple patch travelling along wind direction
        float gs = dot(p, uGust.zw);
        float gband = exp(-pow((gs - uGust.x) / 1.5, 2.0)) * uGust.y;
        float gwave = sin(gs * 5.5 - t * 4.0 + p.x * 1.3) * 0.5 + 0.5;
        n.xz += vec2(uGust.z, uGust.w) * gband * 0.16 * sin(gs * 7.0 - t * 5.0 + p.y * 2.0);

        // rain ripples
        float rip = rippleField(p * 1.0, t);
        float ripEps = 0.06;
        float rpx = rippleField(p + vec2(ripEps, 0.0), t) - rip;
        float rpz = rippleField(p + vec2(0.0, ripEps), t) - rip;
        n.xz -= vec2(rpx, rpz) * 0.32 * (0.35 + 0.65 * uRain);

        vec3 V = normalize(cameraPosition - vWorld);
        float ndv = clamp(dot(n, V), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 2.6);
        float k = clamp(0.40 + 0.56 * fres, 0.0, 0.96);

        // ---- posterized / blocky reflection ----
        vec2 ruv = vRefl.xy / max(vRefl.w, 0.0001);
        ruv += n.xz * 0.05;
        vec2 cellScale = vec2(1.0 / 0.46);
        vec2 cpos = (p + n.xz * 0.35) * cellScale;
        vec2 cid = floor(cpos);
        float crand = hash21(cid);
        float ctime = t * (0.55 + 0.5 * crand) + crand * 23.0;
        float cwave = sin(ctime) * 0.5 + 0.5;
        ruv += (vec2(crand, fract(crand * 7.31)) - 0.5) * 0.045 * (0.3 + 0.7 * cwave);
        vec3 refl = texture2D(tRefl, clamp(ruv, vec2(0.002), vec2(0.998))).rgb;
        refl *= vec3(0.86, 0.99, 1.0);
        // quantize to flat colour blocks
        refl = floor(refl * 4.0 + 0.5) / 4.0;
        // break-up: crest cells dissolve into pale sea-glass colour
        float frag = smoothstep(0.62, 0.92, sin(ctime * 0.8 + crand * 6.283) * 0.5 + 0.5);
        refl = mix(refl, vec3(0.55, 0.83, 0.82), frag * 0.45);

        // ---- water body colour (layered teal) ----
        vec3 deep = vec3(0.015, 0.20, 0.34);
        vec3 midc = vec3(0.05, 0.40, 0.50);
        vec3 lightc = vec3(0.24, 0.68, 0.68);
        float band = smoothstep(-0.35, 0.5, h0 + n.x * 1.6);
        vec3 body = mix(deep, midc, band);
        body = mix(body, lightc, smoothstep(0.55, 0.95, band) * 0.5);
        // stylized wave crest highlight ribbons
        float ribbon = smoothstep(0.62, 0.82, 0.5 + 0.5 * sin(p.x * 2.3 + p.y * 1.4 + t * 1.1 + h0 * 2.0));
        body = mix(body, lightc * 1.08, ribbon * 0.22);

        vec3 col = mix(body, refl * 1.05, k);

        // sun glints / sparkles (sparse)
        vec2 sp = floor(p * 16.0 + n.xz * 2.5);
        float tick = floor(t * 2.2 + hash21(sp) * 4.0);
        float sh = hash21(sp + tick * 3.7);
        float sparkle = smoothstep(0.992, 1.0, sh) * (0.35 + 0.65 * ndv);
        col += vec3(1.0, 0.92, 0.72) * sparkle * 1.3 * (1.0 - uCloud * 0.8);

        // rain rings highlight
        col += vec3(0.75, 0.95, 0.95) * max(rip, 0.0) * 0.07 * (0.4 + 0.6 * uRain);

        // ---- foam ----
        vec3 foamCol = vec3(0.90, 0.97, 0.95);
        float foam = 0.0;
        // quay walls (x=-4 for z<5, z=5 for x>-4)
        float dW = 99.0;
        if (p.y < 5.0 && p.x > -4.0) dW = min(dW, abs(p.x + 4.0));
        if (p.x > -4.0 && p.y < 5.0) dW = min(dW, abs(p.y - 5.0));
        // breakwater body box x[-4,1.6], z[-9.6,-7.8]
        vec2 bq = abs(p - vec2(-1.2, -8.7)) - vec2(2.85, 0.92);
        float dB = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0);
        dW = min(dW, max(dB, 0.0) + 1.0);
        // hill foot ellipse approx
        vec2 hq = (p - vec2(9.9, -8.7)) / vec2(4.55, 4.45);
        float dH = (length(hq) - 1.0) * 4.5;
        dW = min(dW, max(dH, 0.0));
        // contact shadow along walls
        float contact = smoothstep(1.0, 0.0, dW);
        col = mix(col, deep * 0.8, contact * 0.4);
        float wf = smoothstep(0.36, 0.0, dW);
        float wpulse = 0.55 + 0.45 * sin(t * 1.9 + p.x * 5.0 + p.y * 4.3);
        float wfoam = wf * (0.35 + 0.65 * wpulse) * (0.5 + 0.35 * uRain + 0.5 * gband);
        foam = max(foam, wfoam * 0.85);
        // explicit sources (boats, tetrapods, etc.)
        for (int i = 0; i < 10; i++) {
          if (i >= uFoamCount) break;
          vec4 s = uFoam[i];
          float d = length(p - s.xy);
          float ring = smoothstep(s.z + 0.42, s.z - 0.05, d) * (0.45 + 0.55 * sin(t * 2.2 + d * 8.5 + float(i) * 1.7));
          foam = max(foam, ring * 0.75 * s.w);
        }
        foam = clamp(foam, 0.0, 1.0);
        col = mix(col, foamCol, foam * 0.8);

        // ---- alpha for seeing through to the seabed ----
        float alpha = mix(0.88, 0.30, smoothstep(0.42, 0.93, ndv));
        alpha = max(alpha, k * 0.78);
        alpha = clamp(alpha + foam * 0.5, 0.0, 0.97);
        // cloud dims brightness slightly
        col *= 1.0 - 0.12 * uCloud;

        gl_FragColor = vec4(col, alpha);
      }`,
    transparent: true, depthWrite: false, fog: false,
  });
  const waterGeo = new THREE.PlaneGeometry(16, 17);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(4.0, 0.0, -3.5); // x -4..12, z -12..5
  water.renderOrder = 2;
  water.layers.set(L.WATER);
  g.add(water);
  ctx.waterMat = waterMat;
  ctx.waterMesh = water;

  // ---------------- cross-section water glass walls ----------------
  const glassMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uCloud: U.cloud, uRain: U.rain },
    vertexShader: `varying vec2 vUv; varying vec3 vWorld; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv; varying vec3 vWorld;
      uniform float uTime, uCloud, uRain;
      void main(){
        vec3 topC = vec3(0.42, 0.80, 0.80);
        vec3 botC = vec3(0.10, 0.42, 0.52);
        vec3 col = mix(botC, topC, smoothstep(0.0, 1.0, vUv.y));
        // diagonal light caustic streaks
        float s = sin((vWorld.y * 7.0 + vWorld.x * 2.2 + vWorld.z * 1.7) + uTime * 0.35);
        float s2 = sin((vWorld.y * 11.0 - vWorld.x * 1.3 - vWorld.z * 2.4) - uTime * 0.25 + 1.7);
        float streak = smoothstep(0.86, 1.0, 0.5 + 0.5 * s) * 0.5 + smoothstep(0.9, 1.0, 0.5 + 0.5 * s2) * 0.35;
        col += vec3(0.55, 0.85, 0.82) * streak * 0.5;
        // top waterline highlight
        float line = smoothstep(0.04, 0.0, 1.0 - vUv.y);
        col = mix(col, vec3(0.88, 0.99, 0.97), line * 0.75);
        // subtle vertical edge darkening for glass feel
        float alpha = 0.24 + 0.14 * (1.0 - vUv.y) + streak * 0.12;
        col *= 1.0 - 0.15 * uCloud;
        gl_FragColor = vec4(col, alpha);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  ctx.sideGlassMat = glassMat;
  // east wall x=12, z -4.65..5, y -1.3..0
  quad(g, [[12.002, -1.3, -4.65], [12.002, -1.3, 5], [12.002, 0, 5], [12.002, 0, -4.65]],
    [[0, 0], [1, 0], [1, 1], [0, 1]], glassMat, { normal: [1, 0, 0], recv: false }).layers.set(L.WATER);
  // north wall z=-12, x -4..5.7
  quad(g, [[-4, -1.3, -12.002], [-4, 0, -12.002], [5.7, 0, -12.002], [5.7, -1.3, -12.002]],
    [[0, 0], [0, 1], [1, 1], [1, 0]], glassMat, { normal: [0, 0, -1], recv: false }).layers.set(L.WATER);

  // sediment layer strips under water cross-section (between base bottom and seabed)
  const sedMat = toon(0xffffff, { map: T.texEarth() });
  const sed1 = quad(g, [[12.004, -1.7, -4.65], [12.004, -1.7, 5], [12.004, -1.26, 5], [12.004, -1.26, -4.65]],
    [[0, 0], [3.2, 0], [3.2, 0.15], [0, 0.15]], sedMat, { normal: [1, 0, 0], recv: false });
  const sed2 = quad(g, [[-4, -1.7, -12.004], [-4, -1.26, -12.004], [5.7, -1.26, -12.004], [5.7, -1.7, -12.004]],
    [[0, 0], [0, 0.15], [3.2, 0.15], [3.2, 0]], sedMat, { normal: [0, 0, -1], recv: false });
  sed1.receiveShadow = false; sed2.receiveShadow = false;

  // glass edge frame lines (crisp model-tank rim)
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xe8fbf7, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  box(g, 0.024, 0.024, 9.65, rimMat, 12.008, 0.012, 0.17, { cast: false, recv: false }).layers.set(L.WATER);
  box(g, 9.7, 0.024, 0.024, rimMat, 0.85, 0.012, -12.008, { cast: false, recv: false }).layers.set(L.WATER);
  box(g, 0.024, 0.024, 9.65, rimMat, 12.008, -1.69, 0.17, { cast: false, recv: false }).layers.set(L.WATER);
  box(g, 9.7, 0.024, 0.024, rimMat, 0.85, -1.69, -12.008, { cast: false, recv: false }).layers.set(L.WATER);

  // ---------------- underwater seaweed (animated shader ribbons) ----------------
  {
    const clumps = [[0.6, -3.1], [-1.4, 1.8], [6.4, -0.4], [9.7, 1.3], [3.0, -6.6], [-2.2, -7.0], [10.6, -3.9]];
    const rng = mulberry32(1201);
    const uni = { uTime: U.time };
    const mat = new THREE.ShaderMaterial({
      uniforms: uni,
      vertexShader: /* glsl */`
        uniform float uTime;
        attribute float aPhase;
        attribute float aLen;
        varying float vY;
        void main(){
          vec3 p = position;
          float f = clamp(p.y / aLen, 0.0, 1.0);
          float sway = sin(uTime * 1.25 + aPhase + p.y * 2.6 + p.x * 3.0) * 0.16 + sin(uTime * 2.0 + aPhase * 1.7 + p.y * 4.0) * 0.05;
          p.x += sway * f * f * aLen * 0.9;
          p.z += cos(uTime * 1.05 + aPhase * 1.3 + p.y * 2.2) * 0.12 * f * f * aLen;
          vY = f;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        varying float vY;
        void main(){
          vec3 dark = vec3(0.02, 0.11, 0.07);
          vec3 lite = vec3(0.09, 0.27, 0.15);
          vec3 col = mix(dark, lite, vY);
          gl_FragColor = vec4(col, 1.0);
        }`,
      side: THREE.DoubleSide,
    });
    const floorY = ctx.seaFloorY || (() => -1.33);
    const positions = [], phases = [], lens = [], idx = [];
    let vOff = 0;
    for (const [cx, cz] of clumps) {
      const blades = 7 + ((rng() * 4) | 0);
      for (let b = 0; b < blades; b++) {
        const ang = rng() * TAU, r = rng() * 0.16;
        const bx = cx + Math.cos(ang) * r, bz = cz + Math.sin(ang) * r;
        const by = floorY(bx, bz) + 0.01;
        const len = 0.45 + rng() * 0.55, w = 0.055 + rng() * 0.03;
        const rot = rng() * TAU;
        const segs = 6;
        const phase = rng() * TAU;
        const dirx = Math.cos(rot), dirz = Math.sin(rot);
        for (let i = 0; i <= segs; i++) {
          const f = i / segs;
          const y = f * len;
          const half = w * (1 - f * 0.85) * 0.5;
          positions.push(bx - dirz * half, by + y, bz + dirx * half, bx + dirz * half, by + y, bz - dirx * half);
          phases.push(phase, phase); lens.push(len, len);
        }
        for (let i = 0; i < segs; i++) {
          const a = vOff + i * 2, b2 = a + 1, c = a + 2, d = a + 3;
          idx.push(a, b2, c, b2, d, c);
        }
        vOff += (segs + 1) * 2;
      }
    }
    // wall-attached seaweed tufts along the quay walls near the waterline
    const wallRoots = [];
    for (let z = -7.2; z <= 4.7; z += 0.82) wallRoots.push({ x: -3.975, z: z + (rng() - 0.5) * 0.35, nx: 1, nz: 0, tx: 0, tz: 1 });
    for (let x = -3.5; x <= 5.0; x += 0.88) wallRoots.push({ x: x + (rng() - 0.5) * 0.3, z: 4.975, nx: 0, nz: -1, tx: 1, tz: 0 });
    for (let x = 10.95; x <= 11.75; x += 0.45) wallRoots.push({ x: x + (rng() - 0.5) * 0.2, z: 4.975, nx: 0, nz: -1, tx: 1, tz: 0 });
    // breakwater south face roots
    for (let x = -3.4; x <= 0.9; x += 0.8) wallRoots.push({ x: x + (rng() - 0.5) * 0.3, z: -7.775, nx: 0, nz: 1, tx: 1, tz: 0 });
    for (const rt of wallRoots) {
      const blades = 4 + ((rng() * 3) | 0);
      for (let b = 0; b < blades; b++) {
        const along = (rng() - 0.5) * 0.34;
        const rx = rt.x + rt.tx * along, rz = rt.z + rt.tz * along;
        const ry = -0.08 + rng() * 0.3;
        const len = 0.32 + rng() * 0.42, w = 0.045 + rng() * 0.025;
        const segs = 5, phase = rng() * TAU;
        const bend = (rng() - 0.5) * 0.12;
        for (let i = 0; i <= segs; i++) {
          const f = i / segs;
          const y = ry + f * len;
          const out = 0.035 + f * 0.07 + Math.sin(f * 2.2) * 0.04;
          const cx = rx + rt.nx * out + rt.tx * bend * f * f;
          const cz = rz + rt.nz * out + rt.tz * bend * f * f;
          const half = w * (1 - f * 0.7) * 0.5;
          positions.push(cx - rt.tx * half, y, cz - rt.tz * half, cx + rt.tx * half, y, cz + rt.tz * half);
          phases.push(phase, phase); lens.push(len, len);
        }
        for (let i = 0; i < segs; i++) {
          const a = vOff + i * 2, b2 = a + 1, c = a + 2, d = a + 3;
          idx.push(a, b2, c, b2, d, c);
        }
        vOff += (segs + 1) * 2;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
    geo.setAttribute('aLen', new THREE.Float32BufferAttribute(lens, 1));
    geo.setIndex(idx);
    const sea = new THREE.Mesh(geo, mat);
    sea.frustumCulled = false;
    sea.layers.set(L.FX);
    g.add(sea);
    ctx.seaweedMesh = sea;
  }

  // ---------------- puddles ----------------
  const puddleMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.time, uCloud: U.cloud, uRain: U.rain,
      tRefl: REFL.puddleTex, uReflMatrix: REFL.puddleMatrix,
    },
    vertexShader: /* glsl */`
      uniform mat4 uReflMatrix;
      varying vec3 vWorld; varying vec4 vRefl;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz; vRefl = uReflMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uTime, uCloud, uRain;
      uniform sampler2D tRefl;
      varying vec3 vWorld; varying vec4 vRefl;
      ${GLSL_NOISE}
      void main(){
        vec2 p = vWorld.xz;
        float t = uTime;
        vec2 ruv = vRefl.xy / max(vRefl.w, 0.0001);
        float rip = rippleField(p * 1.6 + 3.1, t);
        float rEps = 0.05;
        float rx = rippleField((p + vec2(rEps, 0.0)) * 1.6 + 3.1, t) - rip;
        float rz = rippleField((p + vec2(0.0, rEps)) * 1.6 + 3.1, t) - rip;
        ruv += vec2(rx, rz) * 0.018 + vec2(sin(p.y * 5.0 + t * 1.2), cos(p.x * 4.6 + t * 1.0)) * 0.0035;
        vec3 refl = texture2D(tRefl, clamp(ruv, vec2(0.002), vec2(0.998))).rgb;
        refl = floor(refl * 6.0 + 0.5) / 6.0;
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.5);
        vec3 sky = vec3(0.26, 0.54, 0.64);
        vec3 col = refl * 0.82;
        col = mix(col, vec3(0.2, 0.46, 0.58), 0.16 + 0.3 * fres);
        col += vec3(0.85, 0.98, 0.98) * max(rip, 0.0) * 0.2 * (0.4 + 0.6 * uRain);
        col *= 1.0 - 0.22 * uCloud;
        float alpha = 0.9;
        gl_FragColor = vec4(col, alpha);
      }`,
    transparent: true, depthWrite: false, fog: false,
  });
  ctx.puddleMat = puddleMat;
  const blobGeo = (rx, rz, seed) => {
    const shape = new THREE.Shape();
    const N = 30;
    for (let i = 0; i <= N; i++) {
      const a = i / N * TAU;
      const rr = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 5 + seed * 2.3) + 0.05 * Math.sin(a * 8 + seed * 0.7);
      const x = Math.cos(a) * rx * rr, y = Math.sin(a) * rz * rr;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    return geo;
  };
  ctx.puddles = [];
  for (const spec of ctx.puddleSpecs) {
    const y = spec.y ?? 1.405;
    // wet dark rim slightly larger
    const rim = new THREE.Mesh(blobGeo(spec.rx * 1.16, spec.rz * 1.16, spec.seed), new THREE.MeshBasicMaterial({ color: 0x7d989a, transparent: true, opacity: 0.3, depthWrite: false }));
    rim.position.set(spec.x, y - 0.004, spec.z);
    rim.scale.set(1, 1, 1); rim.rotation.y = spec.rot || 0;
    rim.renderOrder = 1;
    rim.receiveShadow = false; rim.castShadow = false;
    rim.layers.set(L.WATER);
    g.add(rim);
    const m = new THREE.Mesh(blobGeo(spec.rx, spec.rz, spec.seed + 0.7), puddleMat);
    m.position.set(spec.x, y, spec.z);
    m.rotation.y = spec.rot || 0;
    m.renderOrder = 2;
    m.layers.set(L.WATER);
    g.add(m);
    ctx.puddles.push(m);
  }

  // ---------------- rain (line segments animated in shader) ----------------
  {
    const N = 1900;
    const rng = mulberry32(1301);
    const pos = new Float32Array(N * 2 * 3);
    const rnd = new Float32Array(N * 2 * 2); // rand, speed
    const endF = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const x = -11.5 + rng() * 26.0, y0 = rng() * 12.0, z = -12.5 + rng() * 25.0;
      const r1 = rng(), spd = 6.5 + rng() * 3.5;
      for (let k = 0; k < 2; k++) {
        const o = (i * 2 + k);
        pos[o * 3] = x; pos[o * 3 + 1] = y0; pos[o * 3 + 2] = z;
        rnd[o * 2] = r1; rnd[o * 2 + 1] = spd;
        endF[o] = k;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 2));
    geo.setAttribute('aEnd', new THREE.BufferAttribute(endF, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.time, uRain: U.rain, uSlant: { value: new THREE.Vector2(0.18, 0.07) }, uCloud: U.cloud },
      vertexShader: /* glsl */`
        uniform float uTime, uRain; uniform vec2 uSlant;
        attribute vec2 aRnd; attribute float aEnd;
        varying float vA;
        void main(){
          float rnd = aRnd.x, spd = aRnd.y;
          float H = 12.0;
          float y = mod(position.y - uTime * spd, H);
          vec3 base = vec3(position.x, y + 0.15, position.z);
          // drift with the slant as it falls
          base.xz += uSlant * (H - y) * 0.12;
          vec3 dir = normalize(vec3(uSlant.x, -1.0, uSlant.y));
          float len = 0.20 + rnd * 0.17;
          vec3 p = base + dir * len * aEnd;
          p.y = max(p.y, 0.03);
          float vis = step(rnd, uRain * 0.92 + 0.06);
          vA = vis * (0.45 + 0.55 * fract(rnd * 9.7)) * (1.0 - 0.25 * smoothstep(0.6, 0.95, rnd / max(uRain, 0.05)));
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uCloud;
        varying float vA;
        void main(){
          vec3 col = vec3(1.0, 0.88, 0.60) * (0.95 - 0.3 * uCloud);
          gl_FragColor = vec4(col * vA * 0.82, vA * 0.46);
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    });
    const rain = new THREE.LineSegments(geo, mat);
    rain.frustumCulled = false;
    rain.renderOrder = 6;
    rain.layers.set(L.WATER);
    g.add(rain);
    ctx.rainMat = mat; ctx.rainMesh = rain;
  }

  // ---------------- rainbow (faint, appears when rain eases) ----------------
  {
    const geo = new THREE.RingGeometry(5.3, 6.25, 64, 1, 0, Math.PI);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: 0.0 }, uTime: U.time },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uOpacity, uTime;
        varying vec2 vP;
        void main(){
          float r = clamp((length(vP) - 5.3) / 0.95, 0.0, 1.0);
          // spectrum: red (inner) -> violet (outer)
          vec3 c = mix(vec3(1.0, 0.45, 0.35), vec3(1.0, 0.8, 0.4), smoothstep(0.0, 0.28, r));
          c = mix(c, vec3(0.55, 0.9, 0.55), smoothstep(0.22, 0.5, r));
          c = mix(c, vec3(0.45, 0.72, 1.0), smoothstep(0.45, 0.72, r));
          c = mix(c, vec3(0.72, 0.55, 0.95), smoothstep(0.68, 1.0, r));
          float fadeEdge = smoothstep(0.0, 0.15, r) * smoothstep(1.0, 0.82, r);
          float ang = atan(vP.y, vP.x);
          float ends = smoothstep(0.0, 0.25, sin(ang)) ;
          gl_FragColor = vec4(c * uOpacity * fadeEdge * 0.9, uOpacity * fadeEdge * ends);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    const rb = new THREE.Mesh(geo, mat);
    rb.position.set(2.6, -1.6, -11.6);
    rb.renderOrder = 3;
    rb.layers.set(L.WATER);
    g.add(rb);
    ctx.rainbowMat = mat; ctx.rainbowMesh = rb;
  }

  // ---------------- mist drifting over the north water strip ----------------
  {
    const blob = T.texSoftBlob(3);
    ctx.mist = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.SpriteMaterial({ map: blob, color: 0xf0fbff, transparent: true, opacity: 0.25 + i * 0.04, depthWrite: false, toneMapped: false });
      const s = new THREE.Sprite(m);
      const sc = 6.5 + i * 1.2;
      s.scale.set(sc, sc * 0.32, 1);
      s.position.set(-6 + i * 3.1, 0.55 + (i % 3) * 0.22, -11.2 + (i % 2) * 0.5);
      s.renderOrder = 3;
      s.layers.set(L.FX);
      g.add(s);
      ctx.mist.push({ sprite: s, x0: s.position.x, y: s.position.y, z: s.position.z, phase: i * 1.7, baseOp: m.opacity, osc: 0.9 + i * 0.23 });
    }
  }

  return g;
}
