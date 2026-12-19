// Entry point: renderer, lights, world assembly, simulation, orbit controls and
// the deterministic window.videoExport interface.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/examples/jsm/controls/OrbitControls.js';
import { clamp, U, canvasTex, LAYER } from './core.js';
import { LAYOUT, SUN_DIR } from './layout.js';
import { Pipeline } from './pipeline.js';
import {
  buildBaseAndQuay, buildStairsAndSlipway, buildBreakwaterAndLighthouse, buildSeabed,
} from './world.js';
import { buildHill } from './hill.js';
import { buildWarehouse, buildWaitingRoom } from './buildings.js';
import {
  buildBollards, buildLamps, buildCrates, buildDryingRack, buildWindsock, buildWinchAndDerrick,
  buildWallProps, buildSignboard, buildVending, buildCasesAndUmbrella, umbrellaDripPoints,
  buildSkiff, buildDockMarkings,
} from './props.js';
import { buildBoats } from './boats.js';
import { buildLife, buildDrips } from './life.js';
import { buildSky, buildWater } from './water.js';
import { Sim } from './sim.js';
import { mergeStaticOpaque } from './optimize.js';
import { TOUR_DURATION, TOUR_SHOTS, applyTourCamera, tourShotIndex } from './tour.js';

// ------------------------------------------------------------------ renderer, camera, controls
const container = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.style.display = 'block';
renderer.domElement.style.width = '100%';
renderer.domElement.style.height = '100%';
renderer.domElement.style.outline = 'none';
renderer.domElement.style.touchAction = 'none';
renderer.domElement.setAttribute('aria-label', '太阳雨中的小渔港堤岸 · 可拖拽旋转的三维场景');
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdcf3f1);
scene.fog = new THREE.Fog(new THREE.Color(0xc9ebe8), 44, 130);

const camera = new THREE.PerspectiveCamera(36, 1, 0.15, 170);
const DEFAULT_POS = new THREE.Vector3(22.0, 12.8, 18.0);
const DEFAULT_TARGET = new THREE.Vector3(-0.3, 0.9, -0.4);
camera.position.copy(DEFAULT_POS);
camera.lookAt(DEFAULT_TARGET);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.85;
controls.panSpeed = 0.72;
controls.minDistance = 0.8;
controls.maxDistance = 85;
controls.minPolarAngle = 0.08;
controls.maxPolarAngle = 2.12;
controls.screenSpacePanning = true;
controls.update();

// ------------------------------------------------------------------ lighting
const SUN = new THREE.Vector3(...SUN_DIR).normalize();
const hemi = new THREE.HemisphereLight(new THREE.Color(0xd9f4f6), new THREE.Color(0x8eb6b7), 1.06);
scene.add(hemi);
const ambient = new THREE.AmbientLight(new THREE.Color(0xa9d8de), 0.34);
scene.add(ambient);
const sun = new THREE.DirectionalLight(new THREE.Color(0xfff1d2), 2.95);
sun.position.copy(SUN).multiplyScalar(52);
sun.target.position.set(-0.5, 0.8, -0.6);
scene.add(sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -21; sun.shadow.camera.right = 21;
sun.shadow.camera.top = 21; sun.shadow.camera.bottom = -21;
sun.shadow.camera.near = 8; sun.shadow.camera.far = 112;
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.028;
sun.shadow.radius = 2.2;
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
const fill = new THREE.DirectionalLight(new THREE.Color(0xc4e9ee), 0.25);
fill.position.set(-20, 13, -16);
scene.add(fill);

// ------------------------------------------------------------------ build the whole diorama
const ctx = {
  updaters: [], extraUpdaters: [], resetFns: [], shaftMats: [], causticMats: [], foamSprites: [],
  lights: { sun, ambient, hemi, fill },
};
buildBaseAndQuay(scene, ctx);
buildStairsAndSlipway(scene, ctx);
buildBreakwaterAndLighthouse(scene, ctx);
buildHill(scene, ctx);
buildSeabed(scene, ctx);
buildWarehouse(scene, ctx);
buildWaitingRoom(scene, ctx);
buildBollards(scene, ctx);
buildLamps(scene, ctx);
buildCrates(scene, ctx);
buildDryingRack(scene, ctx);
buildWindsock(scene, ctx);
buildWinchAndDerrick(scene, ctx);
buildWallProps(scene, ctx);
buildSignboard(scene, ctx);
buildVending(scene, ctx);
buildCasesAndUmbrella(scene, ctx);
buildSkiff(scene, ctx);
buildDockMarkings(scene, ctx);
buildBoats(scene, ctx);
buildLife(scene, ctx);
buildSky(scene, ctx);
buildWater(scene, ctx);
ctx.umbrellaPoints = umbrellaDripPoints(ctx);
buildDrips(scene, ctx);

// Tiny meshes stay in the main colour pass only: skipping them in the two mirror
// passes and the ink normal pass cuts thousands of draw calls without changing
// how the scene reads.  Their transforms still animate normally as children.
{
  scene.updateMatrixWorld(true);
  const ws = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.layers.mask !== 1) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const bs = o.geometry.boundingSphere;
    if (!bs || !isFinite(bs.radius)) return;
    o.getWorldScale(ws);
    if (bs.radius * Math.max(ws.x, ws.y, ws.z) < 0.165) o.layers.set(LAYER.TINY);
  });
}

