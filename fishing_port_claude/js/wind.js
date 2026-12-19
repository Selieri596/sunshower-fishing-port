// Wind model: gentle breeze + traveling gusts from the harbor mouth (north-east) to the dock.
import * as THREE from 'three';
import { clamp, smoothstep, TAU } from './core.js';

export const WIND = {
  dir: new THREE.Vector2(-0.45, 0.893).normalize(), // travel direction in XZ
  frontSpeed: 1.8,
  sRef: -11.4,
  first: 1.2, period: 16.0, dur: 2.6,
};

export function gustPulse(dt) {
  if (dt <= 0 || dt >= WIND.dur) return 0;
  const u = dt / WIND.dur;
  return Math.pow(Math.sin(Math.PI * u), 1.4);
}

// wind magnitude (0..~1.2) at world position (x,z) at time t
export function windAt(x, z, t) {
  const s = x * WIND.dir.x + z * WIND.dir.y;
  const baseDelay = (s - WIND.sRef) / WIND.frontSpeed;
  let total = 0;
  // find nearby gust events
  const kNow = Math.floor((t - WIND.first) / WIND.period);
  for (let k = kNow - 2; k <= kNow + 1; k++) {
    const tg = WIND.first + k * WIND.period;
    const dt = t - tg - baseDelay;
    total += gustPulse(dt);
  }
  // ambient breeze (slow, never zero)
  const breeze = 0.22 + 0.10 * Math.sin(t * 0.7 + x * 0.35 + z * 0.2) + 0.06 * Math.sin(t * 1.9 + z * 0.5);
  return breeze * (0.7 + 0.3 * Math.sin(t * 0.23 + 1.0)) + total * 0.95;
}

// 0..1 "is a gust passing this spot now" for visual emphasis
export function gustAt(x, z, t) {
  return Math.max(0, windAt(x, z, t) - 0.45) * 1.9;
}

export function windDirAt(t) {
  // slight directional wobble
  const a = Math.atan2(WIND.dir.y, WIND.dir.x) + 0.12 * Math.sin(t * 0.31);
  return new THREE.Vector2(Math.cos(a), Math.sin(a));
}

// front peak position along dir for shader ripple patch: returns [s_front - band, s_front + band]
export function gustFront(t) {
  // position of the last gust's peak wavefront, with strength
  const kNow = Math.floor((t - WIND.first) / WIND.period);
  for (let k = kNow + 1; k >= kNow - 1; k--) {
    const tg = WIND.first + k * WIND.period;
    const dt = t - tg - WIND.dur * 0.5; // peak time offset
    if (dt > -1.5 && dt < 12) {
      const s = WIND.sRef + WIND.frontSpeed * dt;
      const strength = Math.sin(Math.PI * clamp((dt + WIND.dur * 0.5) / WIND.dur, 0, 1));
      if (strength > 0.01) return { s, strength, dir: WIND.dir };
    }
  }
  return { s: 0, strength: 0, dir: WIND.dir };
}
