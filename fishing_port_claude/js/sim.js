// Simulation orchestrator: weather (sunshower rain density, clouds), lighting mood,
// room / cabin light shafts, caustics, lighthouse, and all per-frame entity updates.
import * as THREE from 'three';
import { U, SIM, clamp, lerp, smoothstep, TAU } from './core.js';
import { windAt, gustAt, windDirAt, gustFront, WIND } from './wind.js';

// ---------- weather curves (pure functions of internal time t) ----------
const DIPS = [
  { c: 3.2, hw: 3.0, depth: 0.72 },
  { c: 17.2, hw: 3.2, depth: 0.56 },
  { c: 34.5, hw: 3.2, depth: 0.56 },
  { c: 50.5, hw: 3.6, depth: 0.62 },
];
const DIP_PERIOD = 60;

export function rainAt(t) {
  const base = 0.66 + 0.20 * Math.sin(t * 0.27 + 0.8) + 0.07 * Math.sin(t * 0.113 + 2.1);
  let dip = 0;
  const tm = ((t % DIP_PERIOD) + DIP_PERIOD) % DIP_PERIOD;
  for (const d of DIPS) {
    let dt = tm - d.c;
    if (dt > DIP_PERIOD / 2) dt -= DIP_PERIOD;
    if (dt < -DIP_PERIOD / 2) dt += DIP_PERIOD;
    if (Math.abs(dt) < d.hw) dip = Math.max(dip, d.depth * 0.5 * (1 + Math.cos(Math.PI * dt / d.hw)));
  }
  return clamp(base - dip, 0.06, 0.95);
}

export function cloudAt(t) {
  const base = 0.08 + 0.05 * Math.sin(t * 0.19 + 0.7);
  let c = 0;
  const period = 24;
  const k0 = Math.floor((t - 8.4) / period);
  for (let k = k0 - 1; k <= k0 + 1; k++) {
    const tc = 8.4 + k * period;
    const dt = t - tc;
    if (Math.abs(dt) < 4.5) {
      const amp = [0.78, 0.6, 1.04][((k % 3) + 3) % 3];
      c += amp * Math.exp(-Math.pow(dt / 1.55, 2));
    }
  }
  return clamp(base + c, 0, 1);
}

const _cSunA = new THREE.Color(0xfff1d4), _cSunB = new THREE.Color(0xd9e9ee);
const _cAmbA = new THREE.Color(0xa5d8de), _cAmbB = new THREE.Color(0xbfe0e6);

export class Sim {
  constructor(ctx) {
    this.ctx = ctx;
    this.env = { cloud: 0, rain: 0.6, windDock: 0.2 };
    this.tmpV = new THREE.Vector3();
    this.reset();
  }

  reset() {
    const ctx = this.ctx;
    if (ctx.resetFns) for (const fn of ctx.resetFns) fn();
  }