// ------------------------------------------------------------------ size & pipeline
const sim = new Sim(ctx);
// Bake static opaque geometry into a handful of material batches.  This is the
// single biggest CPU win on wide displays: it cuts thousands of draw calls in
// the main colour pass and in both mirror passes, without touching the look.
ctx.mergeStats = mergeStaticOpaque(scene, ctx, sim, camera);

let W = 1, H = 1, OUT_W = 2, OUT_H = 2;
const pipeline = new Pipeline(renderer, scene, camera, { width: 2, height: 2 });
let exporting = false;

// ------------------------------------------------------------------ adaptive quality
// A small closed-loop controller: keep the frame time in a comfortable band
// (roughly 40-50 fps) by adjusting the internal render scale, the reflection
// resolution and how often the two mirror passes are refreshed.  Ink outlines
// stay at up to 2560 px wide, so lines remain crisp even when the colour pass
// renders internally smaller.  There is no user-facing switch; the first frame
// starts from a conservative 1600-px-wide internal budget and the loop probes
// upward only while there is real frame-time headroom.
const ADAPT = {
  targetMs: 26.3,   // 38 fps midpoint of the comfortable band
  downMs: 33.5,     // slower than ~30 fps -> reduce quality
  upMs: 20.0,       // faster than 50 fps -> only then try raising quality
  normal: { water: 1, puddle: 2 },
  medium: { water: 1, puddle: 3 },
  low: { water: 2, puddle: 3 },
};

