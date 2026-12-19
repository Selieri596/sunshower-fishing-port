// Entry point: renderer, lights, world assembly, simulation, interactive controls and
// the window.videoExport API (run: 'tour').
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { U, SIM, clamp } from './core.js';
import { Pipeline, REFL } from './pipeline.js';
import {
  buildBaseAndQuay, buildStairsAndSlipway, buildBreakwaterAndLighthouse, buildHill, buildSeabed,
} from './world.js';
import { buildWarehouse, buildWaitingRoom } from './buildings.js';
import {
  buildBollards, buildLamps, buildCrates, buildDryingRack, buildWindsock, buildWinchAndDerrick,
  buildWallProps, buildSignboard, buildVending, buildCasesAndUmbrella, buildSkiff, buildDockMarkings, umbrellaDripPoints,
} from './props.js';
import { buildBoats } from './boats.js';
import { buildLife, buildDrips } from './life.js';
import { buildSky, buildWater } from './water.js';
import { Sim } from './sim.js';
import { TOUR_DURATION, applyTourCamera } from './tour.js';

// ------------------------------------------------------------------ renderer & scene
const container = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color(0xd8f1ef), 46, 135);

const camera = new THREE.PerspectiveCamera(35, 1, 0.22, 160);
const DEFAULT_POS = new THREE.Vector3(18.0, 10.6, 13.8);
const DEFAULT_TARGET = new THREE.Vector3(-0.6, 0.8, -0.4);
camera.position.copy(DEFAULT_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.85;
controls.panSpeed = 0.7;
controls.minDistance = 1.2;
controls.maxDistance = 72;
controls.maxPolarAngle = 1.68;
controls.screenSpacePanning = true;
controls.update();

// ------------------------------------------------------------------ lights
const hemi = new THREE.HemisphereLight(new THREE.Color(0xd9f4f6), new THREE.Color(0x8fb9ba), 1.28);
scene.add(hemi);
const ambient = new THREE.AmbientLight(new THREE.Color(0xa5d8de), 0.46);
scene.add(ambient);
const sun = new THREE.DirectionalLight(new THREE.Color(0xfff1d4), 2.7);
sun.position.copy(U.sunDir.value).multiplyScalar(46);
sun.target.position.set(0, 0.5, 0);
scene.add(sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -19; sun.shadow.camera.right = 19;
sun.shadow.camera.top = 19; sun.shadow.camera.bottom = -19;
sun.shadow.camera.near = 4; sun.shadow.camera.far = 110;
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.028;
scene.add(sun);
const fill = new THREE.DirectionalLight(new THREE.Color(0xbfe8ee), 0.35);
fill.position.set(-18, 12, -14);
scene.add(fill);

// ------------------------------------------------------------------ build world
const ctx = {
  updaters: [], extraUpdaters: [], resetFns: [],
  lights: { sun, ambient, hemi },
  puddleSpecs: [
    // exterior quay puddles (world coords on the dock top at y=1.405)
    { x: 3.3, z: 7.5, rx: 1.02, rz: 0.56, rot: -0.25, y: 1.406, seed: 1.3 },
    { x: 1.15, z: 8.7, rx: 0.5, rz: 0.32, rot: 0.3, y: 1.406, seed: 2.1 },
    { x: -4.75, z: 6.95, rx: 0.55, rz: 0.38, rot: 0.6, y: 1.406, seed: 3.7 },
    { x: -6.1, z: 7.95, rx: 0.62, rz: 0.35, rot: 0.1, y: 1.406, seed: 4.4 },
    { x: -7.85, z: 4.35, rx: 0.55, rz: 0.36, rot: 0.5, y: 1.406, seed: 5.2 },
    { x: 3.0, z: 9.15, rx: 0.48, rz: 0.3, rot: 0.2, y: 1.406, seed: 6.1 },
    { x: 5.35, z: 6.35, rx: 0.5, rz: 0.34, rot: -0.2, y: 1.406, seed: 7.2 },
    { x: 5.9, z: 9.0, rx: 0.4, rz: 0.26, rot: 0.3, y: 1.406, seed: 8.3 },
    { x: 10.4, z: 8.4, rx: 0.5, rz: 0.3, rot: 0.4, y: 1.406, seed: 9.4 },
  ],
  shaftMats: [], shaftGlows: [], causticMats: [], cabinCaustics: [],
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

if (ctx.initialUpdaters) for (const fn of ctx.initialUpdaters) fn();

// ------------------------------------------------------------------ pipeline & simulation
let W = 1, H = 1;
const pipeline = new Pipeline(renderer, scene, camera, { width: 2, height: 2 });
function resize() {
  W = container.clientWidth || window.innerWidth;
  H = container.clientHeight || window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  pipeline.setSize(Math.max(2, size.x), Math.max(2, size.y));
}
window.addEventListener('resize', resize);
resize();

const sim = new Sim(ctx);
let simTime = 0;
let paused = false;
let lastNow = performance.now();

// ------------------------------------------------------------------ interactive loop
function tick(now) {
  requestAnimationFrame(tick);
  if (exportState.active) { lastNow = now; return; }
  const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  if (!paused) simTime += dt;
  controls.update();
  camera.updateMatrixWorld();
  sim.update(simTime, camera);
  pipeline.render();
  window.__ready = true;
}
requestAnimationFrame(tick);

// ------------------------------------------------------------------ videoExport API
const exportState = { active: false, fps: 60, frames: 0 };
let savedCam = null;
window.videoExport = {
  runs: ['tour'],
  async begin(runId, opts = {}) {
    if (runId !== 'tour') throw new Error('unknown run: ' + runId);
    const fps = Number(opts.fps) > 0 ? Number(opts.fps) : 60;
    const frames = Math.max(1, Math.round(TOUR_DURATION * fps));
    savedCam = {
      pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov, target: controls.target.clone(),
    };
    exportState.active = true; exportState.fps = fps; exportState.frames = frames;
    controls.enabled = false;
    sim.reset();
    simTime = 0;
    applyTourCamera(0, camera);
    sim.update(0, camera);
    pipeline.render();
    await new Promise((r) => requestAnimationFrame(r));
    return { frames };
  },
  async frame(i) {
    if (!exportState.active) throw new Error('videoExport.begin() must be called first');
    const t = clamp(i, 0, exportState.frames) / exportState.fps;
    simTime = t;
    applyTourCamera(t, camera);
    camera.updateMatrixWorld(true);
    sim.update(t, camera);
    pipeline.render();
    // make sure the frame has been presented to the page
    await new Promise((r) => requestAnimationFrame(r));
  },
  end() {
    exportState.active = false;
    controls.enabled = true;
    if (savedCam) {
      camera.position.copy(savedCam.pos);
      camera.quaternion.copy(savedCam.quat);
      camera.fov = savedCam.fov; camera.updateProjectionMatrix();
      controls.target.copy(savedCam.target);
      controls.update();
      savedCam = null;
    }
    lastNow = performance.now();
  },
};

// ------------------------------------------------------------------ debug helpers (harmless in production)
window.__debug = {
  ctx, sim, pipeline, camera, controls, renderer, scene,
  setTime(t) { simTime = t; paused = true; },
  resume() { paused = false; },
  setView(pos, target, fov = 35) {
    camera.position.set(...pos); controls.target.set(...target);
    camera.fov = fov; camera.updateProjectionMatrix(); controls.update();
    camera.updateMatrixWorld(true); sim.update(simTime, camera); pipeline.render();
  },
  renderAt(t) { simTime = t; paused = true; sim.update(t, camera); pipeline.render(); },
  exportState,
};
