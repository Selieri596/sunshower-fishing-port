// Sky, posterized planar-reflected harbor water, rain puddles, cutaway glass,
// golden sun-shower rain and rainbow.
import * as THREE from 'three';
import {
  PAL, LAYER, toon, basic, canvasTex, mulberry32, clamp, lerp, smoothstep, TAU, U, sprite,
} from './core.js';
import * as T from './textures.js';
import { LAYOUT, SUN_DIR } from './layout.js';
import { REFL } from './pipeline.js';

const Y = LAYOUT.base.topY;

// ------------------------------------------------------------------ sky, clouds, rainbow, mist
export function buildSky(scene, ctx) {
  const sunVec = new THREE.Vector3(...SUN_DIR).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    uniforms: {
      uTime: U.time,
      uSunDir: { value: sunVec },
      uCloud: U.cloud,
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      precision highp float;
      varying vec3 vDir;
      uniform vec3 uSunDir; uniform float uTime; uniform float uCloud;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      void main(){
        vec3 d = normalize(vDir);
        float y = clamp(d.y, -0.08, 1.0);
        // pale sunlit sky: creamy horizon into clear aqua
        vec3 horizon = vec3(0.63, 0.92, 0.93);
        vec3 mid = vec3(0.32, 0.72, 0.87);
        vec3 zen = vec3(0.12, 0.44, 0.74);
        vec3 col = mix(horizon, mid, smoothstep(-0.02, 0.26, y));
        col = mix(col, zen, smoothstep(0.22, 0.84, y));
        // very thin high-altitude brush-stroke cirrus
        vec2 q = vec2(atan(d.z, d.x) * 1.4, d.y * 5.2 + 0.4);
        float n = noise(q * 1.6 + vec2(uTime * 0.012, 0.0)) * 0.6 + noise(q * 3.8 - vec2(uTime * 0.02, 1.7)) * 0.4;
        float band = smoothstep(0.17, 0.62, d.y) * (1.0 - smoothstep(0.72, 0.98, d.y));
        col = mix(col, vec3(0.98, 0.995, 0.96), smoothstep(0.57, 0.83, n) * band * 0.34);
        // soft painted cloud bank sitting low in the backdrop (visible from the default high camera)
        float az = atan(d.z, d.x);
        float lowBand = smoothstep(-0.2, -0.055, d.y) * (1.0 - smoothstep(-0.005, 0.17, d.y));
        float hb = noise(vec2(az * 2.0 + uTime * 0.012, d.y * 19.0 + 0.7)) * 0.64 + noise(vec2(az * 4.3 - uTime * 0.018, d.y * 31.0)) * 0.36;
        col = mix(col, vec3(0.995, 1.0, 0.955), smoothstep(0.41, 0.77, hb) * lowBand * 0.58);
        float warmSide = smoothstep(0.05, 0.9, -d.z * 0.55 + d.x * 0.3);
        col = mix(col, vec3(1.0, 0.95, 0.83), lowBand * warmSide * 0.15);
        // warm bloom around the sun, which sits behind the viewer in the default view
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.84, 0.60) * pow(s, 18.0) * 0.16;
        col += vec3(1.0, 0.95, 0.82) * smoothstep(0.9972, 0.9995, s) * 1.4;
        // the faintest warm wash along the horizon
        col = mix(col, vec3(1.0, 0.945, 0.83), pow(1.0 - y, 5.0) * 0.09);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(110, 36, 20), skyMat);
  dome.frustumCulled = false; dome.renderOrder = -100; dome.layers.set(LAYER.FX);
  scene.add(dome);
  ctx.skyDome = dome;
  ctx.skyMat = skyMat;

  // ----- slow, thin, hand-painted clouds
  const cloudTex = T.texCloud();
  const cloudDefs = [
    [-34, 6.8, -52, 34, 10, 0.36, 0.18], [-8, 5.4, -58, 30, 9, 0.32, 0.14], [22, 7.0, -55, 32, 10, 0.34, 0.2],
    [-45, 8.5, -38, 30, 8.5, 0.3, 0.12], [38, 9.5, -44, 34, 10, 0.32, 0.22], [-20, 10.5, -60, 32, 9, 0.28, 0.1],
    [8, 12, -48, 26, 8, 0.28, 0.18], [46, 6.0, -18, 26, 8, 0.28, 0.14],
    [0, 17, -58, 30, 8, 0.22, 0.14], [30, 20, -50, 26, 8, 0.2, 0.2],
    [-24, 26, -56, 32, 9, 0.18, 0.16],
  ];
  ctx.clouds = [];
  cloudDefs.forEach(([x, y, z, sw, sh, op, speed], i) => {
    const mat = new THREE.SpriteMaterial({ map: cloudTex, color: 0xfffdf0, transparent: true, opacity: op, depthWrite: false, depthTest: true, fog: false, toneMapped: false });
    const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.set(sw, sh, 1); s.layers.set(LAYER.FX); s.renderOrder = -20;
    scene.add(s);
    ctx.clouds.push({ sprite: s, x0: x, y, z, speed, op, phase: i * 1.3 });
  });

  // ----- faint rainbow, appears only when the rain softens
  {
    const r0 = 6.35, r1 = 7.15, seg = 64;
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, th = Math.PI * u;
      for (const [j, rr] of [[0, r0], [1, r1]]) {
        pos.push(Math.cos(th) * rr, Math.sin(th) * rr, 0);
        uvs.push(u, j);
      }
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    const rainbowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uOpacity: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        precision highp float; varying vec2 vUv; uniform float uOpacity;
        void main(){
          float v = vUv.y;
          vec3 col = mix(vec3(0.97, 0.45, 0.38), vec3(1.0, 0.69, 0.32), smoothstep(0.0, 0.22, v));
          col = mix(col, vec3(0.98, 0.91, 0.48), smoothstep(0.2, 0.44, v));
          col = mix(col, vec3(0.54, 0.87, 0.70), smoothstep(0.42, 0.65, v));
          col = mix(col, vec3(0.43, 0.67, 0.94), smoothstep(0.62, 0.82, v));
          col = mix(col, vec3(0.64, 0.56, 0.9), smoothstep(0.8, 1.0, v));
          float a = smoothstep(0.0, 0.12, v) * smoothstep(1.0, 0.86, v) * pow(sin(3.14159 * vUv.x), 0.6);
          gl_FragColor = vec4(col * 1.15, a * uOpacity);
        }
      `,
    });
    const rainbow = new THREE.Mesh(geo, rainbowMat);
    rainbow.position.set(2.3, 0.8, -9.15);
    rainbow.layers.set(LAYER.FX); rainbow.renderOrder = 2; rainbow.visible = false; rainbow.frustumCulled = false;
    scene.add(rainbow);
    ctx.rainbow = rainbow; ctx.rainbowMat = rainbowMat;
  }

  // ----- low drifting mist over the far water
  ctx.mist = [];
  const mistTex = T.texCloud();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.SpriteMaterial({ map: mistTex, color: 0xe9f8f2, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false, fog: true });
    const s = new THREE.Sprite(m);
    const x0 = -4 + i * 1.45 + (i % 2) * 0.6, y = 0.55 + (i % 3) * 0.32, z = -10.2 - (i % 3) * 0.4;
    s.position.set(x0, y, z); s.scale.set(6.5 + (i % 3) * 2.2, 2.2 + (i % 2) * 0.7, 1);
    s.layers.set(LAYER.FX); s.renderOrder = 1;
    scene.add(s);
    ctx.mist.push({ sprite: s, x0, y, z, phase: i * 1.31, osc: (i % 2 ? 1 : -1) * (0.7 + (i % 3) * 0.15), baseOp: 0.085 + (i % 3) * 0.025 });
  }
  // soft golden glow where the sun catches the mist above the far basin
  ctx.sunGlow = sprite(scene, 0xffe3a2, 8.0, 4.5, 6.0, -8.0, 0.12, true);
  ctx.sunGlow.material.depthTest = false;
  ctx.sunGlow.renderOrder = -10;

  // a soft drifting shadow that darkens the wet quay as each cloud passes over
  {
    const g = new THREE.PlaneGeometry(27, 27);
    g.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: T.texShadow(), color: 0x264f57, transparent: true, opacity: 0,
      depthWrite: false, depthTest: true, toneMapped: false, fog: false,
    });
    const cloudShadow = new THREE.Mesh(g, shadowMat);
    cloudShadow.position.set(0, 1.414, 0);
    cloudShadow.layers.set(LAYER.FX);
    cloudShadow.renderOrder = 1;
    cloudShadow.visible = false;
    scene.add(cloudShadow);
    ctx.cloudShadow = cloudShadow;
  }
}

// ------------------------------------------------------------------ harbor water surface
const WATER_VERT = `
varying vec3 vWorld;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const WATER_FRAG = `
precision highp float;
uniform sampler2D tReflect;
uniform mat4 uReflectMatrix;
uniform float uTime, uCloud, uRain;
uniform vec4 uGust;
uniform vec4 uFoam[10];
varying vec3 vWorld;

float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main(){
  float t = uTime;
  vec2 p = vWorld.xz;
  // broad, slow swells + small ripple texture
  float w1 = sin(p.x * 1.45 + p.y * 1.86 + t * 0.96) + 0.45 * sin(p.x * 2.7 - p.y * 1.2 + t * 1.55);
  float w2 = cos(p.x * 2.1 - p.y * 0.7 + t * 0.7) + 0.5 * cos(p.x * 1.3 + p.y * 3.1 - t * 1.2);
  vec2 wave = vec2(w1, w2);
  float sCoord = p.x * uGust.z + p.y * uGust.w;
  float gustBand = exp(-pow((sCoord - uGust.x) / 1.55, 2.0)) * uGust.y;

  // ----- posterized planar reflection: snap the lookup into crisp, drifting blocks
  vec4 rc = uReflectMatrix * vec4(vWorld, 1.0);
  vec2 ruv = rc.xy / rc.w;
  vec2 drift = vec2(w1 * 0.0085 + 0.0028 * sin(t * 0.37 + p.y * 0.35),
                    w2 * 0.0070 + 0.0024 * cos(t * 0.29 + p.x * 0.4));
  vec2 wobUv = clamp(ruv + drift, 0.004, 0.996);
  vec2 cellA = vec2(0.0058, 0.0098);
  vec2 qUvA = (floor((wobUv + vec2(0.004 * sin(p.y * 0.9 + t * 0.7), 0.003 * cos(p.x * 0.8 - t * 0.6))) / cellA) + 0.5) * cellA;
  vec3 reflA = texture2D(tReflect, clamp(qUvA, 0.004, 0.996)).rgb;
  vec3 reflB = texture2D(tReflect, wobUv).rgb;
  vec3 refl = mix(reflB, reflA, 0.42);
  // quantize the reflected color into a handful of flat poster colors
  refl = floor(refl * 5.0 + 0.42) / 5.0;
  float rl = dot(refl, vec3(0.299, 0.587, 0.114));
  refl = mix(vec3(rl), refl, 1.24);

  // ----- water body: clear sea-glass aqua with banded internal light
  vec3 deepC = vec3(0.012, 0.145, 0.215);
  vec3 midC = vec3(0.024, 0.285, 0.36);
  vec3 liteC = vec3(0.085, 0.49, 0.495);
  vec3 body = mix(deepC, midC, 0.5 + 0.3 * sin(p.x * 0.52 + p.y * 0.71 + t * 0.25));
  body = mix(body, liteC, 0.15 + 0.1 * sin(p.x * 1.1 - p.y * 0.8 + t * 0.35));
  // broad flat current bands, like brush marks on an animation background
  float bands = step(0.54, fract((p.x * 0.26 + p.y * 0.39 - t * 0.065) + 0.14 * sin(p.x * 0.8 + p.y * 1.1 + t * 0.3)));
  body = mix(body, body * 1.23 + vec3(0.012, 0.022, 0.02), bands * 0.46);
  // translucent jade patches drifting under the surface, like sunlight through clean water
  float jade = smoothstep(0.44, 0.86, sin(p.x * 0.93 + p.y * 1.37 - t * 0.31) * 0.5 + 0.5);
  body = mix(body, vec3(0.07, 0.40, 0.42), jade * 0.26);
  // bright cyan ribbons along swell crests
  float crest = smoothstep(0.48, 0.95, sin(p.x * 0.82 + p.y * 0.94 - t * 0.56) * 0.5 + 0.5);
  body = mix(body, liteC, crest * 0.14);

  // ----- view-dependent mirror mix
  vec3 V = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.0);
  float mirror = mix(0.31, 0.82, fres);
  // warming/teal shifting of the reflection so it sits in the water palette
  vec3 reflTinted = refl * vec3(0.9, 1.02, 1.0) + vec3(0.006, 0.018, 0.022);
  vec3 col = mix(body, reflTinted, mirror);

  // ----- little warm-gold sun glints
  float gv = sin(p.x * 8.6 + p.y * 4.1 + t * 1.7) * sin(p.x * 3.4 - p.y * 7.9 - t * 1.25);
  float glint = smoothstep(0.68, 0.92, gv);
  // isolated flashing diamond flecks
  vec2 gcell = floor(p * 5.2 + vec2(t * 0.24, -t * 0.13));
  float gd = hash21(gcell);
  vec2 gf = fract(p * 5.2 + vec2(t * 0.24, -t * 0.13)) - 0.5;
  float fleck = step(0.955, gd) * smoothstep(0.16, 0.02, abs(gf.x) + abs(gf.y));
  col += vec3(1.0, 0.82, 0.53) * (glint * 0.24 + fleck * 0.5) * (1.0 - uCloud * 0.83);
  col += vec3(0.09, 0.11, 0.095) * gustBand * (0.5 + 0.5 * sin(p.x * 9.0 + p.y * 10.0 + t * 5.5));

  // ----- rain rings: concentric little circles appearing in cells
  vec2 rp = p * 1.72 + vec2(0.07, 0.03);
  vec2 rcell = floor(rp);
  vec2 rf = fract(rp) - 0.5;
  float rh = hash21(rcell);
  float rage = fract(t * 0.52 + rh * 3.0);
  vec2 rcen = (vec2(hash21(rcell + 7.3), hash21(rcell + 13.7)) - 0.5) * 0.42;
  float rd = abs(length(rf - rcen) - rage * 0.34);
  float ring = smoothstep(0.036, 0.006, rd) * (1.0 - rage) * step(rh, 0.34 + uRain * 0.34);
  col += vec3(0.45, 0.7, 0.67) * ring * (0.22 + 0.35 * uRain);

  // ----- foam patches pooling around tetrapods, stones and hulls
  for (int i = 0; i < 10; i++) {
    vec4 f = uFoam[i];
    if (f.w < 0.01) continue;
    vec2 d = p - f.xy;
    float rr = length(d);
    float ang = atan(d.y, d.x);
    float edge = f.z * (0.86 + 0.16 * sin(ang * 5.0 + t * 1.35 + float(i) * 1.7));
    float ringF = smoothstep(edge, edge - 0.22, rr) * smoothstep(0.1 * edge, 0.48 * edge, rr);
    float lace = 0.52 + 0.48 * sin(ang * 9.0 + rr * 7.0 + t * 1.65 - float(i) * 0.9);
    ringF *= smoothstep(0.15, 0.8, lace);
    col = mix(col, vec3(0.84, 0.97, 0.93), clamp(ringF * f.w * 0.95, 0.0, 0.9));
  }
  // gentle shore wash at the quay foot
  float shore = min(abs(p.y - 4.2), abs(p.x + 3.6));
  float wash = smoothstep(0.42, 0.03, shore) * (0.54 + 0.46 * sin(p.x * 4.8 + p.y * 3.3 + t * 1.25));
  col = mix(col, vec3(0.85, 0.96, 0.92), clamp(wash * 0.34, 0.0, 0.55));

  // subtle cloud shading on the water
  col *= (1.0 - 0.14 * uCloud);
  gl_FragColor = vec4(col, 0.95);
}`;

export function buildWater(scene, ctx) {
  // ----- surface
  const w = 12 - LAYOUT.westEdge, d = LAYOUT.southEdge - (-12);
  const geo = new THREE.PlaneGeometry(w, d, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const foam = [];
  for (let i = 0; i < 10; i++) {
    const f = ctx.foamSprites && ctx.foamSprites[i];
    foam.push(f ? new THREE.Vector4(f.baseX, f.baseZ, Math.min(1.2, f.baseScale * 0.62), Math.min(0.85, f.baseOpacity * 1.15)) : new THREE.Vector4(0, 0, 0, 0));
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tReflect: REFL.waterTex,
      uReflectMatrix: REFL.waterMatrix,
      uTime: U.time, uCloud: U.cloud, uRain: U.rain, uGust: U.gustFront,
      uFoam: { value: foam },
    },
    vertexShader: WATER_VERT, fragmentShader: WATER_FRAG,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const water = new THREE.Mesh(geo, mat);
  water.position.set((LAYOUT.westEdge + 12) / 2, 0.0, (LAYOUT.southEdge - 12) / 2);
  water.layers.set(LAYER.WATER);
  water.renderOrder = 3;
  water.frustumCulled = false;
  scene.add(water);
  ctx.waterMat = mat; ctx.waterMesh = water;

  // ----- cutaway glass on the camera-facing sides of the water volume
  const glassMatT = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: {
      uTime: U.time, uCloud: U.cloud,
      tCaustic: { value: T.texCaustic() },
      uTint: { value: new THREE.Color(0x43bdc0) },
    },
    vertexShader: `varying vec3 vWorld; varying vec2 vUv; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
      precision highp float;
      varying vec3 vWorld; varying vec2 vUv;
      uniform float uTime, uCloud; uniform sampler2D tCaustic;
      float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float t = uTime;
        float depth = clamp(-vWorld.y / 1.86, 0.0, 1.0);
        vec2 cp = vec2(vWorld.x + vWorld.z * 0.25, vWorld.y) * 0.37;
        vec3 ca = texture2D(tCaustic, cp * 1.3 + vec2(t * 0.018, -t * 0.011)).rgb;
        vec3 ca2 = texture2D(tCaustic, cp * 0.8 + vec2(-t * 0.012, t * 0.008) + 0.31).rgb;
        vec3 col = mix(vec3(0.27, 0.72, 0.70), vec3(0.035, 0.30, 0.39), smoothstep(0.05, 0.92, depth));
        col += (ca + ca2) * vec3(0.28, 0.45, 0.41) * (0.55 + 0.45 * (1.0 - depth));
        // thin bright meniscus at the waterline
        float men = smoothstep(0.055, 0.0, abs(vWorld.y - 0.015));
        col = mix(col, vec3(0.88, 1.0, 0.96), men * 0.7);
        // faint diagonal glass sheen and tiny drifting bubbles
        float sheen = pow(max(0.0, sin((vWorld.z + vWorld.x) * 0.75 + vWorld.y * 2.1 + 0.4)), 10.0) * 0.08;
        vec2 bc = floor(vec2(vWorld.x + vWorld.z, vWorld.y) * 4.0);
        float bubble = step(0.984, hash21(bc + floor(t * 0.3))) * smoothstep(0.09, 0.01, length(fract(vec2(vWorld.x + vWorld.z, vWorld.y) * 4.0 + vec2(0.2, 0.45)) - 0.5));
        col += vec3(0.65, 0.88, 0.82) * bubble * 0.28 + sheen;
        float a = 0.13 + 0.15 * depth + 0.075 * (ca.g + ca2.g) + men * 0.3;
        a *= (1.0 - 0.15 * uCloud);
        gl_FragColor = vec4(col, clamp(a, 0.0, 0.72));
      }
    `,
  });
  // East pane (x=12, z -4.6..4.2) and north pane (z=-12, x -3.6..7.3)
  const east = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.89, 1, 1), glassMatT);
  east.position.set(12.002, -0.915, -0.2); east.rotation.y = Math.PI / 2; east.layers.set(LAYER.GLASS); east.renderOrder = 5; scene.add(east);
  const north = new THREE.Mesh(new THREE.PlaneGeometry(10.9, 1.89, 1, 1), glassMatT);
  north.position.set(1.85, -0.915, -12.002); north.rotation.y = Math.PI; north.layers.set(LAYER.GLASS); north.renderOrder = 5; scene.add(north);
  // a thin glass-edge highlight along the two cut tops
  const edgeMat = basic(0xd9f7ee, { transparent: true, opacity: 0.5, depthWrite: false });
  const edgeE = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 8.8, 5, 1, true), edgeMat);
  edgeE.rotation.x = Math.PI / 2; edgeE.position.set(12.008, 0.025, -0.2); edgeE.layers.set(LAYER.FX); scene.add(edgeE);
  const edgeN = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 10.9, 5, 1, true), edgeMat);
  edgeN.rotation.z = Math.PI / 2; edgeN.position.set(1.85, 0.025, -12.008); edgeN.layers.set(LAYER.FX); scene.add(edgeN);
  ctx.cutawayGlassMat = glassMatT;

  buildPuddles(scene, ctx);
  buildRain(scene, ctx);
}

