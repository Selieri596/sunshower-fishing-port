// Camera tour (about one minute) used by window.videoExport. Runs are deterministic in t.
import * as THREE from 'three';
import { clamp, lerp, easeInOut } from './core.js';

export const TOUR_SHOTS = [
  // 1) wide establishing: push in from outside the harbor toward the L-shaped dock
  { t0: 0.0, t1: 7.0, from: { pos: [31, 22.5, 29], target: [0.5, 1.5, 0], fov: 31 }, to: { pos: [18.0, 10.6, 13.8], target: [-0.6, 0.8, -0.4], fov: 35 } },
  // 2) mid: glide along the quay past moored boats and buoys
  { t0: 7.0, t1: 12.5, from: { pos: [10.4, 4.1, 8.3], target: [1.2, 1.0, 2.4], fov: 38 }, to: { pos: [0.4, 3.5, 7.5], target: [-2.5, 0.9, 0.9], fov: 38 } },
  // 3) close-up: seagull on the bollard, push in -> it takes off
  { t0: 12.5, t1: 17.0, from: { pos: [-1.3, 2.85, 8.2], target: [0.7, 2.1, 5.45], fov: 34 }, to: { pos: [-0.05, 2.45, 7.1], target: [0.7, 2.08, 5.45], fov: 34 } },
  // 4) mid: instrument cases & vinyl umbrella by the stairs, puddle reflections
  { t0: 17.0, t1: 22.5, from: { pos: [6.4, 3.1, 9.3], target: [3.0, 1.35, 6.5], fov: 36 }, to: { pos: [4.4, 2.45, 8.3], target: [2.8, 1.3, 6.3], fov: 36 } },
  // 5) close-up: harbor cat under the overturned skiff, looks up at the camera
  { t0: 22.5, t1: 27.5, from: { pos: [12.6, 2.75, 8.9], target: [9.4, 1.72, 6.0], fov: 34 }, to: { pos: [10.45, 1.95, 7.3], target: [9.4, 1.64, 6.02], fov: 34 } },
  // 6) mid: gust sweeps in - net, float string, bunting and windsock sway in turn
  { t0: 27.5, t1: 32.8, from: { pos: [4.8, 4.4, 8.9], target: [-3.2, 2.2, 6.3], fov: 37 }, to: { pos: [1.2, 3.4, 8.8], target: [-3.6, 2.3, 6.35], fov: 37 } },
  // 7) close-up: push toward the cabin window - radar, chart, thermos
  { t0: 32.8, t1: 38.2, from: { pos: [-0.2, 2.1, 2.6], target: [-2.9, 1.2, -0.6], fov: 36 }, to: { pos: [-1.35, 1.6, 1.15], target: [-3.02, 1.12, -0.74], fov: 32 } },
  // 8) mid: along the street, through the half-raised roller door into the warehouse
  { t0: 38.2, t1: 43.6, from: { pos: [-5.0, 3.9, 9.8], target: [-9.6, 2.35, 4.4], fov: 37 }, to: { pos: [-5.9, 2.8, 6.9], target: [-9.9, 2.3, 4.5], fov: 37 } },
  // 9) mid: track across the waiting-room glass front
  { t0: 43.6, t1: 48.6, from: { pos: [8.8, 3.1, 15.6], target: [2.9, 2.6, 11.2], fov: 33 }, to: { pos: [4.3, 2.55, 13.5], target: [2.9, 2.55, 11.2], fov: 33 } },
  // 10) mid: descend along the base side wall - cross-section, seabed, fish
  { t0: 48.6, t1: 53.6, from: { pos: [16.2, 0.8, 4.4], target: [10.2, 0.0, 2.6], fov: 35 }, to: { pos: [16.9, -0.85, 1.4], target: [6.8, -0.85, -0.8], fov: 35 } },
  // 11) mid: breakwater head lighthouse and foaming tetrapods
  { t0: 53.6, t1: 57.4, from: { pos: [5.6, 3.3, -1.8], target: [0.9, 3.0, -8.6], fov: 37 }, to: { pos: [3.4, 2.8, -3.9], target: [0.9, 3.0, -8.6], fov: 37 } },
  // 12) wide: follow the departing fishing boat, pull up with its wake
  { t0: 57.4, t1: 62.5, from: { pos: [8.5, 3.0, 0.8], target: [3.2, 0.6, -5.0], fov: 37 }, to: { pos: [24, 18, 21], target: [0.0, 0.8, -1.5], fov: 33 } },
];

export const TOUR_DURATION = 62.5;

const _p = new THREE.Vector3(), _t = new THREE.Vector3();
export function sampleTour(t, out = { pos: _p, target: _t, fov: 35 }) {
  const tc = clamp(t, 0, TOUR_DURATION);
  let shot = TOUR_SHOTS[TOUR_SHOTS.length - 1];
  for (const s of TOUR_SHOTS) {
    if (tc >= s.t0 && tc < s.t1) { shot = s; break; }
  }
  const u = clamp((tc - shot.t0) / (shot.t1 - shot.t0), 0, 1);
  const e = easeInOut(u);
  out.pos.set(lerp(shot.from.pos[0], shot.to.pos[0], e), lerp(shot.from.pos[1], shot.to.pos[1], e), lerp(shot.from.pos[2], shot.to.pos[2], e));
  out.target.set(lerp(shot.from.target[0], shot.to.target[0], e), lerp(shot.from.target[1], shot.to.target[1], e), lerp(shot.from.target[2], shot.to.target[2], e));
  out.fov = lerp(shot.from.fov, shot.to.fov, e);
  return out;
}

export function applyTourCamera(t, camera) {
  const s = sampleTour(t);
  camera.position.copy(s.pos);
  camera.fov = s.fov;
  camera.up.set(0, 1, 0);
  camera.lookAt(s.target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return s;
}
