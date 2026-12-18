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
let W = 1, H = 1;
const pipeline = new Pipeline(renderer, scene, camera, { width: 2, height: 2 });
function resize() {
  W = container.clientWidth || window.innerWidth || 1600;
  H = container.clientHeight || window.innerHeight || 900;
  const dpr = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(W, H, 1));
  renderer.setPixelRatio(dpr);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
  pipeline.setSize(Math.max(2, sz.x), Math.max(2, sz.y));
}
window.addEventListener('resize', resize);
resize();

// ------------------------------------------------------------------ simulation & interactive loop
const sim = new Sim(ctx);
let simTime = 0;
let paused = false;
let lastNow = performance.now();
let exporting = false;

// first, synchronous frame so the page is complete immediately
sim.update(0, camera);
pipeline.render();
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
    sim.reset();
    simTime = 0;
    resize();
    applyTourCamera(0, camera);
    sim.update(0, camera);
    pipeline.render();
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
    pipeline.render();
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
      pipeline.render();
      savedState = null;
    }
    lastNow = performance.now();
    window.__ready = true;
  },
};
requestAnimationFrame(tick);

// ------------------------------------------------------------------ small debug surface (no visible UI)
window.__debug = {
  ctx, sim, pipeline, camera, controls, renderer, scene, canvas: renderer.domElement,
  setTime(t) { simTime = t; paused = true; sim.update(t, camera); pipeline.render(); },
  resume() { paused = false; },
  renderAt(t) { simTime = t; paused = true; sim.update(t, camera); pipeline.render(); },
  setView(pos, target, fov = 35) {
    camera.position.set(...pos); controls.target.set(...target);
    camera.fov = fov; camera.updateProjectionMatrix(); controls.update();
    camera.updateMatrixWorld(true); sim.update(simTime, camera); pipeline.render();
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
    };
  },
};