// ------------------------------------------------------------------ puddles: planar reflection decals
const PUDDLES = [
  { x: 3.05, z: 7.46, rx: 1.08, rz: 0.62, rot: -0.14, seed: 1.2 },
  { x: 5.06, z: 6.86, rx: 0.73, rz: 0.4, rot: 0.35, seed: 2.7 },
  { x: -2.08, z: 8.7, rx: 0.86, rz: 0.48, rot: 0.22, seed: 3.1 },
  { x: 8.65, z: 8.58, rx: 0.96, rz: 0.52, rot: -0.12, seed: 4.6 },
  { x: 10.62, z: 9.9, rx: 0.58, rz: 0.34, rot: 0.28, seed: 5.3 },
  { x: 1.56, z: 9.86, rx: 0.72, rz: 0.4, rot: 0.2, seed: 6.4 },
  { x: -0.62, z: 5.05, rx: 0.5, rz: 0.28, rot: -0.22, seed: 7.7 },
  { x: 6.86, z: 9.58, rx: 0.5, rz: 0.3, rot: -0.3, seed: 8.2 },
  { x: -2.15, z: 10.68, rx: 1.12, rz: 0.6, rot: -0.1, seed: 9.1 },
  { x: 4.05, z: 10.92, rx: 0.92, rz: 0.5, rot: 0.24, seed: 10.3 },
  { x: 8.2, z: 10.62, rx: 0.58, rz: 0.33, rot: 0.18, seed: 11.8 },
];
export { PUDDLES };

