// The little world's clockwork: sun-shower weather, gusts, cloud shadows,
// lighthouse, rainbow, wobbling foam, and every registered updater.
import * as THREE from 'three';
import { U, clamp, lerp, smoothstep, TAU, PAL } from './core.js';

// ------------------------------------------------------------------ wind model
// A gust is born over the outer harbor (north-east) and travels across the basin
// toward the south-west quay. Each element reads windAt(x, z, t), so a single gust
// reaches buoys, nets, flags and trees in sequence.
export const WIND = {
  dir: new THREE.Vector2(-0.36, 0.933).normalize(),
  frontSpeed: 2.05,
  sRef: -12.8,
  first: 0.9,
  period: 16.0,
  dur: 2.8,
};

export function gustPulse(dt) {
  if (dt <= 0 || dt >= WIND.dur) return 0;
  const u = dt / WIND.dur;
  return Math.pow(Math.sin(Math.PI * u), 1.25);
}

export function windAt(x, z, t) {
  const s = x * WIND.dir.x + z * WIND.dir.y;
  const delay = (s - WIND.sRef) / WIND.frontSpeed;
  let total = 0;
  const kNow = Math.floor((t - WIND.first) / WIND.period);
  for (let k = kNow - 2; k <= kNow + 1; k++) {
    const tg = WIND.first + k * WIND.period;
    total += gustPulse(t - tg - delay);
  }
  const breeze = 0.21 + 0.085 * Math.sin(t * 0.67 + x * 0.34 + z * 0.22) + 0.045 * Math.sin(t * 1.9 + z * 0.52 + x * 0.17);
  return Math.max(0.035, breeze * (0.82 + 0.24 * Math.sin(t * 0.23 + 1.0)) + total * 0.98);
}

export function gustAt(x, z, t) {
  return Math.max(0, windAt(x, z, t) - 0.42) * 1.8;
}

export function windDirAt(t) {
  const a = Math.atan2(WIND.dir.y, WIND.dir.x) + 0.1 * Math.sin(t * 0.31) + 0.035 * Math.sin(t * 0.83);
  return new THREE.Vector2(Math.cos(a), Math.sin(a));
}

// A broad, travelling gust band for the water shader.
export function gustFront(t) {
  const kNow = Math.floor((t - WIND.first) / WIND.period);
  for (let k = kNow + 1; k >= kNow - 1; k--) {
    const tg = WIND.first + k * WIND.period;
    const dt = t - tg;
    if (dt > -1.2 && dt < 13.5) {
      const s = WIND.sRef + WIND.frontSpeed * (dt - WIND.dur * 0.5);
      const strength = smoothstep(-0.4, 0.9, dt) * (1 - smoothstep(10.6, 13.2, dt));
      if (strength > 0.01) return { s, strength, dir: WIND.dir };
    }
  }
  return { s: -999, strength: 0, dir: WIND.dir };
}

// ------------------------------------------------------------------ weather curves
export const WEATHER_PERIOD = 64;

function wrap64(t) { return ((t % WEATHER_PERIOD) + WEATHER_PERIOD) % WEATHER_PERIOD; }

const RAIN_DIPS = [
  { c: 9.4, hw: 3.35, depth: 0.56 },
  { c: 35.3, hw: 3.15, depth: 0.54 },
  { c: 53.6, hw: 3.35, depth: 0.6 },
];

export function rainAt(t) {
  const tt = wrap64(t);
  const base = 0.675 + 0.085 * Math.sin(tt * 0.29 + 0.55) + 0.045 * Math.sin(tt * 0.13 + 1.8);
  let dip = 0;
  for (const d of RAIN_DIPS) {
    const dt = tt - d.c;
    if (Math.abs(dt) < d.hw) dip = Math.max(dip, d.depth * 0.5 * (1 + Math.cos(Math.PI * dt / d.hw)));
  }
  return clamp(base - dip, 0.075, 0.93);
}