const adaptive = {
  mode: 'interactive',
  outW: 2, outH: 2,
  minScale: 0.5, startScale: 0.625, exportScale: 0.625, scale: 0.625,
  cadenceMode: 'normal',
  ema: ADAPT.targetMs, warmup: 12, last: 0, stableSince: 0, lastAdjust: -1e9,
  probePending: false, probePrev: 0, probeFrames: 0, probeFailUntil: 0,

  quality() {
    const s = this.mode === 'export' ? this.exportScale : this.scale;
    const detail = Math.max(0, Math.min(1, (s - this.minScale) / Math.max(0.001, 1 - this.minScale)));
    return { scale: s, detail };
  },

  apply(force = false) {
    const q = this.quality();
    const changed = pipeline.setSize(this.outW, this.outH, q);
    pipeline.cadence = this.mode === 'export' ? { water: 1, puddle: 1 } : ADAPT[this.cadenceMode];
    return changed;
  },

  setCadence(name) {
    if (this.cadenceMode === name) return;
    this.cadenceMode = name;
    if (this.mode !== 'export') pipeline.cadence = ADAPT[name];
  },

  onResize(outW, outH) {
    this.outW = outW; this.outH = outH;
    const maxDim = Math.max(outW, outH);
    this.minScale = Math.min(0.55, Math.max(0.34, 1024 / maxDim));
    this.startScale = Math.min(1, Math.max(this.minScale, 1920 / maxDim));
    this.exportScale = Math.min(1, Math.max(this.minScale, 1600 / maxDim));
    this.scale = this.mode === 'export' ? this.exportScale : this.startScale;
    this.cadenceMode = 'normal';
    this.ema = ADAPT.targetMs; this.warmup = 12; this.last = 0;
    this.stableSince = 0; this.lastAdjust = -1e9;
    this.probePending = false; this.probeFailUntil = 0; this.probeFrames = 0;
    this.apply(true);
  },

  enterExport() {
    this.mode = 'export';
    this.probePending = false;
    this.apply(true);
  },

  enterInteractive() {
    this.mode = 'interactive';
    this.scale = this.startScale;
    this.cadenceMode = 'normal';
    this.ema = ADAPT.targetMs; this.warmup = 12; this.last = 0;
    this.stableSince = 0; this.lastAdjust = -1e9;
    this.probePending = false; this.probeFailUntil = 0; this.probeFrames = 0;
    this.apply(true);
  },

  // Called once per interactive rAF frame with the rAF timestamp.
  observe(now) {
    if (this.mode !== 'interactive') { this.last = now; return; }
    if (!this.last) { this.last = now; return; }
    if (this.warmup > 0) { this.warmup--; this.last = now; return; }
    const dt = now - this.last; this.last = now;
    if (dt <= 0.5 || dt > 250) return; // tab-switch / outlier
    this.ema = this.ema * 0.86 + dt * 0.14;
    const ema = this.ema;

    // A quality probe that caused a drop gets reverted, then we wait before
    // probing again (hysteresis prevents oscillation around a threshold).
    if (this.probePending) {
      this.probeFrames++;
      if (ema > ADAPT.downMs) {
        this.scale = this.probePrev;
        this.probePending = false;
        this.probeFailUntil = now + 9000;
        this.lastAdjust = now; this.warmup = 5; this.ema = ADAPT.targetMs;
        this.setCadence('normal');
        this.apply(true);
      } else if (this.probeFrames >= 6) {
        this.probePending = false;
        this.stableSince = now; this.lastAdjust = now;
      }
      return;
    }

    if (ema > ADAPT.downMs) {
      this.stableSince = 0;
      if (now - this.lastAdjust < 300) return;
      const factor = Math.min(0.93, Math.max(0.75, Math.sqrt(ADAPT.targetMs / ema)));
      const next = Math.max(this.minScale, this.scale * factor);
      const atFloor = next <= this.minScale + 0.004;
      // Under heavier load, refresh the mirror passes less often as well.
      this.setCadence(atFloor || ema > 42 ? 'low' : 'medium');
      if (next < this.scale - 0.004) {
        this.scale = next;
        this.lastAdjust = now; this.warmup = 5; this.ema = ADAPT.targetMs;
        this.apply(true);
      } else {
        this.scale = this.minScale;
        this.apply(false);
      }
    } else if (ema < ADAPT.upMs && now > this.probeFailUntil) {
      if (this.cadenceMode !== 'normal') {
        // Restore the richer reflection cadence before asking for more pixels.
        this.setCadence('normal');
        this.stableSince = now;
        return;
      }
      if (!this.stableSince) this.stableSince = now;
      if (now - this.stableSince > 1400 && now - this.lastAdjust > 600) {
        const prev = this.scale;
        const next = Math.min(1, Math.max(prev + 0.04, prev * 1.06));
        if (next > prev + 0.004) {
          this.probePrev = prev; this.scale = next;
          this.probePending = true; this.probeFrames = 0;
          this.lastAdjust = now; this.warmup = 5; this.ema = ADAPT.targetMs;
          this.apply(true);
        }
      }
    } else {
      this.stableSince = now;
    }
  },

  info() {
    return {
      mode: this.mode, scale: this.mode === 'export' ? this.exportScale : this.scale,
      minScale: this.minScale, startScale: this.startScale, emaMs: +this.ema.toFixed(1),
      fps: +(1000 / this.ema).toFixed(1), cadence: this.cadenceMode, probePending: this.probePending,
    };
  },
};

function resize() {
  W = container.clientWidth || window.innerWidth || 1600;
  H = container.clientHeight || window.innerHeight || 900;
  const dpr = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(W, H, 1));
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
  const nw = Math.max(2, Math.floor(sz.x)), nh = Math.max(2, Math.floor(sz.y));
  if (nw !== OUT_W || nh !== OUT_H) { OUT_W = nw; OUT_H = nh; adaptive.onResize(nw, nh); }
  else adaptive.apply(false);
}
window.addEventListener('resize', resize);
resize();

