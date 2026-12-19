// Rendering pipeline:
//   planar reflections for harbor water + puddles -> HDR cel-color pass
//   -> normal/depth ink-outline pass -> soft bloom -> high-key editorial grade.
import * as THREE from 'three';

export const REFL = {
  waterTex: { value: null },
  waterMatrix: { value: new THREE.Matrix4() },
  puddleTex: { value: null },
  puddleMatrix: { value: new THREE.Matrix4() },
};

const NORMAL_VERT = `
varying vec3 vN;
varying float vDepth;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  #ifdef USE_INSTANCING
    mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  #endif
  vec3 n = normal;
  #ifdef USE_INSTANCING
    n = mat3(instanceMatrix) * n;
  #endif
  vN = normalize(normalMatrix * n);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const NORMAL_FRAG = `
varying vec3 vN;
varying float vDepth;
uniform float uFar;
void main(){
  vec3 n = normalize(vN);
  gl_FragColor = vec4(n * 0.5 + 0.5, clamp(vDepth / uFar, 0.0, 1.0));
}`;

const FS_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const COMPOSITE_FRAG = `
precision highp float;
uniform sampler2D tColor;
uniform sampler2D tNormal;
uniform sampler2D tBloom;
uniform vec2 uTexel;
uniform vec2 uNTexel;
uniform float uFar;
uniform float uEdgeFade;
uniform float uInk;
varying vec2 vUv;

vec3 lin2srgb(vec3 c){
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}