const PUDDLE_VERT = `
varying vec2 vUv; varying vec3 vWorld;
void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const PUDDLE_FRAG = `
precision highp float;
uniform sampler2D tReflect; uniform mat4 uReflectMatrix;
uniform float uTime, uCloud, uRain, uSeed;
varying vec2 vUv; varying vec3 vWorld;
float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 q = (vUv - 0.5) * 2.0;
  float ang = atan(q.y, q.x);
  float edge = 0.79 + 0.105 * sin(ang * 5.0 + uSeed * 2.1) + 0.052 * sin(ang * 9.0 - uSeed * 3.4) + 0.035 * sin(ang * 14.0 + 0.9);
  float rad = length(q);
  float mask = 1.0 - smoothstep(edge - 0.07, edge, rad);
  if (mask < 0.008) discard;
  float t = uTime;
  vec4 rc = uReflectMatrix * vec4(vWorld, 1.0);
  vec2 ruv = rc.xy / rc.w;
  vec2 wob = vec2(sin(q.y * 7.0 + t * 1.25 + uSeed), cos(q.x * 6.5 - t * 1.02 + uSeed * 2.1)) * 0.0024;
  // smooth, coherent reflection (only the colours are posterised, not the UVs)
  vec3 refl = texture2D(tReflect, clamp(ruv + wob, 0.004, 0.996)).rgb;
  vec2 ruv2 = clamp(ruv + wob * 0.55 + vec2(0.0025, 0.0018), 0.004, 0.996);
  refl = mix(refl, texture2D(tReflect, ruv2).rgb, 0.4);
  refl = floor(refl * 6.0 + 0.42) / 6.0;
  float rl = dot(refl, vec3(0.299, 0.587, 0.114));
  refl = mix(vec3(rl), refl, 1.22);
  vec3 base = vec3(0.028, 0.155, 0.2);
  vec3 col = mix(base, refl * vec3(0.9, 1.02, 1.0) + vec3(0.008, 0.022, 0.026), 0.87);
  // concentric rain rings inside the puddle
  vec2 rp = (q * 0.5 + 0.5) * 3.0;
  vec2 rc2 = floor(rp); vec2 rf = fract(rp) - 0.5;
  float h = hash21(rc2 + uSeed * 4.1);
  float age = fract(t * 0.62 + h * 2.7);
  vec2 c0 = (vec2(hash21(rc2 + 2.3), hash21(rc2 + 8.1)) - 0.5) * 0.42;
  float ring = smoothstep(0.045, 0.01, abs(length(rf - c0) - age * 0.36)) * (1.0 - age) * step(h, 0.2 + uRain * 0.42);
  col += vec3(0.58, 0.82, 0.78) * ring * 0.45;
  // sky sheen at the thin rim and soft warm glint
  col += vec3(0.9, 0.95, 0.86) * smoothstep(edge - 0.2, edge, rad) * (1.0 - smoothstep(edge - 0.02, edge, rad)) * 0.1;
  col += vec3(0.95, 0.78, 0.48) * pow(max(0.0, 1.0 - abs(q.x + 0.25) * 2.6 - abs(q.y - 0.1) * 3.1), 6.0) * 0.14 * (1.0 - uCloud);
  col *= (1.0 - 0.15 * uCloud);
  float alpha = mask * (0.88 + 0.09 * smoothstep(0.3, 0.9, rad));
  gl_FragColor = vec4(col, alpha);
}`;

export function buildPuddles(scene, ctx) {
  ctx.puddleMats = [];
  for (const p of PUDDLES) {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        tReflect: REFL.puddleTex, uReflectMatrix: REFL.puddleMatrix,
        uTime: U.time, uCloud: U.cloud, uRain: U.rain, uSeed: { value: p.seed },
      },
      vertexShader: PUDDLE_VERT, fragmentShader: PUDDLE_FRAG,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(p.rx * 2.0, p.rz * 2.0, 1);
    m.rotation.set(-Math.PI / 2, 0, p.rot);
    m.position.set(p.x, Y + 0.009, p.z);
    m.layers.set(LAYER.FX);
    m.renderOrder = 2;
    m.frustumCulled = false;
    scene.add(m);
    ctx.puddleMats.push(mat);
  }
  // darkening glaze around each puddle: thin, almost invisible wet halo
  const rng = mulberry32(313);
  for (const p of PUDDLES) {
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(p.rx * 3.0, p.rz * 3.0), new THREE.MeshBasicMaterial({ color: 0x315d64, transparent: true, opacity: 0.2, depthWrite: false, map: T.texShadow() }));
    halo.rotation.x = -Math.PI / 2; halo.rotation.z = p.rot; halo.position.set(p.x, Y + 0.006, p.z); halo.layers.set(LAYER.FX); halo.renderOrder = 1; scene.add(halo);
  }
}

// ------------------------------------------------------------------ golden sun-shower rain
const RAIN_VERT = `
uniform float uTime, uRain, uCloud;
uniform vec2 uSlant;
attribute float aEnd;
attribute float aSeed;
varying float vA;
varying float vWarm;
void main(){
  float speed = 10.5 + aSeed * 5.5;
  float yy = mod(position.y - uTime * speed + aSeed * 19.0, 17.0);
  float len = 0.24 + aSeed * 0.42 + uRain * 0.18;
  vec3 p = vec3(position.x, yy, position.z);
  p.x += uSlant.x * (17.0 - yy) * 0.62 + sin(uTime * 0.33 + aSeed * 20.0) * 0.12;
  p.z += uSlant.y * (17.0 - yy) * 0.62;
  p.x = mod(p.x + 15.5, 31.0) - 15.5;
  p.z = mod(p.z + 15.5, 31.0) - 15.5;
  p += vec3(uSlant.x * len, -len, uSlant.y * len) * aEnd;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  float density = smoothstep(0.0, 0.9, uRain * 1.32 - aSeed * 0.82 + 0.08);
  vA = (0.1 + aSeed * 0.26) * density * (0.86 + 0.14 * sin(uTime * 1.7 + aSeed * 31.0));
  vWarm = aSeed;
}`;
const RAIN_FRAG = `
precision highp float;
varying float vA;
varying float vWarm;
uniform float uCloud;
void main(){
  vec3 cool = vec3(0.8, 0.95, 0.98);
  vec3 warm = vec3(1.08, 0.83, 0.46);
  vec3 col = mix(cool, warm, 0.38 + 0.58 * vWarm);
  col *= (1.0 + 0.18 * (1.0 - uCloud));
  gl_FragColor = vec4(col, vA);
}`;

export function buildRain(scene, ctx) {
  const N = 2150;
  const pos = new Float32Array(N * 2 * 3);
  const aEnd = new Float32Array(N * 2);
  const aSeed = new Float32Array(N * 2);
  const rng = mulberry32(717);
  for (let i = 0; i < N; i++) {
    const x = -15.5 + rng() * 31, y = rng() * 17, z = -15.5 + rng() * 31, s = rng();
    for (let k = 0; k < 2; k++) {
      const j = i * 2 + k;
      pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z;
      aEnd[j] = k; aSeed[j] = s;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aEnd', new THREE.BufferAttribute(aEnd, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uRain: U.rain, uCloud: U.cloud, uSlant: U.rainSlant },
    vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false; lines.renderOrder = 12; lines.layers.set(LAYER.RAIN);
  scene.add(lines);
  ctx.rainLines = lines; ctx.rainShaderMat = mat;

  // a handful of extra warm, fat sparkle streaks that sit in front of the sun-lit spaces
  const sprites = [];
  for (let i = 0; i < 26; i++) {
    const s = ctx.rainSparkles || (ctx.rainSparkles = []);
    // reuse tiny glow sprites and drift them along with the rain; kept subtle
    const sp = sprite(scene, 0xffe3a4, 0.14 + rng() * 0.1, -10 + rng() * 20, 1 + rng() * 8, -8 + rng() * 14, 0.35, true);
    sp.material.depthTest = true;
    sp.userData = { bx: sp.position.x, by: sp.position.y, bz: sp.position.z, seed: rng() };
    s.push(sp);
  }
  ctx.updaters = ctx.updaters || [];
  ctx.updaters.push((t, env) => {
    if (!ctx.rainSparkles) return;
    for (const sp of ctx.rainSparkles) {
      const u = sp.userData;
      const y = (u.by - t * (3.6 + u.seed * 2.6));
      sp.position.y = ((y % 8.5) + 8.5) % 8.5 + 0.4;
      sp.position.x = u.bx + Math.sin(t * 0.3 + u.seed * 9) * 0.4 - env.windDock * 0.4; 
      sp.material.opacity = (0.2 + 0.25 * Math.sin(t * 2.1 + u.seed * 20) ** 2) * (0.45 + env.rain * 0.55);
    }
  });
}