// ------------------------------------------------------------------ simulation & interactive loop
let simTime = 0;
let paused = false;
let lastNow = performance.now();

// first, synchronous frame so the page is complete immediately
sim.update(0, camera);
pipeline.render(true);
window.__ready = true;

function tick(now) {
  requestAnimationFrame(tick);
  if (exporting) { lastNow = now; return; }
  const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  if (!paused) simTime += dt;
  controls.update();
  camera.updateMatrixWorld();
  sim.update(simTime, camera);
  pipeline.render();
  adaptive.observe(now);
}

// ------------------------------------------------------------------ video export API
const exportState = { active: false, fps: 60, frames: 0 };
let savedState = null;

function waitFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

window.videoExport = {
  runs: ['tour'],
  async begin(runId, opts = {}) {
    if (runId !== 'tour') throw new Error('unknown run: ' + runId);
    const fps = Number(opts && opts.fps);
    const useFps = Number.isFinite(fps) && fps > 0 ? fps : 60;
    const frames = Math.max(1, Math.round(TOUR_DURATION * useFps));
    if (!exporting) {
      savedState = {
        pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov,
        target: controls.target.clone(), simTime, paused,
      };
    }
    exporting = true;
    exportState.active = true; exportState.fps = useFps; exportState.frames = frames;
    controls.enabled = false;
    adaptive.enterExport();
    sim.reset();
    simTime = 0;
    resize();
    applyTourCamera(0, camera);
    sim.update(0, camera);
    pipeline.render(true);
    await waitFrame();
    return { frames };
  },
  async frame(i) {
    if (!exporting || !exportState.active) throw new Error('videoExport.begin() must be called first');
    const idx = Number(i);
    if (!Number.isFinite(idx)) throw new Error('frame index must be a number');
    const t = clamp(idx, 0, exportState.frames) / exportState.fps;
    if (exportState.fps === 60 || exportState.fps === 3) { /* standard export rates */ }
    resize();
    applyTourCamera(t, camera);
    simTime = t;
    sim.update(t, camera);
    pipeline.render(true);
    await waitFrame();
    return { i: idx, t };
  },
  end() {
    exporting = false;
    exportState.active = false;
    controls.enabled = true;
    if (savedState) {
      camera.position.copy(savedState.pos);
      camera.quaternion.copy(savedState.quat);
      camera.fov = savedState.fov;
      camera.updateProjectionMatrix();
      controls.target.copy(savedState.target);
      simTime = savedState.simTime;
      paused = savedState.paused;
      controls.update();
      camera.updateMatrixWorld(true);
      sim.update(simTime, camera);
      adaptive.enterInteractive();
      resize();
      pipeline.render(true);
      savedState = null;
    }
    lastNow = performance.now();
    window.__ready = true;
  },
};
requestAnimationFrame(tick);

// ------------------------------------------------------------------ small debug surface (no visible UI)
window.__debug = {
  ctx, sim, pipeline, camera, controls, renderer, scene, canvas: renderer.domElement, adaptive,
  setTime(t) { simTime = t; paused = true; sim.update(t, camera); pipeline.render(true); },
  resume() { paused = false; },
  renderAt(t) { simTime = t; paused = true; sim.update(t, camera); pipeline.render(true); },
  setView(pos, target, fov = 35) {
    camera.position.set(...pos); controls.target.set(...target);
    camera.fov = fov; camera.updateProjectionMatrix(); controls.update();
    camera.updateMatrixWorld(true); sim.update(simTime, camera); pipeline.render(true);
  },
  exportState,
  tourShots: TOUR_SHOTS,
  tourShotIndex,
  info() {
    return {
      ready: window.__ready === true,
      width: W, height: H, pixelRatio: renderer.getPixelRatio(),
      drawSize: renderer.getDrawingBufferSize(new THREE.Vector2()).toArray(),
      calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      tourDuration: TOUR_DURATION,
      fps: exportState.fps, frames: exportState.frames,
      quality: { ...pipeline.qualityInfo(), ...adaptive.info() },
      merge: ctx.mergeStats ? { ...ctx.mergeStats } : null,
    };
  },
};
