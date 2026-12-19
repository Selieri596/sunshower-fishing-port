// Render pipeline: planar reflection passes + main toon pass + normal/depth pass
// + outline & grading composite pass.
import * as THREE from 'three';

export const REFL = {
  waterTex: { value: null },
  waterMatrix: { value: new THREE.Matrix4() },
  puddleTex: { value: null },
  puddleMatrix: { value: new THREE.Matrix4() },
};

const NORMAL_VERT = /* glsl */`
varying vec3 vN;
varying float vDepth;
void main() {
  vec4 mv;
  mat4 m = modelViewMatrix;
  #ifdef USE_INSTANCING
    m = m * instanceMatrix;
  #endif
  mv = m * vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_INSTANCING
    n = mat3(instanceMatrix) * n;
  #endif
  n = normalMatrix * n;
  vN = normalize(n);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const NORMAL_FRAG = /* glsl */`
varying vec3 vN;
varying float vDepth;
uniform float uFar;
void main() {
  vec3 n = normalize(vN);
  gl_FragColor = vec4(n * 0.5 + 0.5, clamp(vDepth / uFar, 0.0, 1.0));
}`;

const FS_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const COMPOSITE_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tColor;
uniform sampler2D tNormal;
uniform sampler2D tBloom;
uniform vec2 uTexel;
uniform vec2 uNTexel;
uniform float uFar;
uniform float uEdgeFade;
varying vec2 vUv;

vec3 lin2srgb(vec3 c) {
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}

void main() {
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

  // depth laplacian (ignores planar slopes)
  float dL = nL.a * uFar, dR = nR.a * uFar, dU = nU.a * uFar, dD = nD.a * uFar;
  float lap = (abs(dL + dR - 2.0 * dc) + abs(dU + dD - 2.0 * dc)) / dc;
  float edgeD = smoothstep(0.035, 0.11, lap);

  // normal discontinuities
  vec3 cL = normalize(nL.rgb * 2.0 - 1.0);
  vec3 cR = normalize(nR.rgb * 2.0 - 1.0);
  vec3 cU = normalize(nU.rgb * 2.0 - 1.0);
  vec3 cD = normalize(nD.rgb * 2.0 - 1.0);
  float eN = max(max(1.0 - dot(cL, n0), 1.0 - dot(cR, n0)), max(1.0 - dot(cU, n0), 1.0 - dot(cD, n0)));
  float edgeN = smoothstep(0.18, 0.52, eN);

  // diagonal depth check for thin features
  float d1 = texture2D(tNormal, vUv + vec2(uNTexel.x, uNTexel.y)).a * uFar;
  float d2 = texture2D(tNormal, vUv + vec2(-uNTexel.x, uNTexel.y)).a * uFar;
  float d3 = texture2D(tNormal, vUv + vec2(uNTexel.x, -uNTexel.y)).a * uFar;
  float d4 = texture2D(tNormal, vUv + vec2(-uNTexel.x, -uNTexel.y)).a * uFar;
  float lapD = (4.0 * dc - (d1 + d2 + d3 + d4)) / dc;
  edgeD = max(edgeD, smoothstep(0.10, 0.30, abs(lapD)));

  float edge = max(edgeD, edgeN * 0.9);
  float fade = (1.0 - smoothstep(uEdgeFade * 0.62, uEdgeFade, dc));

  // bloom glow
  col += texture2D(tBloom, vUv).rgb * 0.42;
  // ---- high-key grade ----
  col *= 1.26;
  col = 1.0 - exp(-col);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, 1.22);
  // cool shadows / warm highlights
  vec3 cool = col * vec3(0.88, 1.01, 1.05) + vec3(0.0, 0.014, 0.022) * (1.0 - l);
  vec3 warm = col * vec3(1.07, 1.0, 0.88);
  col = mix(cool, warm, smoothstep(0.32, 0.85, l));

  // ink outline
  vec3 ink = vec3(0.018, 0.048, 0.062);
  float inkAmt = edge * fade * 0.82;
  col = mix(col, ink, inkAmt);

  // subtle vignette
  vec2 q = vUv - 0.5;
  col *= 1.0 - 0.16 * dot(q, q);

  gl_FragColor = vec4(lin2srgb(clamp(col, 0.0, 1.0)), 1.0);
}`;


const BLOOM_H_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tColor;
uniform vec2 uTexel;
varying vec2 vUv;
vec3 bright(vec2 uv) {
  vec3 c = texture2D(tColor, uv).rgb;
  float l = max(max(c.r, c.g), c.b);
  return c * smoothstep(0.72, 1.08, l);
}
void main() {
  vec3 sum = vec3(0.0); float wsum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float w = exp(-float(i * i) * 0.13);
    sum += bright(vUv + vec2(float(i) * uTexel.x * 1.6, 0.0)) * w;
    wsum += w;
  }
  gl_FragColor = vec4(sum / wsum, 1.0);
}`;
const BLOOM_V_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tInput;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec3 sum = vec3(0.0); float wsum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float w = exp(-float(i * i) * 0.13);
    sum += texture2D(tInput, vUv + vec2(0.0, float(i) * uTexel.y * 1.6)).rgb * w;
    wsum += w;
  }
  gl_FragColor = vec4(sum / wsum, 1.0);
}`;