void main(){
  vec3 col = texture2D(tColor, vUv).rgb;
  vec4 nc = texture2D(tNormal, vUv);
  vec3 n0 = normalize(nc.rgb * 2.0 - 1.0);
  float dc = max(nc.a * uFar, 0.02);

  vec2 dx = vec2(uNTexel.x, 0.0);
  vec2 dy = vec2(0.0, uNTexel.y);
  vec4 nL = texture2D(tNormal, vUv - dx);
  vec4 nR = texture2D(tNormal, vUv + dx);
  vec4 nU = texture2D(tNormal, vUv + dy);
  vec4 nD = texture2D(tNormal, vUv - dy);

  float dL = nL.a * uFar, dR = nR.a * uFar, dU = nU.a * uFar, dD = nD.a * uFar;
  float lap = (abs(dL + dR - 2.0 * dc) + abs(dU + dD - 2.0 * dc)) / dc;
  float edgeD = smoothstep(0.03, 0.10, lap);

  vec3 cL = normalize(nL.rgb * 2.0 - 1.0);
  vec3 cR = normalize(nR.rgb * 2.0 - 1.0);
  vec3 cU = normalize(nU.rgb * 2.0 - 1.0);
  vec3 cD = normalize(nD.rgb * 2.0 - 1.0);
  float eN = max(max(1.0 - dot(cL, n0), 1.0 - dot(cR, n0)), max(1.0 - dot(cU, n0), 1.0 - dot(cD, n0)));
  float edgeN = smoothstep(0.16, 0.47, eN);

  // diagonal depth check catches thin geometry such as poles and wires
  float d1 = texture2D(tNormal, vUv + vec2(uNTexel.x, uNTexel.y)).a * uFar;
  float d2 = texture2D(tNormal, vUv + vec2(-uNTexel.x, uNTexel.y)).a * uFar;
  float d3 = texture2D(tNormal, vUv + vec2(uNTexel.x, -uNTexel.y)).a * uFar;
  float d4 = texture2D(tNormal, vUv + vec2(-uNTexel.x, -uNTexel.y)).a * uFar;
  float lapD = abs(4.0 * dc - (d1 + d2 + d3 + d4)) / dc;
  edgeD = max(edgeD, smoothstep(0.09, 0.26, lapD));

  float fade = 1.0 - smoothstep(uEdgeFade * 0.72, uEdgeFade, dc);
  float edge = max(edgeD, edgeN * 0.88);

  // warm bloom
  col += texture2D(tBloom, vUv).rgb * 0.26;

  // high-key filmic shoulder: lift the whole scene into airy pastel light
  col *= 1.15;
  col = 1.0 - exp(-col);
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, 1.4);
  // deep-teal shadows and cream-gold highlights, with neutral mid-tones
  vec3 cool = col * vec3(0.82, 1.035, 1.12) + vec3(0.0, 0.008, 0.02) * (1.0 - l);
  vec3 warm = col * vec3(1.105, 1.025, 0.86);
  float coolW = 1.0 - smoothstep(0.22, 0.58, l);
  float warmW = smoothstep(0.72, 0.98, l);
  col = mix(col, cool, coolW * 0.82);
  col = mix(col, warm, warmW * 0.8);
  // preserve a little more colour in the dark ink zones
  col = mix(vec3(l), col, 1.03);

  // fine dark-teal ink outline
  vec3 ink = vec3(0.035, 0.105, 0.13);
  col = mix(col, ink, clamp(edge * fade * uInk, 0.0, 0.86));

  // gentle vignette, kept far from the bright center
  vec2 q = vUv - 0.5;
  col *= 1.0 - 0.085 * dot(q, q);

  gl_FragColor = vec4(lin2srgb(clamp(col, 0.0, 1.0)), 1.0);
}`;

const BLOOM_H = `
precision highp float;
uniform sampler2D tColor;
uniform vec2 uTexel;
varying vec2 vUv;
vec3 bright(vec2 uv){
  vec3 c = texture2D(tColor, uv).rgb;
  float l = max(max(c.r, c.g), c.b);
  return c * smoothstep(0.82, 1.22, l);
}
void main(){
  vec3 sum = vec3(0.0); float wsum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float w = exp(-float(i * i) * 0.13);
    sum += bright(vUv + vec2(float(i) * uTexel.x * 1.7, 0.0)) * w;
    wsum += w;
  }
  gl_FragColor = vec4(sum / wsum, 1.0);
}`;
const BLOOM_V = `
precision highp float;
uniform sampler2D tInput;
uniform vec2 uTexel;
varying vec2 vUv;
void main(){
  vec3 sum = vec3(0.0); float wsum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float w = exp(-float(i * i) * 0.13);
    sum += texture2D(tInput, vUv + vec2(0.0, float(i) * uTexel.y * 1.7)).rgb * w;
    wsum += w;
  }
  gl_FragColor = vec4(sum / wsum, 1.0);
}`;

export class Pipeline {
  constructor(renderer, scene, camera, { width = 2, height = 2 } = {}) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.w = width; this.h = height;
    this._bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this._v1 = new THREE.Vector3(); this._v2 = new THREE.Vector3(); this._v3 = new THREE.Vector3();
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02);
    // Three clips on the positive side of the clip plane, so reflect the sign for
    // our "discard below the mirror" convention (verified against r160).
    this.clipFlip = true;
    this._shadowPrimed = 0;
    this.hdr = !!(renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
    this.hdrType = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.samplesMax = renderer.capabilities.maxSamples || 0;

    this.normalMat = new THREE.ShaderMaterial({
      vertexShader: NORMAL_VERT, fragmentShader: NORMAL_FRAG,
      uniforms: { uFar: { value: 160 } }, side: THREE.FrontSide,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    });
    this.fsScene = new THREE.Scene();
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.compositeMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: COMPOSITE_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: null }, tNormal: { value: null }, tBloom: { value: null },
        uTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
        uNTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
        uFar: { value: 160 }, uEdgeFade: { value: 100 }, uInk: { value: 0.86 },
      },
    });
    const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compositeMat);
    fsQuad.frustumCulled = false; this.fsScene.add(fsQuad);

    this.bloomMatH = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: BLOOM_H, depthTest: false, depthWrite: false, uniforms: { tColor: { value: null }, uTexel: { value: new THREE.Vector2(1 / 4, 1 / 4) } } });
    this.bloomMatV = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: BLOOM_V, depthTest: false, depthWrite: false, uniforms: { tInput: { value: null }, uTexel: { value: new THREE.Vector2(1 / 4, 1 / 4) } } });
    this.bloomQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bloomMatH);
    this.bloomQuad.frustumCulled = false;
    this.bloomScene = new THREE.Scene(); this.bloomScene.add(this.bloomQuad);

    this.waterRT = this._makeRT(1024, 576, { samples: 0 });
    this.puddleRT = this._makeRT(512, 288, { samples: 0 });
    this.waterCam = new THREE.PerspectiveCamera(); this.puddleCam = new THREE.PerspectiveCamera();

    this.setSize(width, height);
  }

  _makeRT(w, h, { samples = 0, type = THREE.UnsignedByteType } = {}) {
    return new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w)), Math.max(2, Math.floor(h)), {
      type, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      depthBuffer: true, stencilBuffer: false, samples,
    });
  }

  setSize(width, height) {
    width = Math.max(2, Math.floor(width)); height = Math.max(2, Math.floor(height));
    this.w = width; this.h = height;
    if (!this.colorRT) {
      const samples = width >= 2400 ? Math.min(2, this.samplesMax) : Math.min(4, this.samplesMax);
      this.colorRT = this._makeRT(width, height, { samples, type: this.hdrType });
    } else {
      this.colorRT.dispose();
      const samples = width >= 2400 ? Math.min(2, this.samplesMax) : Math.min(4, this.samplesMax);
      this.colorRT = this._makeRT(width, height, { samples, type: this.hdrType });
    }
    if (this.normalRT) this.normalRT.dispose();
    const nScale = width >= 2300 ? 0.5 : 1.0;
    this.nScale = nScale;
    const nw = Math.max(2, Math.floor(width * nScale)), nh = Math.max(2, Math.floor(height * nScale));
    this.normalRT = this._makeRT(nw, nh, { samples: 0, type: this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
    this.compositeMat.uniforms.uTexel.value.set(1 / width, 1 / height);
    this.compositeMat.uniforms.uNTexel.value.set(1 / nw, 1 / nh);
    this.compositeMat.uniforms.uFar.value = this.camera.far;
    this.compositeMat.uniforms.uEdgeFade.value = 100;

    if (this.bloomRT) { this.bloomRT.dispose(); this.bloomTmp.dispose(); }
    const bw = Math.max(2, Math.floor(width / 4)), bh = Math.max(2, Math.floor(height / 4));
    this.bloomRT = this._makeRT(bw, bh, { samples: 0, type: this.hdrType });
    this.bloomTmp = this._makeRT(bw, bh, { samples: 0, type: this.hdrType });
    this.bloomMatH.uniforms.uTexel.value.set(1 / bw, 1 / bh);
    this.bloomMatV.uniforms.uTexel.value.set(1 / bw, 1 / bh);

    if (this.waterRT) this.waterRT.dispose();
    const rw = Math.min(1400, Math.max(640, Math.floor(width * 0.58)));
    const rh = Math.max(360, Math.min(1024, Math.floor(rw * height / width)));
    this.waterRT = this._makeRT(rw, rh, { samples: 0 });
    if (this.puddleRT) this.puddleRT.dispose();
    const pw = Math.min(760, Math.max(320, Math.floor(width * 0.38)));
    const ph = Math.max(180, Math.min(640, Math.floor(pw * height / width)));
    this.puddleRT = this._makeRT(pw, ph, { samples: 0 });
  }

  _virtualCam(vcam, cam, h) {
    cam.updateMatrixWorld();
    const pos = this._v1.setFromMatrixPosition(cam.matrixWorld);
    const fwd = this._v2.set(0, 0, -1).transformDirection(cam.matrixWorld);
    const up = this._v3.set(0, 1, 0).transformDirection(cam.matrixWorld);
    const mp = new THREE.Vector3(pos.x, 2 * h - pos.y, pos.z);
    const mf = new THREE.Vector3(fwd.x, -fwd.y, fwd.z);
    const mu = new THREE.Vector3(up.x, -up.y, up.z);
    vcam.position.copy(mp); vcam.up.copy(mu);
    vcam.lookAt(mp.x + mf.x, mp.y + mf.y, mp.z + mf.z);
    vcam.fov = cam.fov; vcam.aspect = cam.aspect; vcam.near = cam.near; vcam.far = cam.far;
    vcam.updateProjectionMatrix(); vcam.updateMatrixWorld(true);
    vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
  }

  _renderReflection(rt, vcam, h, matUniform, clearColor) {
    const r = this.renderer;
    this._virtualCam(vcam, this.camera, h);
    matUniform.value.copy(this._bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    const oldMask = vcam.layers.mask;
    vcam.layers.set(0);
    const oldTarget = r.getRenderTarget();
    const oldClip = r.clippingPlanes;
    const oldAutoClear = r.autoClear;
    const oldClear = r.getClearAlpha();
    const oldColor = r.getClearColor(new THREE.Color());
    this.clipPlane.constant = this.clipFlip ? (h - 0.016) : (-h + 0.016);
    r.clippingPlanes = [this.clipPlane];
    r.setRenderTarget(rt);
    r.setClearColor(clearColor, 1);
    r.autoClear = true;
    r.clear(true, true, true);
    r.autoClear = false;
    r.render(this.scene, vcam);
    r.autoClear = oldAutoClear;
    r.clippingPlanes = oldClip;
    r.setRenderTarget(oldTarget);
    r.setClearColor(oldColor, oldClear);
    vcam.layers.mask = oldMask;
  }

  render() {
    const r = this.renderer, scene = this.scene, camera = this.camera;
    camera.updateMatrixWorld();

    // Static shadow map: render it during the first two frames (textures warm-up),
    // then reuse it.  Moving boats/flags barely change the sun shadows and this
    // removes one full scene render from every tour frame.
    if (r.shadowMap.enabled && this._shadowPrimed < 2) { r.shadowMap.needsUpdate = true; this._shadowPrimed++; }

    // 1) planar reflections
    const skyClear = new THREE.Color(0.70, 0.86, 0.84);
    this._renderReflection(this.waterRT, this.waterCam, 0.0, REFL.waterMatrix, skyClear);
    REFL.waterTex.value = this.waterRT.texture;
    // second reflection pass for puddles: shadows already updated; keep the same map
    this._renderReflection(this.puddleRT, this.puddleCam, 1.405, REFL.puddleMatrix, skyClear);
    REFL.puddleTex.value = this.puddleRT.texture;

    // 2) main HDR cel-color pass
    const oldTarget = r.getRenderTarget();
    r.setRenderTarget(this.colorRT);
    r.setClearColor(new THREE.Color(0.72, 0.88, 0.88), 1);
    r.autoClear = true;
    r.clear(true, true, true);
    camera.layers.enableAll();
    r.render(scene, camera);

    // 3) normal + linear depth pass (opaque main-layer geometry only)
    r.setRenderTarget(this.normalRT);
    r.setClearColor(0.5, 0.5, 1.0, 1.0);
    r.autoClear = true;
    r.clear(true, true, true);
    const oldOverride = scene.overrideMaterial;
    scene.overrideMaterial = this.normalMat;
    camera.layers.set(0);
    r.render(scene, camera);
    scene.overrideMaterial = oldOverride;
    camera.layers.enableAll();

    // 4) bright-pass bloom: horizontal + vertical
    this.bloomMatH.uniforms.tColor.value = this.colorRT.texture;
    this.bloomQuad.material = this.bloomMatH;
    r.setRenderTarget(this.bloomTmp);
    r.clear(true, true, true);
    r.render(this.bloomScene, this.fsCam);
    this.bloomMatV.uniforms.tInput.value = this.bloomTmp.texture;
    this.bloomQuad.material = this.bloomMatV;
    r.setRenderTarget(this.bloomRT);
    r.clear(true, true, true);
    r.render(this.bloomScene, this.fsCam);

    // 5) composite: ink outlines, pastel grade, bloom, sRGB
    this.compositeMat.uniforms.tColor.value = this.colorRT.texture;
    this.compositeMat.uniforms.tNormal.value = this.normalRT.texture;
    this.compositeMat.uniforms.tBloom.value = this.bloomRT.texture;
    this.compositeMat.uniforms.uFar.value = camera.far;
    r.setRenderTarget(null);
    r.setClearColor(0xdff3f2, 1);
    r.clear(true, true, true);
    r.render(this.fsScene, this.fsCam);
    r.setRenderTarget(oldTarget);
    r.autoClear = true;
  }
}
