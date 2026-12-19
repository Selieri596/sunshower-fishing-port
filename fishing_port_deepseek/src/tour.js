// The built-in one-minute camera tour.  Every shot is a pure function of t, so
// exported frames are independent of wall-clock time and frame rate.
import * as THREE from 'three';
import { clamp, lerp, easeInOut } from './core.js';

export const TOUR_DURATION = 63.0;

// [start, end, fromPos, fromTarget, toPos, toTarget, fromFov, toFov]
export const TOUR_SHOTS = [
  { t0: 0.0, t1: 6.6, from: { pos: [35.5, 24.5, 31.5], target: [0.4, 1.5, 0.0], fov: 32 }, to: { pos: [22.0, 12.8, 18.0], target: [-0.3, 0.9, -0.4], fov: 36 }, label: '远处高处，缓缓推向 L 形码头与太阳雨' },
  { t0: 6.6, t1: 11.8, from: { pos: [13.0, 5.4, 10.8], target: [0.8, 1.25, 1.6], fov: 37 }, to: { pos: [7.4, 4.0, 9.7], target: [-1.4, 1.1, 1.2], fov: 37 }, label: '沿堤岸掠过泊位里的渔船与浮标' },
  { t0: 11.8, t1: 16.4, from: { pos: [4.0, 3.05, 7.75], target: [6.62, 2.05, 4.72], fov: 34 }, to: { pos: [5.55, 2.42, 6.35], target: [6.62, 2.02, 4.7], fov: 32 }, label: '系船柱上的海鸥，镜头推近，它扑翅飞走' },
  { t0: 16.4, t1: 21.6, from: { pos: [5.6, 3.05, 9.35], target: [3.05, 2.0, 5.9], fov: 40 }, to: { pos: [4.9, 2.8, 8.95], target: [2.98, 1.95, 5.85], fov: 38 }, label: '乐器硬箱、透明雨伞与水洼倒影' },
  { t0: 21.6, t1: 26.6, from: { pos: [9.05, 2.0, 8.75], target: [9.76, 1.59, 6.64], fov: 34 }, to: { pos: [9.58, 1.56, 8.02], target: [9.78, 1.5, 6.64], fov: 31 }, label: '舢板下避雨的港猫，抬头看向镜头' },
  { t0: 26.6, t1: 32.0, from: { pos: [3.2, 3.95, 9.55], target: [-2.5, 2.45, 6.65], fov: 38 }, to: { pos: [0.9, 3.35, 9.05], target: [-2.8, 2.45, 6.65], fov: 37 }, label: '一阵风从海上吹来：渔网、浮球、风向袋、小旗依次摆动' },
  { t0: 32.0, t1: 37.8, from: { pos: [6.45, 1.98, 4.65], target: [5.4, 1.44, 2.26], fov: 36 }, to: { pos: [4.98, 1.7, 3.95], target: [5.38, 1.42, 2.26], fov: 33 }, label: '透过驾驶舱玻璃：雷达屏、海图、保温壶' },
  { t0: 37.8, t1: 43.4, from: { pos: [-6.55, 2.6, 5.5], target: [-8.15, 2.2, -2.6], fov: 38 }, to: { pos: [-7.35, 2.12, 4.05], target: [-8.25, 2.08, -2.95], fov: 35 }, label: '沿街巷前行，看半拉起卷帘门里的仓库与金色光柱' },
  { t0: 43.4, t1: 48.6, from: { pos: [0.9, 3.12, 14.2], target: [-8.2, 2.95, 9.5], fov: 35 }, to: { pos: [-2.9, 2.75, 13.2], target: [-8.3, 2.9, 9.5], fov: 34 }, label: '隔着候船室落地玻璃横移：长椅、收音机与歪挂钟' },
  { t0: 48.6, t1: 53.5, from: { pos: [15.9, 0.68, 3.45], target: [10.4, -0.35, 1.45], fov: 35 }, to: { pos: [16.7, -0.82, 1.0], target: [9.2, -0.84, 0.2], fov: 35 }, label: '沿底座侧壁下沉：岸壁剖面、海床与鱼群' },
  { t0: 53.5, t1: 57.0, from: { pos: [11.6, 3.4, 5.2], target: [6.6, 0.85, -4.6], fov: 42 }, to: { pos: [10.0, 3.5, 1.4], target: [4.8, 0.65, -8.6], fov: 41 }, label: '白色渔船绕过灯塔出港，船尾拖出长长的泡沫航迹' },
  { t0: 57.0, t1: 59.8, from: { pos: [7.0, 3.2, 1.4], target: [1.4, 2.72, -7.9], fov: 38 }, to: { pos: [4.9, 2.68, -2.4], target: [1.28, 2.74, -7.9], fov: 36 }, label: '云影掠过，防波堤尽头的灯塔亮起光束' },
  { t0: 59.8, t1: 63.0, from: { pos: [5.2, 3.0, -2.2], target: [1.5, 2.5, -8.0], fov: 38 }, to: { pos: [27.5, 20.5, 23.5], target: [0.2, 0.8, -1.6], fov: 34 }, label: '镜头一路拉高，把整座太阳雨里的小渔港收进画面' },
];

const _p = new THREE.Vector3(), _t = new THREE.Vector3();
export function sampleTour(t, out = { pos: _p, target: _t, fov: 35 }) {
  const tc = clamp(t, 0, TOUR_DURATION);
  let shot = TOUR_SHOTS[TOUR_SHOTS.length - 1];
  for (const s of TOUR_SHOTS) if (tc >= s.t0 && tc < s.t1) { shot = s; break; }
  const u = clamp((tc - shot.t0) / (shot.t1 - shot.t0), 0, 1);
  const e = easeInOut(u);
  out.pos.set(
    lerp(shot.from.pos[0], shot.to.pos[0], e),
    lerp(shot.from.pos[1], shot.to.pos[1], e),
    lerp(shot.from.pos[2], shot.to.pos[2], e)
  );
  out.target.set(
    lerp(shot.from.target[0], shot.to.target[0], e),
    lerp(shot.from.target[1], shot.to.target[1], e),
    lerp(shot.from.target[2], shot.to.target[2], e)
  );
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

export function tourShotIndex(t) {
  const tc = clamp(t, 0, TOUR_DURATION);
  for (let i = 0; i < TOUR_SHOTS.length; i++) if (tc >= TOUR_SHOTS[i].t0 && tc < TOUR_SHOTS[i].t1) return i;
  return TOUR_SHOTS.length - 1;
}