const CLOUD_EVENTS = [
  { c: 2.8, w: 1.35, amp: 0.63 },
  { c: 30.6, w: 1.5, amp: 0.34 },
  { c: 56.4, w: 1.58, amp: 1.12 },
];
export function cloudAt(t) {
  const tt = wrap64(t);
  let c = 0.045 + 0.028 * Math.sin(tt * 0.17 + 0.8);
  for (const e of CLOUD_EVENTS) {
    let dt = tt - e.c;
    if (dt > WEATHER_PERIOD / 2) dt -= WEATHER_PERIOD;
    if (dt < -WEATHER_PERIOD / 2) dt += WEATHER_PERIOD;
    c += e.amp * Math.exp(-Math.pow(dt / e.w, 2));
  }
  return clamp(c, 0, 1);
}

export function cloudEventAt(t) {
  let best = { c: 2.8, dt: 999 };
  const tt = wrap64(t);
  for (const e of CLOUD_EVENTS) {
    let dt = tt - e.c;
    if (dt > WEATHER_PERIOD / 2) dt -= WEATHER_PERIOD;
    if (dt < -WEATHER_PERIOD / 2) dt += WEATHER_PERIOD;
    if (Math.abs(dt) < Math.abs(best.dt)) best = { c: e.c, dt };
  }
  return best;
}

// Cat outing starts are tied to the rain easing (see life.js): [8.45, 34.35, 52.55].
export const CAT_TRIP_STARTS = [8.45, 34.35, 52.55];

const _cSunA = new THREE.Color(0xfff1d2), _cSunB = new THREE.Color(0xd4e5e9);
const _cAmbA = new THREE.Color(0xa9d8de), _cAmbB = new THREE.Color(0xc1dfe4);
const _cHemiA = new THREE.Color(0xd9f4f6), _cHemiB = new THREE.Color(0xd2e6ea);
const _skyA = new THREE.Color(0xc9ebe8), _skyB = new THREE.Color(0xb9d7dc);

export class Sim {
  constructor(ctx) {
    this.ctx = ctx;
    this.env = { cloud: 0, rain: 0.65, windDock: 0.2 };
    this.reset();
  }

  reset() {
    const ctx = this.ctx;
    if (ctx.resetFns) for (const fn of ctx.resetFns) fn();
    U.time.value = 0;
    U.cloud.value = 0;
    U.rain.value = 0.65;
    const gf = gustFront(0);
    U.gustFront.value.set(gf.s, gf.strength, gf.dir.x, gf.dir.y);
  }

