// Soft atmospheric sprites: caustics, foam, clouds and a moving cloud shadow.
import { canvasTex, mulberry32, TAU } from './core.js';

function ellipse(ctx, x, y, rx, ry, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.restore();
}

export function texCaustic(seed = 127) {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const rng = mulberry32(seed);
    ctx.lineCap = 'round';
    for (let k = 0; k < 28; k++) {
      ctx.strokeStyle = `rgba(238,253,239,${0.08 + rng() * 0.14})`;
      ctx.lineWidth = 1 + rng() * 2.6;
      const y0 = rng() * h;
      for (const ox of [-w, 0, w]) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const yy = y0 + Math.sin(x * 0.023 + k * 0.8) * 24 + Math.sin(x * 0.071 + k * 2.1) * 11;
          x === 0 ? ctx.moveTo(x + ox, yy) : ctx.lineTo(x + ox, yy);
        }
        ctx.stroke();
      }
    }
    for (let i = 0; i < 24; i++) {
      const x = rng() * w, y = rng() * h, r = 18 + rng() * 46;
      ctx.strokeStyle = `rgba(223,250,238,${0.07 + rng() * 0.13})`; ctx.lineWidth = 2 + rng() * 2;
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, rng(), 0, TAU); ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const x = rng() * w, y = rng() * h;
      ctx.strokeStyle = 'rgba(242,255,240,0.23)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) ctx.lineTo(x + Math.cos(k * 1.25 + i) * (14 + k * 7), y + Math.sin(k * 1.25 + i) * (15 + k * 7));
      ctx.stroke();
    }
  }, { wrap: true, name: 'caustics' });
}

export function texFoam(seed = 131) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 52; i++) {
      const a = rng() * TAU, rr = 35 + rng() * 62;
      const x = w / 2 + Math.cos(a) * rr, y = h / 2 + Math.sin(a) * rr * 0.55;
      const r = 10 + rng() * 29;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,247,0.95)'); g.addColorStop(0.5, 'rgba(247,254,247,0.62)'); g.addColorStop(1, 'rgba(237,252,247,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      const x = 38 + rng() * (w - 76), y = 56 + rng() * (h - 112);
      ellipse(ctx, x, y, 3 + rng() * 11, 2 + rng() * 6, '#fffdf2', 0.45 + rng() * 0.4);
    }
  }, { name: 'foam' });
}

export function texCloud(seed = 137) {
  return canvasTex(512, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      const x = 70 + rng() * (w - 140), y = 100 + (rng() - 0.5) * 80, rx = 38 + rng() * 80, ry = 12 + rng() * 28;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, `rgba(255,255,249,${0.1 + rng() * 0.18})`); g.addColorStop(0.55, 'rgba(238,249,245,0.12)'); g.addColorStop(1, 'rgba(220,242,243,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, TAU); ctx.fill(); ctx.restore();
    }
  }, { name: 'cloud' });
}

export function texShadow() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.48)'); g.addColorStop(0.82, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.523 + 0.3, x = 128 + Math.cos(a) * 48, y = 128 + Math.sin(a * 1.17) * 38;
      const gg = ctx.createRadialGradient(x, y, 0, x, y, 64);
      gg.addColorStop(0, 'rgba(255,255,255,0.24)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, 64, 0, TAU); ctx.fill();
    }
  }, { name: 'cloud-shadow' });
}
