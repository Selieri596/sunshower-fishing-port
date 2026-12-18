// Hand-painted surface textures: concrete, stone, roofs, wood, grass and netting.
import { canvasTex, FONT, mulberry32, TAU } from './core.js';

function fillGrad(ctx, x0, y0, x1, y1, stops, fill = true) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  ctx.fillStyle = g;
  if (fill) {
    const bw = Math.abs(x1 - x0) || ctx.canvas.width;
    const bh = Math.abs(y1 - y0) || ctx.canvas.height;
    ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), bw, bh);
  }
  return g;
}
function ellipse(ctx, x, y, rx, ry, color, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.restore();
}

// ------------------------------------------------------------------ concrete
export function texConcreteTop(seed = 5) {
  return canvasTex(1024, 1024, (ctx, w, h) => {
    const rng = mulberry32(seed);
    fillGrad(ctx, 0, 0, w, h, [[0, '#e4e9df'], [0.42, '#dce4db'], [0.72, '#e3e8df'], [1, '#d6dfd7']]);
    for (let i = 0; i < 46; i++) {
      const x = rng() * w, y = rng() * h, r = 30 + rng() * 150;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const dark = rng() > 0.42;
      g.addColorStop(0, dark ? 'rgba(112,146,142,0.09)' : 'rgba(255,255,244,0.11)');
      g.addColorStop(1, 'rgba(180,200,190,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 10; i++) {
      const x = rng() * w, y = rng() * h, rx = 45 + rng() * 95, ry = 25 + rng() * 55;
      const g = ctx.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
      g.addColorStop(0, 'rgba(76,118,122,0.15)');
      g.addColorStop(0.62, 'rgba(96,138,137,0.075)');
      g.addColorStop(1, 'rgba(120,160,155,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, TAU); ctx.fill(); ctx.restore();
    }
    for (let i = 0; i < 5600; i++) {
      const x = rng() * w, y = rng() * h, r = 0.4 + rng() * 1.8;
      ctx.fillStyle = rng() > 0.48 ? `rgba(255,255,245,${0.05 + rng() * 0.13})` : `rgba(68,98,99,${0.035 + rng() * 0.1})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    for (const x of [0, w / 2, w]) {
      ctx.strokeStyle = 'rgba(69,100,100,0.34)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,248,0.42)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 4, 0); ctx.lineTo(x + 4, h); ctx.stroke();
      for (let y = 24; y < h; y += 66 + rng() * 20) ellipse(ctx, x + 3, y, 3 + rng() * 3, 2 + rng() * 2, '#809b97', 0.42);
    }
    for (const y of [0, h / 2, h]) {
      ctx.strokeStyle = 'rgba(69,100,100,0.32)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,248,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y + 4); ctx.lineTo(w, y + 4); ctx.stroke();
    }
    for (let k = 0; k < 6; k++) {
      let x = rng() * w, y = rng() * h;
      ctx.strokeStyle = `rgba(68,95,96,${0.14 + rng() * 0.12})`; ctx.lineWidth = 1 + rng() * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let i = 0; i < 12; i++) { x += (rng() - 0.5) * 34; y += 10 + rng() * 24; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    for (let k = 0; k < 5; k++) {
      const x = rng() * w, y = rng() * h;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rng() * TAU);
      ctx.fillStyle = 'rgba(244,231,190,0.10)';
      ctx.beginPath(); ctx.roundRect(-55, -12, 110, 24, 10); ctx.fill(); ctx.restore();
    }
    for (let i = 0; i < 90; i++) {
      const which = (rng() * 4) | 0;
      const x = which < 2 ? (which === 0 ? 0 : w / 2) + (rng() - 0.5) * 16 : rng() * w;
      const y = which < 2 ? rng() * h : (which === 2 ? 0 : h / 2) + (rng() - 0.5) * 14;
      ellipse(ctx, x, y, 2 + rng() * 6, 1 + rng() * 3, '#7e9c77', 0.16 + rng() * 0.18);
    }
  }, { wrap: true, aniso: 8, name: 'concrete-top' });
}

export function texQuayWall(seed = 4) {
  return canvasTex(1024, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    fillGrad(ctx, 0, 0, 0, h, [[0, '#e1e5db'], [0.28, '#cfd8d0'], [0.45, '#a9b9b3'], [0.62, '#7d9d9a'], [1, '#4c787b']]);
    const rows = 5, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      const cols = 7;
      const cw = w / cols;
      const off = (r % 2) * cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x0 = c * cw + off;
        const tone = 190 + (rng() * 24 | 0);
        ctx.fillStyle = `rgba(${tone},${tone + 7},${tone + 3},0.18)`;
        ctx.fillRect(x0 + 2, y0 + 2, cw - 4, rh - 4);
        for (let k = 0; k < 5; k++) ellipse(ctx, x0 + rng() * cw, y0 + rng() * rh, 10 + rng() * 35, 3 + rng() * 10,
          rng() > 0.45 ? '#f7f6e9' : '#596f6c', 0.06 + rng() * 0.08);
        ctx.strokeStyle = 'rgba(63,90,90,0.35)'; ctx.lineWidth = 2.4;
        ctx.strokeRect(x0 + 1, y0 + 1, cw - 2, rh - 2);
        ctx.strokeStyle = 'rgba(255,255,246,0.3)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x0 + 4, y0 + 4); ctx.lineTo(x0 + cw - 4, y0 + 4); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(50,77,79,0.35)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(w, y0); ctx.stroke();
    }
    const wl = h * 0.44;
    const damp = ctx.createLinearGradient(0, wl - 50, 0, h);
    damp.addColorStop(0, 'rgba(39,97,99,0)');
    damp.addColorStop(0.18, 'rgba(34,86,89,0.34)');
    damp.addColorStop(0.48, 'rgba(20,65,70,0.55)');
    damp.addColorStop(1, 'rgba(15,52,58,0.74)');
    ctx.fillStyle = damp; ctx.fillRect(0, wl - 50, w, h - wl + 50);
    for (let i = 0; i < 5; i++) {
      const yy = wl + i * 13 + (rng() - 0.5) * 9;
      ctx.strokeStyle = `rgba(22,65,68,${0.24 - i * 0.025})`; ctx.lineWidth = 3 + i * 1.3;
      ctx.beginPath(); ctx.moveTo(0, yy);
      for (let x = 0; x <= w; x += 24) ctx.lineTo(x, yy + Math.sin(x * 0.021 + i * 1.3) * 5 + (rng() - 0.5) * 3);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const x = rng() * w, top = 6 + rng() * 80, len = 45 + rng() * 150;
      const g = ctx.createLinearGradient(0, top, 0, top + len);
      g.addColorStop(0, 'rgba(151,89,54,0.36)'); g.addColorStop(1, 'rgba(151,89,54,0)');
      ctx.fillStyle = g; ctx.fillRect(x, top, 3 + rng() * 8, len);
    }
    for (let i = 0; i < 260; i++) {
      const y = wl - 8 + rng() * (h - wl + 8), x = rng() * w;
      const rr = 1.2 + rng() * 4.2;
      ellipse(ctx, x, y, rr, rr * (0.6 + rng() * 0.5), rng() > 0.35 ? '#e8ecdf' : '#c3cec1', 0.25 + rng() * 0.45);
      if (rng() > 0.45) ellipse(ctx, x - rr * 0.2, y - rr * 0.2, rr * 0.35, rr * 0.3, '#55706e', 0.38);
    }
    for (let i = 0; i < 28; i++) {
      const x = rng() * w, y = wl + rng() * (h - wl);
      ellipse(ctx, x, y, 8 + rng() * 22, 2 + rng() * 6, rng() > 0.5 ? '#3e7a70' : '#73944e', 0.15 + rng() * 0.18);
    }
    for (let i = 0; i < 700; i++) ellipse(ctx, rng() * w, rng() * h, 0.5 + rng() * 1.4, 0.5 + rng() * 1.4, '#f7f8e9', 0.06 + rng() * 0.12);
    for (let i = 0; i < 22; i++) {
      const x = rng() * w;
      ctx.strokeStyle = 'rgba(218,232,220,0.11)'; ctx.lineWidth = 1 + rng() * 2;
      ctx.beginPath(); ctx.moveTo(x, rng() * 80); ctx.lineTo(x + (rng() - 0.5) * 6, 130 + rng() * 160); ctx.stroke();
    }
  }, { wrap: true, aniso: 8, name: 'quay-wall' });
}

export function texGrass(seed = 11) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    fillGrad(ctx, 0, 0, w, h, [[0, '#86bf6d'], [0.48, '#76b667'], [1, '#69aa61']]);
    for (let i = 0; i < 240; i++) ellipse(ctx, rng() * w, rng() * h, 8 + rng() * 34, 5 + rng() * 22, rng() > 0.48 ? '#a6d687' : '#4e9960', 0.10 + rng() * 0.15);
    for (let i = 0; i < 800; i++) {
      const x = rng() * w, y = rng() * h, len = 3 + rng() * 9;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(191,225,133,0.34)' : 'rgba(54,124,80,0.3)';
      ctx.lineWidth = 1 + rng() * 1.1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 5, y - len); ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const x = rng() * w, y = rng() * h;
      ellipse(ctx, x, y, 1.5 + rng() * 2.2, 1.5 + rng() * 2, rng() > 0.4 ? '#fff4c9' : '#f5c7ca', 0.82);
    }
    for (let i = 0; i < 20; i++) ellipse(ctx, rng() * w, rng() * h, 12 + rng() * 30, 2 + rng() * 5, '#4a8c58', 0.12);
  }, { wrap: true, aniso: 4, name: 'grass' });
}

export function texSand(seed = 13) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    fillGrad(ctx, 0, 0, w, h, [[0, '#d9d4b8'], [0.4, '#c9c7a8'], [0.7, '#bdc5aa'], [1, '#aebca6']]);
    for (let i = 0; i < 70; i++) ellipse(ctx, rng() * w, rng() * h, 10 + rng() * 42, 4 + rng() * 18, rng() > 0.5 ? '#eee7c9' : '#8ca39a', 0.1 + rng() * 0.14);
    for (let i = 0; i < 30; i++) {
      const y = rng() * h;
      ctx.strokeStyle = 'rgba(116,134,119,0.18)'; ctx.lineWidth = 1 + rng() * 2.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 18) ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 5);
      ctx.stroke();
    }
    for (let i = 0; i < 850; i++) ellipse(ctx, rng() * w, rng() * h, 0.8 + rng() * 2, 0.8 + rng() * 1.6, rng() > 0.45 ? '#f3eed8' : '#6e8c8a', 0.22 + rng() * 0.3);
    for (let i = 0; i < 22; i++) {
      const x = rng() * w, y = rng() * h, rr = 3 + rng() * 9;
      ellipse(ctx, x, y, rr, rr * 0.6, rng() > 0.4 ? '#8da6a0' : '#e8e0c4', 0.55);
      ellipse(ctx, x - rr * 0.25, y - rr * 0.18, rr * 0.45, rr * 0.3, '#fff6dc', 0.35);
    }
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = 'rgba(232,251,235,0.13)'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 10) ctx.lineTo(x, h * 0.25 + k * 100 + Math.sin(x * 0.028 + k * 1.8) * 24 + Math.sin(x * 0.07 + k) * 8);
      ctx.stroke();
    }
  }, { wrap: true, name: 'seabed-sand' });
}

export function texEarth(seed = 19) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    fillGrad(ctx, 0, 0, w, h, [[0, '#9c8b69'], [0.28, '#8d8064'], [0.55, '#a08e6c'], [0.82, '#746b58'], [1, '#59645e']]);
    for (let i = 0; i < 24; i++) {
      const y = rng() * h;
      ctx.strokeStyle = `rgba(${rng() > 0.5 ? '62,54,42' : '222,204,165'},${0.14 + rng() * 0.22})`;
      ctx.lineWidth = 2 + rng() * 6;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 26) ctx.lineTo(x, y + Math.sin(x * 0.018 + i) * (5 + rng() * 7));
      ctx.stroke();
    }
    for (let i = 0; i < 30; i++) {
      const x = rng() * w, y = rng() * h, r = 6 + rng() * 24;
      ctx.fillStyle = `rgba(${rng() > 0.5 ? '112,114,95' : '192,171,130'},${0.28 + rng() * 0.3})`;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU + rng() * 0.5, rr = r * (0.65 + rng() * 0.45);
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.7;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 600; i++) ellipse(ctx, rng() * w, rng() * h, 0.7 + rng() * 2, 0.7 + rng() * 2, '#4e4a3f', 0.12 + rng() * 0.2);
    for (let i = 0; i < 34; i++) ellipse(ctx, rng() * w, rng() * 70, 12 + rng() * 32, 3 + rng() * 8, '#748d51', 0.25 + rng() * 0.3);
  }, { wrap: true, name: 'earth' });
}

export function texHazard(seed = 23) {
  return canvasTex(256, 64, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = '#f2c63c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#263a3d';
    for (let x = -h; x < w + h; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 32, 0); ctx.lineTo(x + 32 + h, h); ctx.lineTo(x + h, h); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 46; i++) {
      const x = rng() * w, y = rng() * h, rw = 2 + rng() * 15, rh = 1 + rng() * 5;
      ellipse(ctx, x, y, rw, rh, rng() > 0.35 ? '#d6d8c6' : '#6f7770', 0.15 + rng() * 0.35);
    }
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = 'rgba(38,57,59,0.32)'; ctx.lineWidth = 1 + rng() * 1.3;
      ctx.beginPath(); const y = rng() * h; ctx.moveTo(rng() * w, y); ctx.lineTo(rng() * w, y + (rng() - 0.5) * 8); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(247,236,190,0.09)'; ctx.fillRect(0, 0, w, h * 0.4);
    ctx.fillStyle = 'rgba(236,235,217,0.55)';
    for (let x = 0; x < w; x += 11 + rng() * 18) ctx.fillRect(x, h - 2 - rng() * 4, 5 + rng() * 11, 5);
  }, { wrap: true, name: 'hazard' });
}

// ------------------------------------------------------------------ roofs & walls
export function texCorrugated(base = '#607f84', rust = 0.45, seed = 27, seam = true) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const step = 16;
    for (let x = 0; x < w; x += step) {
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, 'rgba(25,45,52,0.26)');
      g.addColorStop(0.28, 'rgba(255,255,244,0.17)');
      g.addColorStop(0.62, 'rgba(240,250,237,0.05)');
      g.addColorStop(1, 'rgba(25,45,52,0.3)');
      ctx.fillStyle = g; ctx.fillRect(x, 0, step, h);
    }
    for (let i = 0; i < 28; i++) {
      const x = rng() * w, y = rng() * h * 0.7, len = 40 + rng() * 220;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, rng() > 0.5 ? 'rgba(232,238,216,0.16)' : 'rgba(40,66,69,0.18)');
      g.addColorStop(1, 'rgba(60,80,75,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 2 + rng() * 7, len);
    }
    if (seam) {
      for (const yy of [0, h * 0.5, h]) {
        ctx.fillStyle = 'rgba(32,55,61,0.34)'; ctx.fillRect(0, yy - 2, w, 5);
        ctx.fillStyle = 'rgba(245,249,235,0.22)'; ctx.fillRect(0, yy + 3, w, 2);
      }
    }
    const patches = [[54, 36, 46], [410, 250, 38], [300, 480, 52], [120, 468, 28], [478, 70, 26], [250, 12, 30]];
    for (const [x, y, rr] of patches) {
      const strength = 0.28 + rust * 0.58;
      const g = ctx.createRadialGradient(x, y, 2, x, y, rr);
      g.addColorStop(0, `rgba(156,88,51,${strength})`);
      g.addColorStop(0.45, `rgba(171,105,62,${strength * 0.65})`);
      g.addColorStop(0.82, `rgba(123,145,112,${strength * 0.26})`);
      g.addColorStop(1, 'rgba(100,130,110,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * (0.7 + rng() * 0.6), rng(), 0, TAU); ctx.fill();
      for (let k = 0; k < 9; k++) ellipse(ctx, x + (rng() - 0.5) * rr * 1.3, y + (rng() - 0.3) * rr, 2 + rng() * 6, 1 + rng() * 3, '#8f5b3c', strength * 0.75);
    }
    for (let i = 0; i < 90; i++) ellipse(ctx, rng() * w, rng() * h, 1 + rng() * 4, 0.8 + rng() * 2.6, rng() > 0.55 ? '#8ca373' : '#e0e8d2', 0.11 + rng() * 0.18);
  }, { wrap: true, name: 'corrugated' });
}

export function texRoofTiles(seed = 31, base = '#55777b') {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    fillGrad(ctx, 0, 0, w, h, [[0, base], [0.45, '#5d7d80'], [0.8, '#496c72'], [1, '#416167']]);
    const rows = 9, cols = 8, rh = h / rows, cw = w / cols;
    for (let r = rows; r >= -1; r--) {
      const y = r * rh;
      const off = (r % 2) * cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + off;
        const tone = rng() * 16 - 8;
        fillGrad(ctx, x, y, x, y + rh, [[0, `rgba(${114 + tone},${143 + tone},${140 + tone},0.92)`], [0.58, `rgba(${79 + tone},${112 + tone},${117 + tone},0.95)`], [1, '#395c64']], false);
        ctx.beginPath();
        ctx.moveTo(x + 2, y);
        ctx.lineTo(x + cw - 2, y);
        ctx.lineTo(x + cw - 2, y + rh * 0.68);
        ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.16, x + 2, y + rh * 0.68);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(227,238,222,0.5)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x + 4, y + 3); ctx.lineTo(x + cw - 4, y + 3); ctx.stroke();
        ctx.strokeStyle = 'rgba(34,65,71,0.55)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x + cw * 0.5, y + 4); ctx.lineTo(x + cw * 0.5, y + rh * 0.92); ctx.stroke();
        ctx.strokeStyle = 'rgba(189,216,203,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + cw * 0.5 - 4, y + 7); ctx.lineTo(x + cw * 0.5 - 4, y + rh * 0.8); ctx.stroke();
        ctx.strokeStyle = 'rgba(24,50,56,0.58)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 2, y + rh * 0.72); ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.14, x + cw - 2, y + rh * 0.72); ctx.stroke();
        if (rng() > 0.72) ellipse(ctx, x + cw * (0.2 + rng() * 0.6), y + rh * (0.2 + rng() * 0.5), 4 + rng() * 12, 2 + rng() * 4, rng() > 0.5 ? '#8ca373' : '#d8d0a9', 0.16 + rng() * 0.14);
      }
    }
    for (let i = 0; i < 70; i++) ellipse(ctx, rng() * w, rng() * h, 1 + rng() * 3, 1 + rng() * 2, '#e5ebd5', 0.08 + rng() * 0.18);
  }, { wrap: true, aniso: 8, name: 'roof-tiles' });
}

export function texPlaster(tint = '#eceadb', streak = 0.6, seed = 37) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) ellipse(ctx, rng() * w, rng() * h, 12 + rng() * 82, 8 + rng() * 40, rng() > 0.5 ? '#fffdf0' : '#a8b2a2', 0.05 + rng() * 0.08);
    for (let i = 0; i < 12 + streak * 26; i++) {
      const x = rng() * w, y = rng() * h * 0.6, len = 60 + rng() * 250;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, `rgba(94,110,93,${0.10 + rng() * 0.12})`); g.addColorStop(1, 'rgba(94,110,93,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 1 + rng() * 5, len);
    }
    for (let i = 0; i < 380; i++) ellipse(ctx, rng() * w, rng() * h, 0.5 + rng() * 1.8, 0.5 + rng() * 1.3, '#6e7d70', 0.08 + rng() * 0.12);
    for (let k = 0; k < 3; k++) {
      let x = rng() * w, y = rng() * h;
      ctx.strokeStyle = 'rgba(95,104,88,0.22)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let i = 0; i < 8; i++) { x += (rng() - 0.5) * 22; y += 8 + rng() * 20; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    const g = ctx.createLinearGradient(0, h * 0.72, 0, h);
    g.addColorStop(0, 'rgba(86,126,106,0)'); g.addColorStop(1, 'rgba(86,126,106,0.24)');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.7, w, h * 0.3);
  }, { wrap: true, name: 'plaster' });
}

export function texWoodPlanks(seed = 43, tone = '#b18b60', dark = '#7c6041') {
  return canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = tone; ctx.fillRect(0, 0, w, h);
    const boards = 6, bh = h / boards;
    for (let b = 0; b < boards; b++) {
      const y = b * bh;
      const shade = (rng() - 0.5) * 30;
      ctx.fillStyle = `rgba(${shade > 0 ? '255,244,207' : '54,38,25'},${Math.abs(shade) / 190})`;
      ctx.fillRect(0, y, w, bh);
      for (let k = 0; k < 18; k++) {
        const yy = y + 4 + rng() * (bh - 8);
        ctx.strokeStyle = rng() > 0.5 ? 'rgba(232,210,167,0.2)' : 'rgba(70,48,31,0.24)';
        ctx.lineWidth = 0.8 + rng() * 1.6;
        ctx.beginPath(); ctx.moveTo(0, yy);
        for (let x = 30; x <= w; x += 30) ctx.lineTo(x, yy + Math.sin(x * 0.025 + k) * 2.5 + (rng() - 0.5) * 2);
        ctx.stroke();
      }
      for (let k = 0; k < 2; k++) {
        const x = rng() * w, yy = y + bh * (0.25 + rng() * 0.5);
        for (let rr = 9; rr > 0; rr -= 2.5) {
          ctx.strokeStyle = `rgba(77,52,31,${0.18 + (9 - rr) * 0.03})`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(x, yy, rr, rr * 1.8, 0.15, 0, TAU); ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(41,35,28,0.5)'; ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = 'rgba(242,224,184,0.32)'; ctx.fillRect(0, y + 3, w, 1.5);
      for (let k = 0; k < 4; k++) ellipse(ctx, rng() * w, y + rng() * bh, 10 + rng() * 25, 3 + rng() * 7, rng() > 0.5 ? '#97b2a6' : dark, 0.11 + rng() * 0.12);
      for (const x of [40, 250, 466]) ellipse(ctx, x, y + bh * 0.28, 2.5, 2.5, '#3c3e3a', 0.68);
    }
  }, { wrap: true, aniso: 4, name: 'wood' });
}

export function texNet(seed = 47) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let i = -h; i < w + h; i += 23) {
      ctx.strokeStyle = 'rgba(225,221,184,0.84)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.strokeStyle = 'rgba(47,84,82,0.78)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - h, h); ctx.stroke();
    }
    for (let i = 0; i < 130; i++) ellipse(ctx, rng() * w, rng() * h, 2.2, 2.2, rng() > 0.45 ? '#f0e9c4' : '#3f6461', 0.85);
    for (let i = 0; i < 12; i++) ellipse(ctx, rng() * w, rng() * h, 4 + rng() * 9, 2 + rng() * 5, '#8b8a5e', 0.24);
  }, { wrap: true, name: 'fishing-net' });
}
