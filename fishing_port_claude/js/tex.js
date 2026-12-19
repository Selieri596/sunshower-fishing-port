// Procedural canvas textures for the diorama. Everything is generated at runtime.
import * as THREE from 'three';
import { canvasTex, mulberry32, clamp } from './core.js';

const _cache = new Map();
function cached(key, fn) {
  if (!_cache.has(key)) _cache.set(key, fn());
  return _cache.get(key);
}
const CN = '"Microsoft YaHei","SimHei","Yu Gothic","Noto Sans SC",sans-serif';
const JP = '"Yu Mincho","SimSun","MS Mincho","KaiTi",serif';

function speckle(ctx, w, h, rng, n, colors, rMin = 0.5, rMax = 2) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[(rng() * colors.length) | 0];
    const r = rMin + rng() * (rMax - rMin);
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
function blotches(ctx, w, h, rng, n, colors, rMin, rMax, alpha = 0.12) {
  for (let i = 0; i < n; i++) {
    const x = rng() * w, y = rng() * h, r = rMin + rng() * (rMax - rMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = colors[(rng() * colors.length) | 0];
    g.addColorStop(0, c + Math.floor(alpha * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, c + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// ---------------- concrete quay top (world 24x24 units) ----------------
export function texConcreteTop() {
  return cached('concreteTop', () => canvasTex(1024, 1024, (ctx, w, h) => {
    const rng = mulberry32(11);
    ctx.fillStyle = '#dcded5'; ctx.fillRect(0, 0, w, h);
    // mottled wet/dry patches
    blotches(ctx, w, h, rng, 90, ['#c8d2cb', '#e9eae0', '#b9c9c4', '#f3f3ea', '#a9bfbc'], 30, 150, 0.18);
    blotches(ctx, w, h, rng, 35, ['#9db4b2', '#8fa9aa', '#b6cac8'], 8, 46, 0.12);
    // fine grain
    speckle(ctx, w, h, rng, 5000, ['#bcc8c4', '#e6ebe8', '#a8b8b5', '#f3f6f4'], 0.4, 1.4);
    // expansion joints: spacing 170.67 px (=4 world units)
    ctx.strokeStyle = 'rgba(105,128,128,0.55)'; ctx.lineWidth = 3;
    for (let i = 0; i <= 6; i++) {
      const p = Math.round(i * w / 6) + 0.5;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(240,246,244,0.5)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const p = Math.round(i * w / 6) + 2.5;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
    // hairline cracks
    ctx.strokeStyle = 'rgba(90,112,112,0.45)'; ctx.lineWidth = 1.2;
    for (let k = 0; k < 14; k++) {
      let x = rng() * w, y = rng() * h;
      ctx.beginPath(); ctx.moveTo(x, y);
      const n = 4 + (rng() * 6 | 0);
      for (let j = 0; j < n; j++) { x += (rng() - 0.5) * 60; y += (rng() - 0.3) * 45; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // drain / dark scuffs
    for (let k = 0; k < 10; k++) {
      ctx.fillStyle = 'rgba(120,140,140,0.16)';
      ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 30 + rng() * 60, 6 + rng() * 12, rng() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }));
}

// ---------------- quay wall inner face (u: length, v: bottom->top of 3.1 tall wall) ----------------
export function texQuayWall() {
  return cached('quayWall', () => canvasTex(1024, 512, (ctx, w, h) => {
    const rng = mulberry32(23);
    // v=0 at bottom (y=-1.7), top (v=1) y=1.4. waterline at v=(0+1.7)/3.1=0.548
    ctx.fillStyle = '#cdd5d1'; ctx.fillRect(0, 0, w, h);
    // stacked blocks: 4 rows
    const rows = 4, bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 92;
      for (let c = -1; c < 7; c++) {
        const x = c * 184 + off, y = h - (r + 1) * bh;
        const tint = 195 + ((rng() * 26) | 0);
        ctx.fillStyle = `rgb(${tint},${tint + 6},${tint + 3})`;
        ctx.fillRect(x + 2, y + 2, 180, bh - 4);
        ctx.strokeStyle = 'rgba(92,114,114,0.7)'; ctx.lineWidth = 3;
        ctx.strokeRect(x + 0.5, y + 0.5, 184, bh);
      }
    }
    blotches(ctx, w, h, rng, 60, ['#b9c6c2', '#e2e7e4', '#9fb3b1'], 14, 70, 0.18);
    speckle(ctx, w, h, rng, 2600, ['#b6c2be', '#e8edea', '#93a7a5'], 0.4, 1.5);

    // ---- tide & algae staining (y=0 is at py = h*(1-0.548)=231) ----
    const wl = h * (1 - 0.548);
    // below waterline: deep algae green-teal tint
    let g = ctx.createLinearGradient(0, wl, 0, h);
    g.addColorStop(0, 'rgba(56,104,100,0.55)');
    g.addColorStop(0.35, 'rgba(44,92,92,0.72)');
    g.addColorStop(1, 'rgba(32,74,80,0.85)');
    ctx.fillStyle = g; ctx.fillRect(0, wl, w, h - wl);
    // tide band just above waterline
    g = ctx.createLinearGradient(0, wl - 72, 0, wl + 6);
    g.addColorStop(0, 'rgba(70,112,106,0)');
    g.addColorStop(0.55, 'rgba(70,112,106,0.42)');
    g.addColorStop(1, 'rgba(48,92,92,0.62)');
    ctx.fillStyle = g; ctx.fillRect(0, wl - 72, w, 80);
    // old higher tide lines
    for (const [yy, a, lw] of [[wl - 92, 0.22, 5], [wl - 118, 0.14, 3], [wl - 146, 0.09, 2]]) {
      ctx.fillStyle = `rgba(74,112,108,${a})`;
      ctx.beginPath(); ctx.moveTo(0, yy);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, yy + Math.sin(x * 0.02 + yy) * 3 + (rng() - 0.5) * 4);
      ctx.lineTo(w, yy + lw); ctx.lineTo(0, yy + lw); ctx.fill();
    }
    // vertical seeping streaks from top
    for (let i = 0; i < 46; i++) {
      const x = rng() * w, len = 30 + rng() * 150, y0 = rng() * 80;
      const sg = ctx.createLinearGradient(0, y0, 0, y0 + len);
      sg.addColorStop(0, 'rgba(92,116,110,0.34)'); sg.addColorStop(1, 'rgba(92,116,110,0)');
      ctx.fillStyle = sg; ctx.fillRect(x, y0, 2 + rng() * 4, len);
    }
    // barnacle & oyster dots near waterline
    const bandTop = wl - 34, bandBot = wl + 60;
    for (let i = 0; i < 420; i++) {
      const x = rng() * w, y = bandTop + rng() * (bandBot - bandTop);
      const r = 1.2 + rng() * 2.6;
      ctx.fillStyle = ['#e8ebe2', '#f2f3ea', '#cfd6cc', '#aebbb4', '#d9d2bd'][(rng() * 5) | 0];
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(70,90,86,0.6)';
      ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    // wet gloss streaks
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = 'rgba(235,245,244,0.10)';
      ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 3, 40 + rng() * 120);
    }
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- outer base wall: concrete cross-section ----------------
export function texBaseWall() {
  return cached('baseWall', () => canvasTex(1024, 256, (ctx, w, h) => {
    const rng = mulberry32(31);
    ctx.fillStyle = '#bcc7c3'; ctx.fillRect(0, 0, w, h);
    const rows = 5, bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 70;
      for (let c = -1; c < 9; c++) {
        const x = c * 140 + off, y = r * bh;
        const tint = 172 + ((rng() * 28) | 0);
        ctx.fillStyle = `rgb(${tint},${tint + 7},${tint + 4})`;
        ctx.fillRect(x + 2, y + 2, 136, bh - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + 4, y + 4, 132, 3);
        ctx.fillStyle = 'rgba(40,60,62,0.18)'; ctx.fillRect(x + 4, y + bh - 8, 132, 4);
        ctx.strokeStyle = 'rgba(72,98,100,0.85)'; ctx.lineWidth = 3.5;
        ctx.strokeRect(x + 0.5, y + 0.5, 140, bh);
      }
    }
    blotches(ctx, w, h, rng, 40, ['#a9bab6', '#dde4e0', '#94aaa7'], 12, 60, 0.22);
    speckle(ctx, w, h, rng, 1200, ['#a8b8b4', '#e3e9e5', '#879c9a'], 0.4, 1.4);
    // lower damp band + seep streaks from top lip
    const g = ctx.createLinearGradient(0, h * 0.58, 0, h);
    g.addColorStop(0, 'rgba(80,122,118,0)'); g.addColorStop(1, 'rgba(66,108,108,0.55)');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.62, w, h * 0.38);
    for (let i = 0; i < 36; i++) {
      const x = rng() * w, len = 20 + rng() * 90;
      const sg = ctx.createLinearGradient(0, 0, 0, len);
      sg.addColorStop(0, 'rgba(88,116,112,0.32)'); sg.addColorStop(1, 'rgba(88,116,112,0)');
      ctx.fillStyle = sg; ctx.fillRect(x, 0, 2 + rng() * 3, len);
    }
    // top cap band
    ctx.fillStyle = 'rgba(240,245,242,0.75)'; ctx.fillRect(0, 0, w, 10);
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- corrugated metal ----------------
export function texCorrugated(base = [96, 130, 138], rust = 0.5, seed = 5) {
  return cached('corr' + base.join(',') + rust + seed, () => canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
      ctx.fillRect(x, 0, 16, h);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x + 2, 0, 4, h);
      ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(x + 10, 0, 4, h);
    }
    // horizontal sheet seams
    ctx.fillStyle = 'rgba(40,60,64,0.3)';
    for (let y = 64; y < h; y += 128) ctx.fillRect(0, y, w, 2);
    // rust streaks
    const nr = Math.floor(18 * rust);
    for (let i = 0; i < nr; i++) {
      const x = rng() * w, y = rng() * h * 0.6, len = 40 + rng() * 220;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, `rgba(150,84,48,${0.5 * rust + 0.2})`);
      g.addColorStop(1, 'rgba(150,84,48,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 4 + rng() * 10, len);
    }
    blotches(ctx, w, h, rng, 14, ['#8f5c40', '#b07a52', '#5e7f86'], 10, 50, 0.22 * rust + 0.08);
    // sun-bleach
    ctx.fillStyle = 'rgba(240,248,245,0.10)'; ctx.fillRect(0, 0, w, h * 0.4);
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- plaster wall ----------------
export function texPlaster(tint = [228, 228, 216], seed = 3, streak = 0.5) {
  return cached('plaster' + tint.join(',') + seed + streak, () => canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = `rgb(${tint[0]},${tint[1]},${tint[2]})`; ctx.fillRect(0, 0, w, h);
    blotches(ctx, w, h, rng, 40, ['#d9d6c6', '#f2efe2', '#c6cec6', '#b9c6c2'], 20, 90, 0.2);
    speckle(ctx, w, h, rng, 900, ['#c9c8b8', '#efece0', '#aab7b2'], 0.5, 1.8);
    for (let i = 0; i < 26 * streak + 6; i++) {
      const x = rng() * w, len = 40 + rng() * 200, y = rng() * h * 0.3;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, 'rgba(110,130,124,0.28)'); g.addColorStop(1, 'rgba(110,130,124,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 2 + rng() * 6, len);
    }
    // peeling bottom line
    ctx.fillStyle = 'rgba(120,136,130,0.25)'; ctx.fillRect(0, h - 14, w, 14);
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- wood planks ----------------
export function texWood(a = [176, 138, 94], b = [122, 92, 63], seed = 7, planks = 6) {
  return cached('wood' + a.join(',') + b.join(',') + seed + planks, () => canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = `rgb(${a[0]},${a[1]},${a[2]})`; ctx.fillRect(0, 0, w, h);
    const pw = w / planks;
    for (let i = 0; i < planks; i++) {
      const t = rng();
      ctx.fillStyle = `rgba(${b[0] * (0.55 + t * 0.4)},${b[1] * (0.55 + t * 0.4)},${b[2] * (0.55 + t * 0.4)},0.35)`;
      ctx.fillRect(i * pw, 0, pw, h);
      // grain lines
      ctx.strokeStyle = 'rgba(80,58,38,0.28)'; ctx.lineWidth = 1;
      for (let k = 0; k < 7; k++) {
        ctx.beginPath();
        const x = i * pw + rng() * pw;
        ctx.moveTo(x, 0);
        for (let y = 0; y <= h; y += 40) ctx.lineTo(x + Math.sin(y * 0.03 + k) * 4 + (rng() - 0.5) * 4, y);
        ctx.stroke();
      }
      // plank gap
      ctx.fillStyle = 'rgba(50,36,24,0.6)'; ctx.fillRect(i * pw, 0, 3, h);
      // nail dots
      ctx.fillStyle = 'rgba(50,44,40,0.75)';
      ctx.beginPath(); ctx.arc(i * pw + pw / 2, 18, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(i * pw + pw / 2, h - 18, 3, 0, 7); ctx.fill();
    }
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- seabed ----------------
export function texSeabed() {
  return cached('seabed', () => canvasTex(1024, 1024, (ctx, w, h) => {
    const rng = mulberry32(41);
    ctx.fillStyle = '#b9c4b6'; ctx.fillRect(0, 0, w, h);
    blotches(ctx, w, h, rng, 80, ['#a3b2a4', '#cdd5c6', '#94a99e', '#dfe3d2', '#8fa59c'], 30, 120, 0.3);
    // ripple sand lines
    ctx.strokeStyle = 'rgba(120,140,130,0.25)'; ctx.lineWidth = 3;
    for (let i = 0; i < 30; i++) {
      ctx.beginPath();
      const y0 = rng() * h;
      ctx.moveTo(0, y0);
      for (let x = 0; x <= w; x += 40) ctx.lineTo(x, y0 + Math.sin(x * 0.012 + i) * 10);
      ctx.stroke();
    }
    speckle(ctx, w, h, rng, 5200, ['#8e9f95', '#d6dccd', '#7f958d', '#c2c8b8', '#e8e9db'], 0.8, 2.8);
    // pebbles
    for (let i = 0; i < 220; i++) {
      const x = rng() * w, y = rng() * h, r = 2 + rng() * 5;
      ctx.fillStyle = ['#9aa8a0', '#b7beb0', '#7e9088', '#cdd2c4', '#a8b1a6'][(rng() * 5) | 0];
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, rng() * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
    }
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- grass ----------------
export function texGrass() {
  return cached('grass', () => canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(51);
    ctx.fillStyle = '#83bf6c'; ctx.fillRect(0, 0, w, h);
    blotches(ctx, w, h, rng, 60, ['#6aa85e', '#9ad07e', '#5c9c5a', '#b4dd90', '#76b46a'], 20, 80, 0.3);
    speckle(ctx, w, h, rng, 2800, ['#5f9f5c', '#a5d688', '#7fbd6d', '#4f8f55', '#c8e59e'], 0.6, 2.2);
    // tiny flowers
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = ['#fff6d8', '#ffe9a8', '#f7fbf2'][(rng() * 3) | 0];
      ctx.beginPath(); ctx.arc(rng() * w, rng() * h, 1.6 + rng() * 1.6, 0, 7); ctx.fill();
    }
  }, { wrap: THREE.RepeatWrapping }));
}

export function texEarth() {
  return cached('earth', () => canvasTex(512, 256, (ctx, w, h) => {
    const rng = mulberry32(57);
    ctx.fillStyle = '#9c8f7a'; ctx.fillRect(0, 0, w, h);
    blotches(ctx, w, h, rng, 40, ['#857967', '#b3a68d', '#776c5c', '#c2b69c', '#6b7b6d'], 14, 60, 0.35);
    speckle(ctx, w, h, rng, 1400, ['#7d7260', '#b9ad94', '#655b4d', '#cfc3a8'], 0.6, 2.4);
    // rock chunks
    for (let i = 0; i < 26; i++) {
      const x = rng() * w, y = rng() * h, r = 6 + rng() * 14;
      ctx.fillStyle = ['#8d918c', '#a3a49b', '#7b8382'][(rng() * 3) | 0];
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2;
        const rr = r * (0.7 + rng() * 0.5);
        if (k === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    }
    // grass line at top
    ctx.fillStyle = '#6fae62'; ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = 'rgba(70,120,70,0.5)';
    for (let x = 0; x < w; x += 12) ctx.fillRect(x, 14, 6, 4 + rng() * 8);
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- japanese roof tiles (kawara) ----------------
export function texRoofTiles(base = [78, 108, 122], seed = 9) {
  return cached('tiles' + base.join(',') + seed, () => canvasTex(512, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // shadow under row
      ctx.fillStyle = 'rgba(20,36,46,0.4)'; ctx.fillRect(0, y + rh - 8, w, 8);
      // vertical tile ridges
      for (let x = 0; x < w; x += 32) {
        const g = ctx.createLinearGradient(x, 0, x + 32, 0);
        g.addColorStop(0, 'rgba(16,30,40,0.42)');
        g.addColorStop(0.35, 'rgba(255,255,255,0.22)');
        g.addColorStop(0.6, 'rgba(140,170,180,0.15)');
        g.addColorStop(1, 'rgba(16,30,40,0.45)');
        ctx.fillStyle = g; ctx.fillRect(x, y, 32, rh);
      }
      ctx.fillStyle = 'rgba(235,245,245,0.22)'; ctx.fillRect(0, y + 6, w, 4);
    }
    blotches(ctx, w, h, rng, 24, ['#9aa8a2', '#b9a98a', '#d6ded9', '#4d6a72'], 20, 70, 0.2);
    for (let i = 0; i < 10; i++) {
      const x = rng() * w, len = 60 + rng() * 200;
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(150,104,68,0.35)'); g.addColorStop(1, 'rgba(150,104,68,0)');
      ctx.fillStyle = g; ctx.fillRect(x, rng() * h * 0.4, 3 + rng() * 5, len);
    }
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- hazard stripes (worn) ----------------
export function texHazard() {
  return cached('hazard', () => canvasTex(512, 64, (ctx, w, h) => {
    const rng = mulberry32(61);
    ctx.fillStyle = '#efc93f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#28343a';
    for (let x = -h; x < w + h; x += 56) {
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 28, h); ctx.lineTo(x + 28 + h, 0); ctx.lineTo(x + h, 0); ctx.closePath(); ctx.fill();
    }
    // wear: expose concrete
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(190,198,194,${0.35 + rng() * 0.4})`;
      ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 3 + rng() * 12, 2 + rng() * 5, rng() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 0, w, 10);
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- fishing net (alpha grid, transparent bg) ----------------
export function texNet(color = '#4c7f80', hole = 22) {
  return cached('net' + color + hole, () => canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = -h; i < w + h; i += hole) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
    // knots
    ctx.fillStyle = 'rgba(40,70,72,0.6)';
    for (let y = 0; y <= h; y += hole) for (let x = ((y / hole) % 2) * hole / 2; x <= w; x += hole) {
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
    }
  }, { wrap: THREE.RepeatWrapping, srgb: true }));
}

// ---------------- life ring stripes ----------------
export function texLifeRing() {
  return cached('lifeRing', () => canvasTex(256, 32, (ctx, w, h) => {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ee7a3a' : '#f4f2ea';
      ctx.fillRect(i * w / 4, 0, w / 4, h);
    }
    ctx.fillStyle = 'rgba(150,120,90,0.18)'; ctx.fillRect(0, h * 0.6, w, h * 0.4);
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- styrofoam fish crate side ----------------
export function texCrate() {
  return cached('crate', () => canvasTex(256, 128, (ctx, w, h) => {
    const rng = mulberry32(71);
    ctx.fillStyle = '#eef1ec'; ctx.fillRect(0, 0, w, h);
    // ribs
    for (let y = 14; y < h; y += 22) { ctx.fillStyle = 'rgba(170,185,182,0.5)'; ctx.fillRect(0, y, w, 4); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(0, y + 4, w, 2); }
    // faded blue stamp
    ctx.strokeStyle = 'rgba(60,110,150,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = 'rgba(60,110,150,0.5)'; ctx.font = `bold 30px ${CN}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('鮮魚', w / 2, h / 2 - 8);
    ctx.font = `bold 16px ${CN}`; ctx.fillText('太阳雨漁港', w / 2, h / 2 + 24);
    // grime
    blotches(ctx, w, h, rng, 8, ['#9fb0ad', '#c5cfc8'], 10, 40, 0.25);
  }));
}

// ---------------- blue plastic basket side ----------------
export function texBasket() {
  return cached('basket', () => canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#3f7fb5'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2c5f8e';
    for (let y = 8; y < h; y += 18) for (let x = 8; x < w; x += 22) ctx.fillRect(x, y, 12, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, 0, w, 12);
    ctx.strokeStyle = '#204a70'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(240,244,240,0.75)'; ctx.font = `bold 20px ${CN}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('大漁', w / 2, h / 2);
  }));
}

// ---------------- warehouse blackboard ----------------
export function texBlackboard() {
  return cached('blackboard', () => canvasTex(512, 320, (ctx, w, h) => {
    const rng = mulberry32(81);
    ctx.fillStyle = '#2e4a44'; ctx.fillRect(0, 0, w, h);
    blotches(ctx, w, h, rng, 30, ['#3a5a52', '#263f3a', '#456860', '#e8efe8'], 30, 110, 0.1);
    // chalk smears
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(230,238,230,0.07)';
      ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 40 + rng() * 70, 8 + rng() * 16, rng() * 0.6 - 0.3, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#eef2e8'; ctx.textAlign = 'center';
    ctx.font = `bold 30px ${JP}`;
    ctx.fillText('本日のセリ値', w / 2, 46);
    ctx.fillRect(120, 58, w - 240, 3);
    ctx.textAlign = 'left'; ctx.font = `bold 24px ${JP}`;
    const rows = [['ヒラメ', '¥1,200'], ['アジ', '¥380'], ['真鯛', '¥1,600'], ['スルメイカ', '¥640'], ['サバ', '¥300']];
    rows.forEach(([n, p], i) => {
      const y = 104 + i * 40;
      ctx.fillStyle = '#e8eee4'; ctx.fillText(n, 46, y);
      ctx.fillStyle = '#ffe08a'; ctx.fillText(p, 290, y);
    });
    ctx.fillStyle = '#ffb38a'; ctx.font = `bold 20px ${JP}`; ctx.fillText('※ 競り 6:30 開始', 46, 300);
    ctx.strokeStyle = 'rgba(230,238,230,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(10, 10, w - 20, h - 20);
  }));
}

// ---------------- ferry timetable poster ----------------
export function texTimetable() {
  return cached('timetable', () => canvasTex(384, 512, (ctx, w, h) => {
    const rng = mulberry32(91);
    ctx.fillStyle = '#efe9d2'; ctx.fillRect(0, 0, w, h);
    // sun-bleach
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,250,235,0.5)'); g.addColorStop(1, 'rgba(190,190,170,0.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#356c86'; ctx.fillRect(0, 0, w, 86);
    ctx.fillStyle = '#f3f1e2'; ctx.font = `bold 34px ${JP}`; ctx.textAlign = 'center';
    ctx.fillText('定期船 時刻表', w / 2, 56);
    ctx.fillStyle = '#3d6a80'; ctx.font = `bold 18px ${CN}`; ctx.fillText('太阳雨港  ⇄  灯台崎', w / 2, 116);
    ctx.strokeStyle = '#4a7386'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(40, 132); ctx.lineTo(w - 40, 132); ctx.stroke();
    // table
    const cols = ['便', '出港', '着港', '備考'];
    const data = [
      ['1', '06:40', '07:15', '通学'], ['2', '08:10', '08:45', ''], ['3', '10:30', '11:05', ''],
      ['4', '13:00', '13:40', ''], ['5', '15:20', '15:55', '通学'], ['6', '17:05', '17:40', ''], ['7', '18:50', '19:25', '最終'],
    ];
    const cx = [56, 140, 232, 310];
    ctx.font = `bold 19px ${JP}`; ctx.textAlign = 'center';
    cols.forEach((c, i) => { ctx.fillStyle = '#8a4a3a'; ctx.fillText(c, cx[i], 168); });
    ctx.strokeStyle = 'rgba(70,110,130,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(30, 180); ctx.lineTo(w - 30, 180); ctx.stroke();
    data.forEach((row, r) => {
      const y = 214 + r * 38;
      ctx.fillStyle = r === 2 || r === 4 ? 'rgba(220,120,90,0.18)' : 'rgba(70,110,130,0.08)';
      ctx.fillRect(30, y - 24, w - 60, 32);
      row.forEach((v, i) => {
        ctx.fillStyle = i === 3 ? '#b0563c' : '#31566b';
        ctx.fillText(v, cx[i], y);
      });
    });
    // pin holes & corner wear
    ctx.fillStyle = 'rgba(80,70,50,0.5)';
    [[14, 14], [w - 14, 14]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); });
    blotches(ctx, w, h, rng, 14, ['#c9bf9e', '#fff8e2', '#a9b4a0'], 20, 80, 0.25);
    // tape strips
    ctx.fillStyle = 'rgba(230,220,170,0.55)'; ctx.fillRect(14, 6, 60, 16); ctx.fillRect(w - 74, 6, 60, 16);
  }));
}

// ---------------- vending machine front ----------------
export function texVending(front = true) {
  return cached('vending' + (front ? 'f' : 'b'), () => canvasTex(256, 512, (ctx, w, h) => {
    const rng = mulberry32(101);
    // body
    ctx.fillStyle = '#d7e4e2'; ctx.fillRect(0, 0, w, h);
    // top light box
    ctx.fillStyle = '#f6fbf6'; ctx.fillRect(14, 14, w - 28, 54);
    ctx.fillStyle = '#2f6f86'; ctx.font = `bold 26px ${CN}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('冷たいお茶', w / 2, 42);
    // drink display window
    ctx.fillStyle = '#eaf4f2'; ctx.fillRect(14, 78, w - 28, 200);
    const cols = 4, rows = 3;
    const cans = ['#e8603c', '#3f9a6c', '#e9b93c', '#4a86c8', '#d95a6a', '#f3f0e2', '#7a5c3f', '#5cc0b8', '#f08c3f', '#3d5a80', '#e9e3c8', '#c94f45'];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = 26 + c * 54, y = 92 + r * 62;
      ctx.fillStyle = 'rgba(60,90,96,0.25)'; ctx.fillRect(x + 3, y + 5, 40, 48);
      ctx.fillStyle = cans[(r * cols + c) % cans.length];
      ctx.fillRect(x, y, 40, 46);
      ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(x + 4, y + 6, 6, 32);
      ctx.fillStyle = '#d7dde0'; ctx.fillRect(x + 12, y - 5, 16, 6);
      ctx.fillStyle = '#33454c'; ctx.font = `bold 11px ${CN}`; ctx.fillText(['茶', '水', '柑', '咖'][c], x + 20, y + 48);
      // button
      ctx.fillStyle = '#a9c9d2'; ctx.fillRect(x + 8, y + 50, 24, 5);
    }
    // control strip
    ctx.fillStyle = '#3f5d66'; ctx.fillRect(14, 286, w - 28, 70);
    ctx.fillStyle = '#ffdf7a'; ctx.font = `bold 22px ${CN}`; ctx.fillText('¥ 120', 86, 308);
    ctx.fillStyle = '#2a3d44'; ctx.fillRect(160, 300, 54, 12); // coin slot
    ctx.fillStyle = '#9fd6d2'; ctx.fillRect(160, 320, 54, 20);
    // pickup flap
    ctx.fillStyle = '#33474e'; ctx.fillRect(36, 392, w - 72, 72);
    ctx.fillStyle = '#22343a'; ctx.fillRect(48, 404, w - 96, 48);
    ctx.fillStyle = '#516b72'; ctx.font = `bold 16px ${CN}`; ctx.fillText('取出口', w / 2, 428);
    // rust streaks & grime
    for (let i = 0; i < 16; i++) {
      const x = rng() * w, len = 20 + rng() * 120, y = rng() * h * 0.3;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, 'rgba(150,84,48,0.5)'); g.addColorStop(1, 'rgba(150,84,48,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 2 + rng() * 5, len);
    }
    blotches(ctx, w, h, rng, 12, ['#8a6a4a', '#b89a6a', '#7f908a'], 10, 46, 0.28);
    ctx.strokeStyle = 'rgba(80,100,100,0.6)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
  }));
}

// ---------------- port sign board ----------------
export function texSignboard() {
  return cached('signboard', () => canvasTex(768, 384, (ctx, w, h) => {
    const rng = mulberry32(111);
    ctx.fillStyle = '#e9e4cf'; ctx.fillRect(0, 0, w, h);
    // weathered paint patches
    blotches(ctx, w, h, rng, 30, ['#d2cdb4', '#f4efdc', '#c2c9bd', '#b7b6a0'], 20, 90, 0.35);
    // top band
    ctx.fillStyle = '#3d7880'; ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = '#2f5d66'; ctx.font = `bold 104px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('太阳雨漁港', w / 2, 128);
    ctx.font = `bold 30px ${JP}`; ctx.fillText('Taiyou-u  Fishing  Port', w / 2, 206);
    // red warning
    ctx.fillStyle = '#c94a36'; ctx.fillRect(60, 246, w - 120, 98);
    ctx.fillStyle = '#f6f0dc'; ctx.font = `bold 68px ${CN}`; ctx.fillText('注意落水', w / 2, 297);
    ctx.font = `bold 20px ${CN}`; ctx.fillStyle = '#e8e2cc'; ctx.fillText('小心地滑 · 请勿靠近边缘', w / 2, 360);
    // rust drips from bolts
    [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]].forEach(([x, y]) => {
      const g = ctx.createLinearGradient(0, y, 0, y + 90);
      g.addColorStop(0, 'rgba(140,80,44,0.55)'); g.addColorStop(1, 'rgba(140,80,44,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 4, y, 8, 90);
      ctx.fillStyle = '#6a5a4c'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(90,110,110,0.6)'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
  }));
}

// ---------------- clock face ----------------
export function texClock() {
  return cached('clock', () => canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3f6c72'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f1e4'; ctx.beginPath(); ctx.arc(128, 128, 112, 0, 7); ctx.fill();
    ctx.strokeStyle = '#35575e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(128, 128, 112, 0, 7); ctx.stroke();
    ctx.fillStyle = '#2f4d54';
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      ctx.save(); ctx.translate(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); ctx.rotate(a);
      ctx.fillRect(-2, -10, 4, 20); ctx.restore();
    }
    ctx.fillStyle = '#c0663f'; ctx.beginPath(); ctx.arc(128, 128, 7, 0, 7); ctx.fill();
  }));
}

// ---------------- nautical chart on clipboard ----------------
export function texChart() {
  return cached('chart', () => canvasTex(256, 320, (ctx, w, h) => {
    const rng = mulberry32(121);
    ctx.fillStyle = '#f2eeda'; ctx.fillRect(0, 0, w, h);
    // sea tint
    ctx.fillStyle = 'rgba(150,200,200,0.5)'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7d98a0'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = 30 + i * 46 + Math.sin(x * 0.03 + i * 1.7) * 14;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // land blobs
    ctx.fillStyle = '#d9d6b2';
    ctx.beginPath(); ctx.ellipse(60, 80, 44, 26, 0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(200, 240, 52, 30, -0.3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a06a4a'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(50, 250); ctx.quadraticCurveTo(120, 160, 200, 90); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#35566a'; ctx.font = `bold 13px ${CN}`;
    ctx.fillText('太阳雨港', 30, 130); ctx.fillText('灯台崎', 190, 130);
    ctx.fillStyle = '#b0483a'; ctx.font = `bold 12px ${CN}`; ctx.fillText('● 現在地', 150, 180);
    // grid + compass
    ctx.strokeStyle = 'rgba(90,120,130,0.4)'; ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = '#35566a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(210, 52, 20, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(210, 28); ctx.lineTo(210, 76); ctx.moveTo(186, 52); ctx.lineTo(234, 52); ctx.stroke();
    // grime
    blotches(ctx, w, h, rng, 8, ['#c9bf9e', '#e9e3cc'], 10, 40, 0.3);
  }));
}

// ---------------- catch photo ----------------
export function texPhoto(seed = 1) {
  return cached('photo' + seed, () => canvasTex(128, 160, (ctx, w, h) => {
    const rng = mulberry32(130 + seed);
    ctx.fillStyle = '#f6f3ea'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ['#9fd4de', '#b6dcc8', '#f0d8a8'][seed % 3]; ctx.fillRect(10, 10, w - 20, h - 48);
    // sea band
    ctx.fillStyle = 'rgba(80,150,170,0.5)'; ctx.fillRect(10, 70, w - 20, 46);
    // fish
    ctx.save(); ctx.translate(64, 88 + (seed % 2) * 8);
    ctx.fillStyle = ['#c9d6da', '#e8b878', '#d98a6a'][seed % 3];
    ctx.beginPath(); ctx.ellipse(0, 0, 28, 13, 0.1, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(44, -12); ctx.lineTo(44, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c3e44'; ctx.beginPath(); ctx.arc(-16, -3, 2.5, 0, 7); ctx.fill();
    ctx.restore();
    // hands / pole hints
    ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, 120); ctx.lineTo(w - 10, 40); ctx.stroke();
    ctx.fillStyle = '#4a5a60'; ctx.font = `bold 12px ${CN}`; ctx.textAlign = 'center';
    ctx.fillText(['大物!', '今日の一尾', '84cm'][seed % 3], 64, h - 14);
    blotches(ctx, w, h, rng, 4, ['#d9d4c0'], 10, 30, 0.3);
  }));
}

// ---------------- talisman (omamori) ----------------
export function texTalisman() {
  return cached('talisman', () => canvasTex(128, 160, (ctx, w, h) => {
    ctx.fillStyle = '#b93b32'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8c25a'; ctx.lineWidth = 4; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#f0d27a'; ctx.font = `bold 42px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('安', 64, 56); ctx.fillText('全', 64, 104);
    ctx.fillStyle = '#e8c25a'; ctx.fillRect(40, 20, 48, 4);
  }));
}

// ---------------- caustic light pattern (tileable) ----------------
export function texCaustics() {
  return cached('caustics', () => canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h);
    // web of bright curved lines; drawn with wrap-around duplicates for tiling
    const rng = mulberry32(141);
    const segs = [];
    for (let i = 0; i < 46; i++) {
      const x = rng() * w, y = rng() * h, a = rng() * 7, len = 40 + rng() * 90, bend = (rng() - 0.5) * 90;
      segs.push([x, y, a, len, bend]);
    }
    ctx.lineCap = 'round';
    for (let ox = -w; ox <= w; ox += w) for (let oy = -h; oy <= h; oy += h) {
      for (const [x, y, a, len, bend] of segs) {
        ctx.strokeStyle = 'rgba(255,240,190,0.42)'; ctx.lineWidth = 2.5 + rng() * 2;
        ctx.beginPath();
        const x0 = x + ox, y0 = y + oy;
        const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
        const mx = (x0 + x1) / 2 - Math.sin(a) * bend, my = (y0 + y1) / 2 + Math.cos(a) * bend;
        ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
      }
    }
    // soften
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(2px)';
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- soft cloud / mist blob ----------------
export function texSoftBlob(seed = 2) {
  return cached('blob' + seed, () => canvasTex(256, 128, (ctx, w, h) => {
    const rng = mulberry32(150 + seed);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      const x = 30 + rng() * (w - 60), y = 40 + rng() * (h - 70), r = 22 + rng() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
  }));
}

// ---------------- rope fiber (grayscale-ish tint texture) ----------------
export function texRope() {
  return cached('rope', () => canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d9cdb4'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,96,66,0.5)'; ctx.lineWidth = 3;
    for (let i = -h; i < w + h; i += 12) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h * 0.6, h); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,250,235,0.35)'; ctx.lineWidth = 1.5;
    for (let i = -h; i < w + h; i += 12) {
      ctx.beginPath(); ctx.moveTo(i + 6, 0); ctx.lineTo(i + 6 + h * 0.6, h); ctx.stroke();
    }
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- boat hull paint: u along length, v around girth (0..1) ----------------
export function texBoatHull(seed = 1, stripe = '#3f8d93') {
  return cached('hull' + seed + stripe, () => canvasTex(512, 256, (ctx, w, h) => {
    const rng = mulberry32(300 + seed);
    ctx.fillStyle = '#f3f5f0'; ctx.fillRect(0, 0, w, h);
    // subtle shading strips along length
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = `rgba(190,205,205,${0.05 + rng() * 0.08})`;
      ctx.fillRect(0, rng() * h, w, 2 + rng() * 8);
    }
    // sheer stripe near both gunwales (v ~ 0.06 and 0.94)
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 10, w, 12); ctx.fillRect(0, h - 22, w, 12);
    // thin navy line
    ctx.fillStyle = 'rgba(40,70,86,0.75)';
    ctx.fillRect(0, 26, w, 4); ctx.fillRect(0, h - 30, w, 4);
    // waterline grime (v ~ 0.3 / 0.7 => 77 / 179)
    const g = ctx.createLinearGradient(0, h * 0.62, 0, h * 0.86);
    g.addColorStop(0, 'rgba(90,130,120,0)'); g.addColorStop(1, 'rgba(78,120,112,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, h * 0.62, w, h * 0.24);
    const g2 = ctx.createLinearGradient(0, h * 0.38, 0, h * 0.14);
    g2.addColorStop(0, 'rgba(90,130,120,0)'); g2.addColorStop(1, 'rgba(78,120,112,0.35)');
    ctx.fillStyle = g2; ctx.fillRect(0, h * 0.14, w, h * 0.24);
    // keel bottom slight warm antifoul peek
    ctx.fillStyle = 'rgba(120,96,80,0.25)'; ctx.fillRect(0, h * 0.46, w, h * 0.08);
    // rust streaks from gunwales (port & stbd)
    for (let i = 0; i < 16; i++) {
      const x = rng() * w, len = 14 + rng() * 46, top = rng() < 0.5;
      const y = top ? 22 : h - 22 - len;
      const rg = ctx.createLinearGradient(0, y, 0, y + len);
      if (top) { rg.addColorStop(0, 'rgba(160,88,48,0.55)'); rg.addColorStop(1, 'rgba(160,88,48,0)'); }
      else { rg.addColorStop(0, 'rgba(160,88,48,0)'); rg.addColorStop(1, 'rgba(160,88,48,0.55)'); }
      ctx.fillStyle = rg; ctx.fillRect(x, y, 2 + rng() * 4, len);
    }
    // scuffs
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(120,134,134,0.3)';
      ctx.fillRect(rng() * w, 30 + rng() * (h - 60), 8 + rng() * 26, 2 + rng() * 4);
    }
  }));
}

// ---------------- paper / poster bits ----------------
export function texPoster(seed = 1) {
  return cached('poster' + seed, () => canvasTex(256, 192, (ctx, w, h) => {
    const rng = mulberry32(170 + seed);
    const configs = [
      ['#e8e1c8', '#3d7280', '海の安全運動', 'ライフジャケット着用'],
      ['#f0e6cf', '#c05a3c', '港の清掃日', '毎月第一日曜 7:00'],
      ['#e3ead8', '#3e6a50', '朝市のお知らせ', '日曜 6:00〜 岸壁広場'],
    ];
    const [bg, fg, t1, t2] = configs[seed % configs.length];
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg; ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#f4f0e0'; ctx.font = `bold 24px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t1, w / 2, 24);
    ctx.fillStyle = fg; ctx.font = `bold 18px ${CN}`; ctx.fillText(t2, w / 2, 80);
    // little illustration
    ctx.globalAlpha = 0.75; ctx.fillStyle = fg;
    if (seed % 3 === 0) { ctx.beginPath(); ctx.arc(w / 2, 138, 26, 0, 7); ctx.fill(); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(w / 2, 138, 15, 0, 7); ctx.fill(); }
    else if (seed % 3 === 1) { ctx.beginPath(); ctx.moveTo(90, 150); ctx.lineTo(166, 150); ctx.lineTo(150, 126); ctx.lineTo(106, 126); ctx.closePath(); ctx.fill(); }
    else { ctx.fillRect(100, 124, 56, 34); }
    ctx.globalAlpha = 1;
    blotches(ctx, w, h, rng, 10, ['#c9bf9e', '#f6f2e0'], 14, 50, 0.3);
    [[10, 10], [w - 10, 10]].forEach(([x, y]) => { ctx.fillStyle = 'rgba(90,80,60,0.5)'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); });
  }));
}

// ---------------- boat name plate ----------------
export function texNamePlate(text, bg = '#f3f4ee', fg = '#274650') {
  return canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(60,90,96,0.7)'; ctx.lineWidth = 4; ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = fg; ctx.font = `bold 36px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}

// ---------------- buoy number ----------------
export function texBuoyNum(num = '07') {
  return cached('buoy' + num, () => canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e4703f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2efe2'; ctx.fillRect(0, 0, w, 22); ctx.fillRect(0, h - 30, w, 30);
    ctx.fillStyle = 'rgba(244,240,226,0.92)';
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(i * w / 11, h * 0.42 + Math.sin(i) * 3, 8, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f2efe2'; ctx.font = `bold 52px ${CN}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(num, w / 2, h * 0.46);
    // faded patches
    const rng = mulberry32(200);
    blotches(ctx, w, h, rng, 10, ['#f2d9c2', '#c98a6a', '#e9c9a4'], 10, 40, 0.35);
  }, { wrap: THREE.RepeatWrapping }));
}

// ---------------- chalk price labels / misc small text ----------------
export function texTicket() {
  return cached('ticket', () => canvasTex(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f1ecd8'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b0573c'; ctx.lineWidth = 2; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#35566a'; ctx.font = `bold 16px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('乗船券', w / 2, 20); ctx.fillText('¥ 300', w / 2, 44);
  }));
}


// ---------------- overturned skiff lapstrake planks (u around hull, v pole->rim) ----------------
export function texSkiffPlanks() {
  return cached('skiffPlanks', () => canvasTex(512, 256, (ctx, w, h) => {
    const rng = mulberry32(444);
    ctx.fillStyle = '#b59a78'; ctx.fillRect(0, 0, w, h);
    const rows = 6, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const t = 0.88 + rng() * 0.22;
      ctx.fillStyle = `rgba(${Math.floor(176 * t)},${Math.floor(150 * t)},${Math.floor(116 * t)},0.85)`;
      ctx.fillRect(0, y, w, rh);
      // grain
      ctx.strokeStyle = 'rgba(94,72,48,0.3)'; ctx.lineWidth = 1;
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        const yy = y + 8 + rng() * (rh - 16);
        ctx.moveTo(0, yy);
        for (let x = 0; x <= w; x += 32) ctx.lineTo(x, yy + Math.sin(x * 0.04 + k + r) * 2.2 + (rng() - 0.5) * 2);
        ctx.stroke();
      }
      // lapstrake overlap shadow & highlight
      ctx.fillStyle = 'rgba(52,38,24,0.62)'; ctx.fillRect(0, y + rh - 6, w, 6);
      ctx.fillStyle = 'rgba(255,244,220,0.35)'; ctx.fillRect(0, y + 1, w, 3);
      // butt joints
      for (let b = 0; b < 3; b++) {
        const bx = rng() * w;
        ctx.fillStyle = 'rgba(54,42,28,0.55)'; ctx.fillRect(bx, y, 2.5, rh);
      }
      // nail dots
      for (let nx = 14; nx < w; nx += 48) {
        ctx.fillStyle = 'rgba(52,46,40,0.6)';
        ctx.beginPath(); ctx.arc(nx + rng() * 8, y + rh - 12, 2, 0, 7); ctx.fill();
      }
    }
    // faded paint remnants & weathering
    blotches(ctx, w, h, rng, 16, ['#cfd9d2', '#8ea9aa', '#6f8f92', '#d9c9a8'], 18, 70, 0.28);
    blotches(ctx, w, h, rng, 14, ['#6d5a44', '#8a765c'], 20, 70, 0.3);
    speckle(ctx, w, h, rng, 500, ['#a08a6c', '#c9b593', '#77654e'], 0.5, 1.8);
  }));
}