  update(t, camera) {
    const ctx = this.ctx;
    const cover = cloudAt(t);
    const rain = rainAt(t);
    const windDock = windAt(-1.5, 6.2, t);
    const env = this.env;
    env.cloud = cover; env.rain = rain; env.windDock = windDock;
    SIM.t = t; SIM.cloud = cover; SIM.rain = rain;
    U.time.value = t; U.cloud.value = cover; U.rain.value = rain;
    if (ctx.skyMesh && camera) ctx.skyMesh.position.copy(camera.position);

    // ---- sun / ambient ----
    const L = ctx.lights;
    if (L) {
      L.sun.intensity = lerp(2.7, 1.5, cover);
      L.sun.color.copy(_cSunA).lerp(_cSunB, cover * 0.8);
      L.ambient.color.copy(_cAmbA).lerp(_cAmbB, cover);
      L.ambient.intensity = lerp(0.46, 0.56, cover);
      L.hemi.intensity = lerp(1.28, 1.1, cover);
    }

    // ---- gust front for water shader ----
    const gf = gustFront(t);
    U.gustFront.value.set(gf.s, gf.strength * 1.0, gf.dir.x, gf.dir.y);
    // ---- rain slant ----
    if (ctx.rainMat) {
      const wd = windDirAt(t);
      const slant = 0.14 + 0.5 * clamp(windDock - 0.3, 0, 1.0) + 0.1 * Math.sin(t * 0.9);
      ctx.rainMat.uniforms.uSlant.value.set(wd.x * slant, wd.y * slant);
    }

    // ---- light shafts ----
    if (ctx.shaftMats) {
      for (const s of ctx.shaftMats) {
        if (!s || !s.mat) continue;
        const k = s.kind === 'cabin' ? 0.9 : 0.95;
        s.mat.uniforms.uStrength.value = clamp(1 - cover * k, 0.04, 1) * (0.92 + 0.08 * Math.sin(t * 0.7));
      }
    }
    if (ctx.shaftGlows) for (const m of ctx.shaftGlows) m.opacity = 0.52 * clamp(1 - cover * 0.92, 0, 1);

    // ---- caustics on ceilings ----
    if (ctx.causticTex) { ctx.causticTex.offset.set(t * 0.013, t * 0.019); }
    if (ctx.causticMats) for (const m of ctx.causticMats) m.opacity = 0.34 * clamp(1 - cover * 0.7, 0, 1) * (0.85 + 0.15 * Math.sin(t * 1.1));
    if (ctx.causticTex2) ctx.causticTex2.offset.set(t * 0.017 + 0.3, -t * 0.012);
    if (ctx.causticMats2) for (const m of ctx.causticMats2) m.opacity = 0.16 * clamp(1 - cover * 0.6, 0, 1);
    if (ctx.cabinCaustics) {
      for (const c of ctx.cabinCaustics) {
        c.tex.offset.set(t * 0.021 + c.phase, t * 0.016);
        c.mat.opacity = 0.42 * clamp(1 - cover * 0.65, 0, 1) * (0.82 + 0.18 * Math.sin(t * 1.4 + c.phase));
      }
    }

    // ---- street lamps & interior glows get stronger as clouds pass ----
    if (ctx.lamps) {
      for (const l of ctx.lamps) {
        l.bulbMat.emissiveIntensity = 1.05 + cover * 0.95;
        if (l.halo) l.halo.material.opacity = 0.32 + cover * 0.5;
      }
    }
    if (ctx.waitingLamp) {
      ctx.waitingLamp.bulbMat.emissiveIntensity = 1.0 + cover * 0.5;
      ctx.waitingLamp.halo.material.opacity = 0.4 + cover * 0.3;
    }
    if (ctx.vendingGlow) ctx.vendingGlow.material.opacity = 0.22 + cover * 0.22;
    if (ctx.radioDial) {
      const f = 0.86 + 0.14 * Math.sin(t * 5.3) * Math.sin(t * 0.7);
      ctx.radioDial.color.setRGB(f, f * 0.86, f * 0.58);
    }

    // ---- lighthouse switches on when the sky darkens ----
    const lh = ctx.lighthouse;
    if (lh) {
      const on = smoothstep(0.5, 0.76, cover);
      lh.lampMat.emissiveIntensity = lerp(0.35, 2.6, on);
      if (lh.halo) lh.halo.material.opacity = on * 0.85 * (0.9 + 0.1 * Math.sin(t * 6.0));
      if (lh.beamMat) {
        lh.beamMat.opacity = on * 0.42;
        lh.beam.rotation.set(0, t * 1.35, 0.04);
        lh.beam2.rotation.set(0, t * 1.35 + Math.PI, 0.04);
        lh.beam.visible = lh.beam2.visible = on > 0.01;
      }
    }

    // ---- rainbow appears when rain eases ----
    if (ctx.rainbowMat) {
      const op = smoothstep(0.42, 0.26, rain);
      ctx.rainbowMat.uniforms.uOpacity.value = op * 0.62;
      ctx.rainbowMesh.visible = op > 0.01;
    }

    // ---- mist drifting ----
    if (ctx.mist) {
      for (const m of ctx.mist) {
        const s = m.sprite;
        s.position.x = ((m.x0 + 6 + t * 0.28 * m.osc) % 24) - 6;
        s.position.y = m.y + Math.sin(t * 0.25 + m.phase) * 0.08;
        s.material.opacity = m.baseOp * (0.7 + 0.3 * Math.sin(t * 0.33 + m.phase)) * (0.8 + 0.35 * (rain - 0.5));
      }
    }

    // ---- distant boat drifting in the haze ----
    if (ctx.farBoat) {
      const period = 42;
      const p = ((t % period) + period) % period / period;
      const x = lerp(-5.2, 6.4, p);
      ctx.farBoat.position.x = x;
      ctx.farBoat.position.y = Math.sin(t * 1.2) * 0.015;
      ctx.farBoat.rotation.z = Math.sin(t * 0.9) * 0.03;
      ctx.farBoat.visible = x > -4.6 && x < 5.2;
    }

    // ---- trees sway with the wind ----
    if (ctx.swayTrees) {
      const wd = windDirAt(t);
      for (const tr of ctx.swayTrees) {
        const w = windAt(tr.x, tr.z, t);
        const g = clamp((w - 0.35) * 1.2, 0, 1);
        const ph = tr.phase;
        const sway = Math.sin(t * 1.6 + ph) * 0.018 + Math.sin(t * 3.1 + ph * 1.7) * 0.05 * w + Math.sin(t * 5.2 + ph) * 0.025 * g;
        tr.crown.rotation.z = -wd.x * sway * 1.2 + Math.sin(t * 1.2 + ph) * 0.008;
        tr.crown.rotation.x = wd.y * sway * 1.2;
        tr.crown.position.x = Math.sin(t * 2.2 + ph) * 0.01 * w;
      }
    }

    // ---- moored boats bob & react to passing wakes ----
    for (const k of ['A', 'B', 'C']) {
      const b = ctx.boats[k];
      const g = b.group;
      const wake = ctx.wakeAt ? ctx.wakeAt(b.home.x, b.home.z, t) : 0;
      const ph = b.bobPhase;
      const bob = Math.sin(t * 1.15 + ph) * 0.018 + Math.sin(t * 0.7 + ph * 2.1) * 0.008 + wake * 0.022;
      g.position.y = bob;
      g.rotation.order = 'YXZ';
      g.rotation.set(
        Math.sin(t * 0.9 + ph * 1.3) * 0.011 + wake * 0.02,
        b.home.ry,
        Math.sin(t * 1.2 + ph) * 0.016 + Math.sin(t * 0.6 + ph) * 0.006 + wake * 0.04
      );
    }

    // ---- buoys, float cluster ----
    if (ctx.buoys) {
      for (const b of ctx.buoys) {
        const wake = ctx.wakeAt ? ctx.wakeAt(b.x, b.z, t) : 0;
        const g = b.group;
        g.position.y = Math.sin(t * 1.5 + b.phase) * 0.035 + Math.sin(t * 2.3 + b.phase * 2) * 0.012 + wake * 0.07;
        g.rotation.x = Math.sin(t * 1.25 + b.phase) * 0.1 + wake * 0.22;
        g.rotation.z = Math.cos(t * 1.05 + b.phase * 1.4) * 0.1 + wake * 0.18;
        g.position.x = b.x + Math.sin(t * 0.4 + b.phase) * 0.04;
        g.position.z = b.z + Math.cos(t * 0.33 + b.phase) * 0.04;
      }
    }
    if (ctx.floatCluster) {
      const f = ctx.floatCluster;
      const wake = ctx.wakeAt ? ctx.wakeAt(f.x, f.z, t) : 0;
      f.group.position.y = Math.sin(t * 1.7 + 0.4) * 0.028 + wake * 0.05;
      f.group.rotation.z = Math.sin(t * 1.2) * 0.15 + wake * 0.2;
    }

    // ---- foam sources for water shader ----
    const wm = ctx.waterMat;
    if (wm && ctx.boats) {
      const arr = wm.uniforms.uFoam.value;
      let i = 0;
      const set = (x, z, r, s) => { if (i < arr.length) arr[i++].set(x, z, r, clamp(s, 0, 1)); };
      for (const k of ['A', 'B', 'C']) {
        const b = ctx.boats[k];
        set(b.home.x, b.home.z, 0.62, 0.5 + 0.12 * Math.sin(t * 1.8 + b.bobPhase));
      }
      const bd = ctx.boats.D;
      const ds = ctx.boatDState;
      set(ds.pos.x, ds.pos.z, 0.68 + (ds.moving ? 0.15 * clamp(ds.speed, 0, 1.5) : 0), ds.moving ? 0.55 + 0.35 * clamp(ds.speed / 1.5, 0, 1) : 0.45 + 0.1 * Math.sin(t * 1.8));
      set(0.4, -9.45, 0.78, 0.72 + 0.18 * Math.sin(t * 1.6));
      set(11.35, 4.0, 0.55, 0.65 + 0.15 * Math.sin(t * 1.9 + 1.0));
      set(6.55, -1.35, 0.3, 0.3);
      set(4.25, -5.25, 0.28, 0.3);
      set(7.9, 4.0, 0.55, 0.5 + 0.25 * Math.sin(t * 1.5 + 0.4));
      set(9.7, 2.7, 0.55, 0.45 + 0.2 * Math.sin(t * 1.7 + 2.0));
      wm.uniforms.uFoamCount.value = i;

      // tetrapod subtle bob in the swell
      if (ctx.tetrapods) {
        for (const tp of ctx.tetrapods) {
          tp.group.position.y = tp.baseY + Math.sin(t * 1.4 + tp.phase) * 0.012;
        }
      }
    }

    // ---- generic updaters (props cloth, wind sock, flags...) ----
    if (ctx.updaters) for (const fn of ctx.updaters) fn(t, env, camera);
    // ---- dynamic entities (fish, gulls, cat, boat D, drips) ----
    if (ctx.extraUpdaters) for (const fn of ctx.extraUpdaters) fn(t, camera, env);
  }
}