export class Pipeline {
  constructor(renderer, scene, camera, { width, height }) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.w = width; this.h = height;

    const gl = renderer.getContext();
    const halfOK = !!(renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
    this.hdrType = halfOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.samples = Math.min(4, renderer.capabilities.maxSamples || 0);

    this.colorRT = this._makeRT(width, height, { samples: this.samples, type: this.hdrType });
    const nScale = width >= 2200 ? 0.5 : 1;
    this.normalScale = nScale;
    this.normalRT = this._makeRT(Math.max(1, Math.floor(width * nScale)), Math.max(1, Math.floor(height * nScale)), { samples: 0, type: halfOK ? THREE.HalfFloatType : THREE.UnsignedByteType });

    this.normalMat = new THREE.ShaderMaterial({
      vertexShader: NORMAL_VERT, fragmentShader: NORMAL_FRAG,
      uniforms: { uFar: { value: 130 } },
      side: THREE.FrontSide,
    });

    this.fsScene = new THREE.Scene();
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.compositeMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: COMPOSITE_FRAG,
      depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: null }, tNormal: { value: null },
        uTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
        uNTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
        uFar: { value: 130 }, uEdgeFade: { value: 100 },
        tBloom: { value: null },
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compositeMat);
    quad.frustumCulled = false;
    this.fsScene.add(quad);

    // bloom targets (quarter resolution)
    const bw = Math.max(2, Math.floor(width / 4)), bh = Math.max(2, Math.floor(height / 4));
    this.bloomRT = this._makeRT(bw, bh, { samples: 0, type: this.hdrType });
    this.bloomTmp = this._makeRT(bw, bh, { samples: 0, type: this.hdrType });
    this.bloomMatH = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: BLOOM_H_FRAG, depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: null }, uTexel: { value: new THREE.Vector2(1 / bw, 1 / bh) } },
    });
    this.bloomMatV = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: BLOOM_V_FRAG, depthTest: false, depthWrite: false,
      uniforms: { tInput: { value: null }, uTexel: { value: new THREE.Vector2(1 / bw, 1 / bh) } },
    });
    this.bloomQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bloomMatH);
    this.bloomQuad.frustumCulled = false;
    this.bloomScene = new THREE.Scene();
    this.bloomScene.add(this.bloomQuad);

    // reflection targets
    this.waterRT = this._makeRT(1024, 576, { samples: 0, type: THREE.UnsignedByteType });
    this.puddleRT = this._makeRT(512, 288, { samples: 0, type: THREE.UnsignedByteType });
    this.waterCam = new THREE.PerspectiveCamera();
    this.puddleCam = new THREE.PerspectiveCamera();
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this._v1 = new THREE.Vector3(); this._v2 = new THREE.Vector3(); this._v3 = new THREE.Vector3();
  }

  _makeRT(w, h, { samples = 0, type = THREE.UnsignedByteType } = {}) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      type, format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      depthBuffer: true, stencilBuffer: false, samples,
    });
    return rt;
  }

  setSize(width, height) {
    this.w = width; this.h = height;
    this.colorRT.dispose();
    this.normalRT.dispose();
    const samples = width >= 2200 ? Math.min(2, this.samples) : this.samples;
    const nScale = width >= 2200 ? 0.5 : 1;
    this.normalScale = nScale;
    this.colorRT = this._makeRT(width, height, { samples, type: this.hdrType });
    this.normalRT = this._makeRT(Math.max(1, Math.floor(width * nScale)), Math.max(1, Math.floor(height * nScale)), { samples: 0, type: this.hdrType });
    this.compositeMat.uniforms.uTexel.value.set(1 / width, 1 / height);
    this.compositeMat.uniforms.uNTexel.value.set(1 / Math.max(1, Math.floor(width * nScale)), 1 / Math.max(1, Math.floor(height * nScale)));
    const rw = Math.min(1280, Math.max(512, Math.floor(width * 0.6)));
    const rh = Math.max(288, Math.floor(rw * height / width));
    this.waterRT.dispose();
    this.waterRT = this._makeRT(rw, rh, { samples: 0 });
    const bw2 = Math.max(2, Math.floor(width / 4)), bh2 = Math.max(2, Math.floor(height / 4));
    this.bloomRT.dispose(); this.bloomTmp.dispose();
    this.bloomRT = this._makeRT(bw2, bh2, { samples: 0, type: this.hdrType });
    this.bloomTmp = this._makeRT(bw2, bh2, { samples: 0, type: this.hdrType });
    this.bloomMatH.uniforms.uTexel.value.set(1 / bw2, 1 / bh2);
    this.bloomMatV.uniforms.uTexel.value.set(1 / bw2, 1 / bh2);
    const pw = Math.min(640, Math.max(256, Math.floor(width * 0.35)));
    this.puddleRT.dispose();
    this.puddleRT = this._makeRT(pw, Math.max(144, Math.floor(pw * height / width)), { samples: 0 });
  }

  _updateVirtualCam(vcam, cam, h) {
    cam.updateMatrixWorld();
    const pos = this._v1.setFromMatrixPosition(cam.matrixWorld);
    const fwd = this._v2.set(0, 0, -1).transformDirection(cam.matrixWorld);
    const up = this._v3.set(0, 1, 0).transformDirection(cam.matrixWorld);
    const mp = new THREE.Vector3(pos.x, 2 * h - pos.y, pos.z);
    const mf = new THREE.Vector3(fwd.x, -fwd.y, fwd.z);
    const mu = new THREE.Vector3(up.x, -up.y, up.z);
    vcam.position.copy(mp);
    vcam.up.copy(mu);
    vcam.lookAt(mp.x + mf.x, mp.y + mf.y, mp.z + mf.z);
    vcam.fov = cam.fov; vcam.aspect = cam.aspect; vcam.near = cam.near; vcam.far = cam.far;
    vcam.updateProjectionMatrix();
    vcam.updateMatrixWorld(true);
    vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
  }

  _renderReflection(rt, vcam, h, texUniform, matUniform, clearColor) {
    const r = this.renderer;
    this._updateVirtualCam(vcam, this.camera, h);
    matUniform.value.copy(this._bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    texUniform.value = rt.texture;

    const oldLayers = vcam.layers.mask;
    vcam.layers.set(0);
    const oldTarget = r.getRenderTarget();
    const oldClip = r.clippingPlanes;
    const oldAutoClear = r.autoClear;
    const oldClearAlpha = r.getClearAlpha();
    const oldXr = r.xr.enabled;
    // clip everything below the mirror plane so submerged geometry never leaks into reflections
    this.clipPlane.constant = -h + 0.015;
    r.clippingPlanes = [this.clipPlane];
    r.setRenderTarget(rt);
    r.setClearColor(clearColor, 1);
    r.clear(true, true, true);
    r.autoClear = false;
    r.render(this.scene, vcam);
    r.autoClear = oldAutoClear;
    r.clippingPlanes = oldClip;
    r.setRenderTarget(oldTarget);
    vcam.layers.mask = oldLayers;
  }

  render() {
    const r = this.renderer;
    const camera = this.camera;
    const scene = this.scene;

    // 1) planar reflections (before main pass, which also renders shadow map)
    const skyClear = new THREE.Color(0.84, 0.94, 0.95); // linear-ish sky tone
    this._renderReflection(this.waterRT, this.waterCam, 0.0, REFL.waterTex, REFL.waterMatrix, skyClear);
    this._renderReflection(this.puddleRT, this.puddleCam, 1.405, REFL.puddleTex, REFL.puddleMatrix, skyClear);

    // 2) main color pass (render the shadow map once per frame here)
    if (r.shadowMap.enabled) r.shadowMap.needsUpdate = true;
    r.setRenderTarget(this.colorRT);
    r.setClearColor(new THREE.Color(0xcfeef3), 1);
    r.clear(true, true, true);
    r.autoClear = false;
    camera.layers.enableAll();
    r.render(scene, camera);
    r.autoClear = true;

    // 3) normal + linear depth pass (opaque layer 0 only)
    r.setRenderTarget(this.normalRT);
    r.setClearColor(new THREE.Color(0.5, 0.5, 1.0), 1.0);
    r.clear(true, true, true);
    const ov = scene.overrideMaterial;
    scene.overrideMaterial = this.normalMat;
    camera.layers.set(0);
    this.normalMat.uniforms.uFar.value = camera.far;
    r.render(scene, camera);
    scene.overrideMaterial = ov;
    camera.layers.enableAll();

    // 3.5) bloom: bright-pass blur H then V
    this.bloomMatH.uniforms.tColor.value = this.colorRT.texture;
    this.bloomQuad.material = this.bloomMatH;
    r.setRenderTarget(this.bloomTmp);
    r.render(this.bloomScene, this.fsCam);
    this.bloomMatV.uniforms.tInput.value = this.bloomTmp.texture;
    this.bloomQuad.material = this.bloomMatV;
    r.setRenderTarget(this.bloomRT);
    r.render(this.bloomScene, this.fsCam);

    // 4) composite to canvas
    this.compositeMat.uniforms.tBloom.value = this.bloomRT.texture;
    this.compositeMat.uniforms.tColor.value = this.colorRT.texture;
    this.compositeMat.uniforms.tNormal.value = this.normalRT.texture;
    this.compositeMat.uniforms.uFar.value = camera.far;
    r.setRenderTarget(null);
    r.render(this.fsScene, this.fsCam);
  }
}