  update(t, camera) {
    const ctx = this.ctx;
    const cover = cloudAt(t);
    const rain = rainAt(t);
    const windDock = windAt(-1.6, 6.2, t);
    const env = this.env;
    env.cloud = cover; env.rain = rain; env.windDock = windDock;
    U.time.value = t; U.cloud.value = cover; U.rain.value = rain;

    const gf = gustFront(t);
    U.gustFront.value.set(gf.s, gf.strength, gf.dir.x, gf.dir.y);
    const wd = windDirAt(t);
    const slant = 0.13 + 0.4 * clamp((windDock - 0.28) / 0.95, 0, 1) + 0.035 * Math.sin(t * 0.9);
    U.rainSlant.value.set(wd.x * slant, wd.y * slant);

    // ----- sky follows the camera
    if (ctx.skyDome) ctx.skyDome.position.copy(camera.position);

    // ----- sun and ambient light respond to passing clouds
    const L = ctx.lights;
    if (L) {
      L.sun.intensity = lerp(2.95, 1.24, cover);
      L.sun.color.copy(_cSunA).lerp(_cSunB, cover * 0.86);
      L.ambient.color.copy(_cAmbA).lerp(_cAmbB, cover);
      L.ambient.intensity = lerp(0.34, 0.46, cover);
      L.hemi.color.copy(_cHemiA).lerp(_cHemiB, cover);
      L.hemi.intensity = lerp(1.06, 0.94, cover);
      L.fill.intensity = lerp(0.25, 0.2, cover);
    }
    if (ctx.scene && ctx.scene.fog) {
      ctx.scene.fog.color.copy(_skyA).lerp(_skyB, cover);
    }

    // ----- cloud shadow sweeping across the diorama
    if (ctx.cloudShadow) {
      const ev = cloudEventAt(t);
      const u = clamp(ev.dt / 3.0, -1.35, 1.35);
      ctx.cloudShadow.position.x = WIND.dir.x * u * 10.5;
      ctx.cloudShadow.position.z = WIND.dir.y * u * 10.5;
      ctx.cloudShadow.material.opacity = cover * 0.42;
      ctx.cloudShadow.visible = cover > 0.015;
    }
    if (ctx.clouds) {
      for (const c of ctx.clouds) {
        c.sprite.position.x = c.x0 + t * c.speed;
        if (c.sprite.position.x > 70) c.sprite.position.x -= 140;
        c.sprite.material.opacity = c.op * (0.82 + 0.18 * Math.sin(t * 0.17 + c.phase)) * (1 - 0.25 * cover);
      }
    }
    if (ctx.sunGlow) ctx.sunGlow.material.opacity = (0.12 + 0.035 * Math.sin(t * 0.4)) * (1 - 0.55 * cover);

    // ----- lamp bulbs & halos warm up under cloud cover
    if (ctx.lamps && ctx.lamps.length) {
      const bulb = ctx.lamps[0].bulbMat;
      if (bulb) bulb.emissiveIntensity = 1.25 + cover * 0.85;
      for (const l of ctx.lamps) {
        if (l.halo) l.halo.material.opacity = 0.32 + cover * 0.35;
      }
    }
    if (ctx.waitingLamp) {
      const wl = ctx.waitingLamp;
      wl.bulbMat.emissiveIntensity = 1.15 + cover * 0.55;
      if (wl.halo) wl.halo.material.opacity = 0.36 + cover * 0.28;
    }
    if (ctx.warehouseLamp) {
      ctx.warehouseLamp.emissiveIntensity = 0.9 + cover * 0.7;
    }
    if (ctx.vendingGlow) ctx.vendingGlow.opacity = 0.24 + cover * 0.18;
    if (ctx.vendingHalo) ctx.vendingHalo.material.opacity = 0.25 + cover * 0.15;

    // ----- translucent light shafts dim as clouds cover the sun
    if (ctx.shaftMats) {
      for (const s of ctx.shaftMats) {
        if (!s || !s.mat) continue;
        const k = s.kind === 'cabin' ? 0.8 : 0.92;
        s.mat.opacity = s.base * clamp(1 - cover * k, 0.12, 1.0) * (0.95 + 0.05 * Math.sin(t * 0.7));
      }
    }
    if (ctx.causticMats) {
      for (const c of ctx.causticMats) {
        if (c.tex) c.tex.offset.set(t * 0.022 + (c.phase || 0), t * 0.017);
        c.mat.opacity = (c.base || 0.35) * clamp(1 - cover * 0.62, 0.2, 1.0) * (0.86 + 0.14 * Math.sin(t * 1.25 + (c.phase || 0)));
      }
    }

    // ----- lighthouse: wakes only when the sky turns dark
    const lh = ctx.lighthouse;
    if (lh) {
      const on = smoothstep(0.48, 0.73, cover);
      lh.lampMat.emissiveIntensity = lerp(0.5, 3.4, on);
      if (lh.halo) lh.halo.material.opacity = on * (0.72 + 0.14 * Math.sin(t * 5.2));
      if (lh.beamMat) {
        lh.beamMat.opacity = on * 0.42;
        if (lh.beam) {
          lh.beam.visible = on > 0.015;
          lh.beam.rotation.y = t * 1.32;
        }
        if (lh.beam1) lh.beam1.rotation.x = Math.sin(t * 0.9) * 0.035;
      }
    }

    // ----- the pale rainbow when rain softens
    if (ctx.rainbow) {
      const op = smoothstep(0.37, 0.2, rain);
      ctx.rainbowMat.uniforms.uOpacity.value = op * 0.52;
      ctx.rainbow.visible = op > 0.012;
      ctx.rainbow.rotation.y = 0.04 + 0.03 * Math.sin(t * 0.08);
    }

    // ----- drifting mist over the far water
    if (ctx.mist) {
      for (const m of ctx.mist) {
        m.sprite.position.x = ((m.x0 + 8 + t * 0.24 * m.osc) % 27) - 8;
        m.sprite.position.y = m.y + Math.sin(t * 0.23 + m.phase) * 0.08;
        m.sprite.material.opacity = m.baseOp * (0.7 + 0.3 * Math.sin(t * 0.31 + m.phase)) * (0.82 + 0.35 * rain);
      }
    }

    // ----- distant boat in the haze
    if (ctx.farBoat) {
      const period = 50;
      const p = (((t + 8) % period) + period) % period / period;
      const x = lerp(2.0, 7.0, p);
      ctx.farBoat.position.x = x;
      ctx.farBoat.position.y = Math.sin(t * 1.15) * 0.014;
      ctx.farBoat.rotation.z = Math.sin(t * 0.8) * 0.03;
      ctx.farBoat.visible = true;
    }

    // ----- trees sway, first gently and then as the gust arrives
    if (ctx.swayTrees) {
      for (const tr of ctx.swayTrees) {
        const w = clamp(windAt(tr.x, tr.z, t), 0, 1.6);
        const g = clamp((w - 0.32) * 1.35, 0, 1);
        const ph = tr.phase;
        const sway = Math.sin(t * 1.55 + ph) * 0.016 + Math.sin(t * 3.05 + ph * 1.7) * 0.046 * w + Math.sin(t * 5.3 + ph) * 0.024 * g;
        tr.crown.rotation.z = -wd.x * sway * 1.35 + Math.sin(t * 1.15 + ph) * 0.007;
        tr.crown.rotation.x = wd.y * sway * 1.35;
        tr.crown.position.x = Math.sin(t * 2.1 + ph) * 0.012 * w;
      }
    }

    // ----- tetrapods bob very slightly; foam blooms and fades around them
    if (ctx.tetrapods) {
      for (const tp of ctx.tetrapods) {
        const wake = ctx.wakeAt ? ctx.wakeAt(tp.group.position.x, tp.group.position.z, t) : 0;
        tp.group.position.y = tp.baseY + Math.sin(t * 1.45 + tp.phase) * 0.011 + wake * 0.028;
      }
    }
    if (ctx.foamSprites) {
      for (const f of ctx.foamSprites) {
        const wake = ctx.wakeAt ? ctx.wakeAt(f.baseX, f.baseZ, t) : 0;
        const breathe = 1 + 0.1 * Math.sin(t * 1.55 + f.phase) + wake * 0.22;
        f.sprite.scale.set(f.baseScale * breathe, f.baseScale * 0.66 * breathe, 1);
        f.sprite.material.opacity = clamp(f.baseOpacity * (0.76 + 0.24 * Math.sin(t * 1.3 + f.phase * 1.4) + wake * 0.22), 0.05, 0.9);
        f.sprite.material.rotation = Math.sin(t * 0.22 + f.phase) * 0.35 + f.phase;
        f.sprite.position.x = f.baseX + Math.sin(t * 0.9 + f.phase) * 0.035;
        f.sprite.position.z = f.baseZ + Math.cos(t * 0.75 + f.phase * 1.3) * 0.03;
      }
    }
    if (ctx.waterMat && ctx.foamSprites && ctx.waterMat.uniforms.uFoam) {
      // foam uniforms were filled once; wake breathing comes from the sprites
    }

    // ----- generic updaters (nets, windsock, rain sparkles, kelp, lanterns...)
    if (ctx.updaters) for (const fn of ctx.updaters) fn(t, env, camera);
    // ----- dynamic entities (boats, buoys, fish, gulls, cat, wake, drips...)
    if (ctx.extraUpdaters) for (const fn of ctx.extraUpdaters) fn(t, camera, env);
  }
}
