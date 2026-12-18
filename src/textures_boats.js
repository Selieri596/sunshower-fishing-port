// Boat hulls, lighthouse paint, navigation instruments and cabin keepsakes.
import { canvasTex, roundRectPath, FONT, mulberry32, TAU } from './core.js';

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

export function texHull(seed = 51, stripe = '#3a8d94') {
  return canvasTex(512, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = '#f8f8ef'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) ellipse(ctx, rng() * w, rng() * h, 15 + rng() * 45, 4 + rng() * 14, rng() > 0.5 ? '#ffffff' : '#cddcd7', 0.14);
    // mirrored top and bottom: v=0 & v=1 are the gunwales, v=0.5 the keel.
    for (const flip of [false, true]) {
      ctx.save();
      if (flip) { ctx.translate(0, h); ctx.scale(1, -1); }
      ctx.fillStyle = ctx.createLinearGradient(0, 0, 0, 128);
      ctx.fillStyle = 'rgba(79,119,122,0.18)'; ctx.fillRect(0, 0, w, 128);
      ctx.fillStyle = stripe; ctx.fillRect(0, 0, w, 15);
      ctx.fillStyle = 'rgba(255,255,236,0.42)'; ctx.fillRect(0, 15, w, 3);
      ctx.fillStyle = 'rgba(19,54,62,0.42)'; ctx.fillRect(0, 16, w, 2.5);
      ctx.fillStyle = stripe; ctx.fillRect(0, 45, w, 13);
      ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.fillRect(0, 47, w, 2);
      ctx.fillStyle = 'rgba(20,48,54,0.3)'; ctx.fillRect(0, 55, w, 3);
      ctx.fillStyle = 'rgba(204,102,73,0.8)'; ctx.fillRect(0, 63, w, 3.2);
      const g = ctx.createLinearGradient(0, 78, 0, 128);
      g.addColorStop(0, 'rgba(64,116,122,0.1)'); g.addColorStop(0.32, '#487b82'); g.addColorStop(0.7, '#35666e'); g.addColorStop(1, '#274e59');
      ctx.fillStyle = g; ctx.fillRect(0, 78, w, 50);
      for (let i = 0; i < 110; i++) ellipse(ctx, rng() * w, 76 + rng() * 12, 1 + rng() * 3.5, 1 + rng() * 2.4, rng() > 0.4 ? '#d2d9bc' : '#6e8d79', 0.34 + rng() * 0.32);
      for (let i = 0; i < 10; i++) {
        const x = rng() > 0.55 ? 20 + rng() * 110 : 385 + rng() * 110;
        const y = 32 + rng() * 48, len = 12 + rng() * 42;
        const gg = ctx.createLinearGradient(0, y, 0, y + len);
        gg.addColorStop(0, 'rgba(151,89,52,0.56)'); gg.addColorStop(0.6, 'rgba(166,104,63,0.28)'); gg.addColorStop(1, 'rgba(166,104,63,0)');
        ctx.fillStyle = gg; ctx.fillRect(x, y, 2.5 + rng() * 5, len);
        ellipse(ctx, x + 3, y + 2, 4 + rng() * 7, 3 + rng() * 5, '#9e5c38', 0.45);
      }
      for (const x of [128, 256, 384]) {
        ctx.strokeStyle = 'rgba(106,132,128,0.3)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 122); ctx.stroke();
        for (let y = 28; y < 112; y += 12) ellipse(ctx, x + 5, y, 1.8, 1.8, '#738d89', 0.45);
      }
      for (let i = 0; i < 16; i++) {
        ctx.strokeStyle = 'rgba(77,103,100,0.25)'; ctx.lineWidth = 1 + rng() * 1.3;
        const x = rng() * w, y = 70 + rng() * 48;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8 + rng() * 24, y + (rng() - 0.5) * 4); ctx.stroke();
      }
      // registration plate on the flank
      ctx.save();
      ctx.translate(60, 88); ctx.rotate(-0.02);
      ctx.fillStyle = 'rgba(248,244,223,0.92)'; roundRectPath(ctx, 0, 0, 62, 19, 3); ctx.fill();
      ctx.fillStyle = '#264f58'; ctx.font = `bold 12px ${FONT.mono}`; ctx.textBaseline = 'middle'; ctx.fillText('TY ' + (seed % 7 + 1) + '-0' + (seed % 5 + 1), 7, 10);
      ctx.restore();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(22,53,62,0.72)'; ctx.fillRect(0, 124, w, 8);
    ctx.fillStyle = 'rgba(218,227,211,0.25)'; ctx.fillRect(0, 121, w, 2);
  }, { wrap: true, aniso: 8, name: 'boat-hull' });
}

export function texSkiffHull(seed = 53) {
  return canvasTex(512, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = '#ad865c'; ctx.fillRect(0, 0, w, h);
    for (const yy of [12, 48, 85, 122, 160, 197, 234]) {
      ctx.fillStyle = 'rgba(48,38,29,0.58)'; ctx.fillRect(0, yy, w, 4);
      ctx.fillStyle = 'rgba(242,217,164,0.32)'; ctx.fillRect(0, yy + 4, w, 2);
    }
    for (let i = 0; i < 150; i++) {
      const y = rng() * h, x = rng() * w;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(240,215,166,0.27)' : 'rgba(71,53,35,0.28)';
      ctx.lineWidth = 0.7 + rng() * 1.8;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) ctx.lineTo(x + k * 11, y + Math.sin(k * 1.2 + i) * 3);
      ctx.stroke();
    }
    for (let i = 0; i < 28; i++) ellipse(ctx, rng() * w, rng() * h, 8 + rng() * 24, 2 + rng() * 8, rng() > 0.55 ? '#5f7764' : '#d2c19b', 0.16 + rng() * 0.18);
    for (let i = 0; i < 12; i++) ellipse(ctx, rng() * w, rng() * h, 10 + rng() * 34, 4 + rng() * 12, '#5d8b85', 0.14 + rng() * 0.14);
    for (const y of [30, 67, 104, 141, 179, 216]) for (let x = 24; x < w; x += 48 + rng() * 8) ellipse(ctx, x, y, 2, 2, '#3a342b', 0.58);
    const g = ctx.createLinearGradient(0, h - 58, 0, h);
    g.addColorStop(0, 'rgba(44,80,75,0)'); g.addColorStop(1, 'rgba(38,75,71,0.5)');
    ctx.fillStyle = g; ctx.fillRect(0, h - 60, w, 60);
  }, { wrap: true, aniso: 8, name: 'skiff-hull' });
}

export function texLighthouse(seed = 59) {
  return canvasTex(256, 512, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = '#f2efe0'; ctx.fillRect(0, 0, w, h);
    const stripes = 7;
    for (let i = 0; i < stripes; i++) {
      const y0 = i * h / stripes;
      if (i % 2 === 0) {
        const g = ctx.createLinearGradient(0, y0, 0, y0 + h / stripes);
        g.addColorStop(0, '#dc6252'); g.addColorStop(0.55, '#cf4e42'); g.addColorStop(1, '#b84239');
        ctx.fillStyle = g; ctx.fillRect(0, y0, w, h / stripes + 1);
      } else {
        const g = ctx.createLinearGradient(0, y0, 0, y0 + h / stripes);
        g.addColorStop(0, '#f6f3e5'); g.addColorStop(0.72, '#ece8d8'); g.addColorStop(1, '#dedfce');
        ctx.fillStyle = g; ctx.fillRect(0, y0, w, h / stripes + 1);
      }
      ctx.fillStyle = 'rgba(88,76,65,0.22)'; ctx.fillRect(0, y0, w, 2.5);
      ctx.fillStyle = 'rgba(255,255,241,0.3)'; ctx.fillRect(0, y0 + 3, w, 1.5);
    }
    for (let i = 0; i < 48; i++) {
      const x = rng() * w, y = rng() * h, len = 24 + rng() * 140;
      const g = ctx.createLinearGradient(0, y, 0, y + len);
      g.addColorStop(0, rng() > 0.5 ? 'rgba(60,77,80,0.28)' : 'rgba(255,249,217,0.24)');
      g.addColorStop(1, 'rgba(90,100,88,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 1.5 + rng() * 5, len);
    }
    for (let i = 0; i < 26; i++) ellipse(ctx, rng() * w, rng() * h, 2 + rng() * 8, 2 + rng() * 13, rng() > 0.5 ? '#b06a45' : '#7b9680', 0.12 + rng() * 0.17);
    const g = ctx.createLinearGradient(0, h - 90, 0, h);
    g.addColorStop(0, 'rgba(49,92,82,0)'); g.addColorStop(1, 'rgba(37,82,77,0.52)');
    ctx.fillStyle = g; ctx.fillRect(0, h - 90, w, 90);
    for (const y of [0, h * 2 / 7, h * 4 / 7, h * 6 / 7]) { ctx.fillStyle = 'rgba(45,58,60,0.4)'; ctx.fillRect(0, y - 1.5, w, 3); }
  }, { wrap: true, aniso: 8, name: 'lighthouse' });
}

export function texNamePlate(name = '潮風丸', color = '#27595f', sub = 'TAIYOU-U') {
  return canvasTex(512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#f5f1df'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = color; ctx.lineWidth = 10; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold 62px ${FONT.serif}`; ctx.fillText(name, w / 2, 62);
    ctx.font = `bold 19px ${FONT.mono}`; ctx.fillText(sub + '  ·  ' + (name.length > 5 ? 'FISHING' : 'BOAT'), w / 2, 113);
  }, { aniso: 8, name: 'name-plate' });
}

export function texBuoyNum(num = '07') {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f8efd8'; roundRectPath(ctx, 14, 14, w - 28, h - 28, 28); ctx.fill();
    ctx.strokeStyle = '#30464a'; ctx.lineWidth = 10; ctx.stroke();
    ctx.fillStyle = '#2c4247'; ctx.font = `bold 120px ${FONT.mono}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(num, w / 2, h / 2 + 4);
    ctx.strokeStyle = '#c85940'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(34, 40); ctx.lineTo(w - 34, 40); ctx.stroke();
    ctx.fillStyle = '#a07c4d'; ctx.font = `bold 19px ${FONT.sans}`; ctx.fillText('TAIYOU-U', w / 2, 44);
  }, { aniso: 8, name: 'buoy-number' });
}

export function texChart() {
  return canvasTex(384, 512, (ctx, w, h) => {
    const rng = mulberry32(89);
    fillGrad(ctx, 0, 0, w, h, [[0, '#f6f0d8'], [0.5, '#eee8cf'], [1, '#e5dfc4']]);
    ctx.strokeStyle = '#4e7779'; ctx.lineWidth = 7; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = 'rgba(80,130,130,0.24)'; ctx.lineWidth = 1.2;
    for (let x = 36; x < w - 12; x += 32) { ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, h - 22); ctx.stroke(); }
    for (let y = 34; y < h - 12; y += 32) { ctx.beginPath(); ctx.moveTo(22, y); ctx.lineTo(w - 22, y); ctx.stroke(); }
    ctx.fillStyle = '#d9d2b1'; ctx.beginPath();
    ctx.moveTo(22, 22); ctx.lineTo(115, 22); ctx.lineTo(142, 82); ctx.lineTo(190, 120); ctx.lineTo(178, 182); ctx.lineTo(210, 214);
    ctx.lineTo(166, 258); ctx.lineTo(194, 308); ctx.lineTo(150, 342); ctx.lineTo(160, 408); ctx.lineTo(110, 468); ctx.lineTo(22, 498); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#b8a881'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(24, 170); ctx.lineTo(170, 174); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(180, 190); ctx.lineTo(180, 342); ctx.stroke();
    ctx.strokeStyle = '#628c87'; ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(115, 22); ctx.lineTo(142, 82); ctx.lineTo(190, 120); ctx.lineTo(178, 182); ctx.lineTo(210, 214);
    ctx.lineTo(166, 258); ctx.lineTo(194, 308); ctx.lineTo(150, 342); ctx.lineTo(160, 408); ctx.lineTo(110, 468); ctx.lineTo(22, 498); ctx.stroke();
    ctx.strokeStyle = '#c15c45'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(244, 254); ctx.lineTo(320, 252); ctx.stroke();
    ctx.fillStyle = '#c15c45'; ctx.beginPath(); ctx.arc(320, 252, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#41696d'; ctx.font = `bold 22px ${FONT.serif}`; ctx.fillText('太 阳 雨 湾', 66, 58);
    ctx.font = `bold 16px ${FONT.sans}`; ctx.fillText('灯 台', 330, 236);
    ctx.font = `bold 17px ${FONT.sans}`; ctx.fillText('防波堤', 252, 278);
    ctx.fillStyle = 'rgba(56,96,98,0.8)'; ctx.font = `13px ${FONT.mono}`;
    const nums = ['5.2', '8.4', '11.0', '3.6', '7.2', '4.8', '9.6', '6.1', '2.4', '12.5', '8.8', '5.7', '14.2', '9.0', '6.9', '10.4', '4.2', '7.8'];
    for (let i = 0; i < nums.length; i++) {
      const x = 232 + rng() * 120, y = 80 + rng() * 350;
      ctx.fillText(nums[i], x, y);
    }
    ctx.save(); ctx.translate(292, 420);
    ctx.strokeStyle = '#426b70'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 38, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.stroke();
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36); ctx.stroke(); }
    ctx.fillStyle = '#b85541'; ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(9, 0); ctx.lineTo(0, 8); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#365e63'; ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(7, 0); ctx.lineTo(0, -8); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
    ctx.font = `bold 18px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.fillText('北', 0, -57);
    ctx.restore();
    ctx.fillStyle = '#466f70'; ctx.font = `bold 14px ${FONT.sans}`; ctx.textAlign = 'left';
    ctx.fillText('潮　満 05:12  17:48', 42, 452);
    ctx.fillText('潮　干 11:36  23:55', 42, 472);
    ctx.strokeStyle = '#40676a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(42, 432); ctx.lineTo(126, 432); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, 425); ctx.lineTo(42, 439); ctx.moveTo(84, 425); ctx.lineTo(84, 439); ctx.moveTo(126, 425); ctx.lineTo(126, 439); ctx.stroke();
    ellipse(ctx, 280, 120, 65, 26, '#5c7d75', 0.22);
    ellipse(ctx, 322, 330, 18, 12, '#5c7d75', 0.2);
  }, { aniso: 8, name: 'nautical-chart' });
}

export function texTideTable() {
  return canvasTex(320, 440, (ctx, w, h) => {
    fillGrad(ctx, 0, 0, w, h, [[0, '#f6f0da'], [1, '#e6dfc4']]);
    ctx.strokeStyle = '#5b8382'; ctx.lineWidth = 5; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#2e5a60'; ctx.textAlign = 'center'; ctx.font = `bold 38px ${FONT.serif}`;
    ctx.fillText('潮 汐 表', w / 2, 60);
    ctx.font = `bold 17px ${FONT.sans}`; ctx.fillStyle = '#567273'; ctx.fillText('2026年 6月　太陽雨湾', w / 2, 91);
    ctx.fillStyle = '#3b696c'; ctx.fillRect(24, 110, w - 48, 36);
    ctx.fillStyle = '#f4edd4'; ctx.font = `bold 18px ${FONT.sans}`;
    ['日', '満潮', '干潮', '満潮', '干潮'].forEach((t, i) => ctx.fillText(t, 48 + i * 57, 135));
    const rows = [
      ['18', '05:12', '11:36', '17:48', '23:55'],
      ['19', '05:55', '12:20', '18:31', '—'],
      ['20', '06:38', '13:05', '19:14', '01:08'],
      ['21', '07:21', '13:50', '19:57', '02:02'],
      ['22', '08:04', '14:35', '20:40', '02:56'],
      ['23', '08:47', '15:20', '21:23', '03:50'],
    ];
    rows.forEach((r, i) => {
      const y = 180 + i * 40;
      ctx.fillStyle = i % 2 ? 'rgba(95,125,116,0.12)' : 'rgba(255,250,226,0.3)';
      ctx.fillRect(24, y - 26, w - 48, 38);
      ctx.fillStyle = '#39595b'; ctx.font = `bold 20px ${FONT.mono}`;
      r.forEach((t, j) => ctx.fillText(t, 48 + j * 57, y));
    });
    ctx.fillStyle = '#8a6b50'; ctx.font = `17px ${FONT.sans}`;
    ctx.fillText('満潮 2.1m / 干潮 0.4m ・ 中潮', w / 2, 416);
    ctx.fillStyle = '#c0624e'; ctx.font = `bold 16px ${FONT.sans}`;
    ctx.fillText('※ 出港は潮流を見て', w / 2, 430);
  }, { aniso: 8, name: 'tide-table' });
}

export function texPhoto(seed = 97) {
  return canvasTex(320, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = '#f6f2df'; ctx.fillRect(0, 0, w, h);
    const x = 13, y = 13, pw = w - 26, ph = 194;
    fillGrad(ctx, x, y, x, y + ph, [[0, '#8ed5d2'], [0.5, '#72c1c2'], [1, '#4a9ca4']]);
    ellipse(ctx, 246, 48, 46, 18, '#fff4ca', 0.75);
    ctx.fillStyle = '#bcb89d'; ctx.fillRect(x, y + 150, pw, 44);
    ctx.fillStyle = '#95a69c'; ctx.fillRect(x, y + 150, pw, 9);
    ctx.save(); ctx.translate(156, 112); ctx.rotate(-0.18);
    ctx.fillStyle = '#e77f5e'; ctx.beginPath(); ctx.ellipse(0, 0, 72, 45, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f3c5a1'; ctx.beginPath(); ctx.ellipse(-4, 13, 60, 25, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e36f51'; ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(114, -37); ctx.lineTo(102, 2); ctx.lineTo(116, 37); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d76247'; ctx.beginPath(); ctx.moveTo(-20, -40); ctx.lineTo(-6, -72); ctx.lineTo(20, -43); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f8e5c4'; ctx.beginPath(); ctx.ellipse(-42, -8, 24, 30, 0, 0, TAU); ctx.fill();
    ellipse(ctx, -37, -10, 8, 8, '#2f4245', 1); ellipse(ctx, -39, -12, 2.5, 2.5, '#f7f2db', 1);
    ctx.strokeStyle = 'rgba(128,63,46,0.5)'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(-6 + i * 20, 0, 30, -1.1, 1.1); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#e8bfa1'; roundRectPath(ctx, 220, 132, 36, 67, 15); ctx.fill();
    ctx.fillStyle = '#dcae8d'; roundRectPath(ctx, 215, 128, 50, 22, 10); ctx.fill();
    for (let i = 0; i < 13; i++) ellipse(ctx, x + 20 + rng() * (pw - 40), y + 14 + rng() * 100, 2 + rng() * 3, 2 + rng() * 3, '#fffbe1', 0.6);
    ctx.fillStyle = '#4b5c56'; ctx.font = `bold 21px ${FONT.hand}`; ctx.textAlign = 'center'; ctx.fillText('大物！ 真鯛 48cm  ·  6/12', w / 2, 236);
    ellipse(ctx, 24, 20, 13, 10, '#d4c89d', 0.58); ellipse(ctx, w - 22, 20, 11, 12, '#d4c89d', 0.45);
    ctx.strokeStyle = 'rgba(80,85,70,0.2)'; ctx.lineWidth = 2; ctx.strokeRect(9, 9, w - 18, h - 18);
  }, { aniso: 8, name: 'catch-photo' });
}

export function texAmulet() {
  return canvasTex(256, 320, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#eacb78'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(95, 54); ctx.lineTo(128, 6); ctx.lineTo(161, 54); ctx.stroke();
    fillGrad(ctx, 36, 48, 220, 304, [[0, '#d95b47'], [0.5, '#c94a3c'], [1, '#a23a34']], false);
    roundRectPath(ctx, 36, 50, 184, 244, 24); ctx.fill();
    ctx.strokeStyle = '#eccb7e'; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = 'rgba(242,211,139,0.6)'; ctx.lineWidth = 2.5;
    roundRectPath(ctx, 50, 64, 156, 214, 17); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,211,140,0.36)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(122 + i * 2, 90 + i * 4, 50, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.fillStyle = '#f7e2a4'; ctx.textAlign = 'center'; ctx.font = `bold 48px ${FONT.serif}`;
    ctx.fillText('海', w / 2, 138); ctx.fillText('上', w / 2, 192); ctx.fillText('安', w / 2, 246); ctx.fillText('全', w / 2, 296);
    ctx.strokeStyle = '#edcf7b'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(110, 48); ctx.quadraticCurveTo(126, 36, 146, 48); ctx.stroke();
    ctx.fillStyle = '#f6dfa0'; ctx.beginPath(); ctx.arc(128, 47, 9, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) ellipse(ctx, 62 + i * 25, 278, 3, 2, '#e9c879', 0.7);
  }, { aniso: 8, name: 'omamori' });
}

export function texClock() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save(); ctx.translate(128, 128);
    ctx.fillStyle = '#315f65'; ctx.beginPath(); ctx.arc(0, 0, 124, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f7f2dd'; ctx.beginPath(); ctx.arc(0, 0, 108, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(93,126,120,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 98, 0, TAU); ctx.stroke();
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU, r0 = i % 5 === 0 ? 82 : 92, r1 = 99;
      ctx.strokeStyle = i % 5 === 0 ? '#335b60' : 'rgba(67,99,99,0.55)';
      ctx.lineWidth = i % 5 === 0 ? 5 : 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
    }
    ctx.fillStyle = '#34595e'; ctx.font = `bold 21px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [n, a] of [[12, -Math.PI / 2], [3, 0], [6, Math.PI / 2], [9, Math.PI]]) ctx.fillText(n, Math.cos(a) * 67, Math.sin(a) * 67 + 2);
    ctx.font = `bold 9px ${FONT.mono}`; ctx.fillStyle = '#829590'; ctx.fillText('T A I Y O U - U', 0, 42);
    ctx.save(); ctx.rotate(0.45); ctx.strokeStyle = '#2d4d52'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -48); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.rotate(2.4); ctx.strokeStyle = '#2d4d52'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -73); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.rotate(4.1); ctx.strokeStyle = '#c86048'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -82); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#d26a50'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 101, -2.4, -1.4); ctx.stroke();
    ctx.restore();
  }, { aniso: 8, name: 'wall-clock' });
}

export function texRadar() {
  return canvasTex(384, 288, (ctx, w, h) => {
    ctx.fillStyle = '#102c2e'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#526f61'; ctx.lineWidth = 12; ctx.strokeRect(5, 5, w - 10, h - 10);
    fillGrad(ctx, 16, 16, w - 16, h - 16, [[0, '#103e3b'], [0.6, '#0f5a4e'], [1, '#0c3a36']]);
    ctx.fillRect(16, 16, w - 32, h - 32);
    ctx.save(); ctx.translate(w / 2 + 10, h / 2 + 8);
    for (let i = 1; i <= 4; i++) {
      ctx.strokeStyle = `rgba(118,235,174,${0.5 - i * 0.07})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, i * 29, 0, TAU); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(118,235,174,0.28)'; ctx.lineWidth = 1.8;
    for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a * 1.047) * 119, Math.sin(a * 1.047) * 119); ctx.stroke(); }
    ctx.save(); ctx.rotate(-0.55);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 118);
    g.addColorStop(0, 'rgba(172,255,185,0.6)'); g.addColorStop(0.55, 'rgba(104,244,165,0.24)'); g.addColorStop(1, 'rgba(90,230,160,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 118, -0.44, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(188,255,198,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(118, 0); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(175,246,161,0.62)';
    ctx.beginPath(); ctx.moveTo(-96, -30); ctx.lineTo(-65, -56); ctx.lineTo(-43, -40); ctx.lineTo(-58, -10); ctx.lineTo(-84, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(46, 38); ctx.lineTo(83, 24); ctx.lineTo(100, 52); ctx.lineTo(64, 66); ctx.closePath(); ctx.fill();
    for (const [x, y, r] of [[-24, 44, 7], [-33, 58, 4], [63, -62, 6], [8, -25, 5], [-71, 20, 5]]) {
      ellipse(ctx, x, y, r, r, '#f1ffbd', 0.9); ellipse(ctx, x, y, r * 2.8, r * 2.8, '#8effb4', 0.18);
    }
    ctx.fillStyle = '#b6ffbf'; ctx.font = `bold 20px ${FONT.mono}`; ctx.fillText('RADAR', -158, -103); ctx.font = `bold 17px ${FONT.mono}`; ctx.fillText('2.5NM', 84, 118);
    ctx.fillStyle = '#70d6a5'; ctx.font = `14px ${FONT.mono}`; ctx.fillText('HDG 073°', -157, 88); ctx.fillText('SEA 0.4m', -157, 108);
    ctx.restore();
    ctx.fillStyle = 'rgba(228,255,239,0.08)'; ctx.beginPath(); ctx.moveTo(24, 20); ctx.lineTo(138, 20); ctx.lineTo(65, h - 20); ctx.lineTo(24, h - 20); ctx.closePath(); ctx.fill();
  }, { aniso: 8, name: 'radar-screen' });
}

export function texFishfinder() {
  return canvasTex(320, 256, (ctx, w, h) => {
    ctx.fillStyle = '#152e37'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#637c79'; ctx.lineWidth = 12; ctx.strokeRect(5, 5, w - 10, h - 10);
    fillGrad(ctx, 16, 16, w - 16, h - 16, [[0, '#153f52'], [0.5, '#125069'], [1, '#0c2e40']]);
    ctx.fillRect(16, 16, w - 32, h - 32);
    ctx.fillStyle = '#a5e7da'; ctx.font = `bold 18px ${FONT.mono}`; ctx.fillText('FISH FINDER', 34, 44);
    ctx.fillStyle = '#f4d57e'; ctx.font = `bold 18px ${FONT.mono}`; ctx.fillText('12.8 m', 222, 44);
    for (let x = 42; x < w - 34; x += 31) {
      ctx.strokeStyle = 'rgba(98,187,192,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 74); ctx.lineTo(x, 206); ctx.stroke();
    }
    ctx.strokeStyle = '#e6c96f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(34, 182);
    for (let x = 34; x <= w - 34; x += 12) ctx.lineTo(x, 182 + Math.sin(x * 0.09) * 10 + Math.sin(x * 0.31) * 4);
    ctx.stroke();
    ctx.strokeStyle = '#f3a86d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const [x, y, s] of [[96, 112, 1], [158, 128, 0.7], [236, 106, 0.9], [66, 140, 0.55], [202, 152, 0.6]]) {
      ctx.beginPath(); ctx.arc(x, y, 14 * s, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    for (const [x, y] of [[96, 106], [236, 98]]) { ctx.fillStyle = '#f8e9b8'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#8fd4d3'; ctx.font = `16px ${FONT.mono}`; ctx.fillText('18.6°C', 34, 230); ctx.fillStyle = '#e0d586'; ctx.fillText('GAIN 7', 224, 230);
    ctx.fillStyle = 'rgba(236,255,248,0.08)'; ctx.beginPath(); ctx.moveTo(24, 18); ctx.lineTo(114, 18); ctx.lineTo(60, h - 18); ctx.lineTo(24, h - 18); ctx.closePath(); ctx.fill();
  }, { aniso: 8, name: 'fishfinder-screen' });
}

export function texRadio() {
  return canvasTex(384, 256, (ctx, w, h) => {
    fillGrad(ctx, 0, 0, w, h, [[0, '#e9ddba'], [0.5, '#dbceaa'], [1, '#c4b88f']]);
    ctx.strokeStyle = '#5d4a37'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#b9a37d'; roundRectPath(ctx, 24, 26, 138, 192, 32); ctx.fill();
    ctx.strokeStyle = '#6a553c'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#6d593f';
    for (let y = 48; y < 206; y += 18) for (let x = 44; x < 150; x += 18) ellipse(ctx, x, y, 4.6, 4.6, '#5e4c38', 0.9);
    fillGrad(ctx, 184, 30, 360, 102, [[0, '#f6edcc'], [1, '#e8dbb8']], false);
    roundRectPath(ctx, 184, 28, 174, 76, 10); ctx.fill();
    ctx.strokeStyle = '#66543f'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#4d5148'; ctx.font = `bold 24px ${FONT.mono}`; ctx.textAlign = 'center';
    for (let i = 0; i < 9; i++) { const x = 200 + i * 18; ctx.fillText(String(76 + i * 2), x, 60); ctx.fillRect(x, 68, 2.5, 9); }
    ctx.fillStyle = '#c05e45'; ctx.fillRect(272, 68, 5, 26);
    ctx.fillStyle = '#52605a'; ctx.font = `14px ${FONT.mono}`; ctx.fillText('FM', 203, 95); ctx.fillText('AM', 326, 95);
    for (const [x, y, r] of [[234, 160, 32], [316, 160, 28]]) {
      ctx.fillStyle = '#67543f'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(250,231,185,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r - 5, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#e6d9b7'; ctx.save(); ctx.translate(x, y); ctx.rotate(0.8); ctx.fillRect(-4, -r + 4, 8, 16); ctx.restore();
    }
    ctx.fillStyle = '#695540'; ctx.font = `bold 22px ${FONT.serif}`; ctx.fillText('潮 風', 260, 224);
    ctx.font = `bold 13px ${FONT.mono}`; ctx.fillText('SHIOKAZE  ·  MODEL R-63', 292, 242);
    ellipse(ctx, 348, 40, 6, 6, '#f7d779', 0.95); ellipse(ctx, 348, 40, 15, 15, '#ffd779', 0.22);
    for (let i = 0; i < 15; i++) ellipse(ctx, 18 + (i * 53 % 345), 14 + (i * 37 % 225), 3 + (i % 7) * 2, 1.5 + (i % 4), '#6d5a42', 0.15);
  }, { aniso: 8, name: 'old-radio' });
}

export function texWindow(warm = true, seed = 107) {
  return canvasTex(256, 256, (ctx, w, h) => {
    const rng = mulberry32(seed);
    if (warm) fillGrad(ctx, 0, 0, w, h, [[0, '#ffeab0'], [0.5, '#f7d287'], [1, '#e6ad62']]);
    else fillGrad(ctx, 0, 0, w, h, [[0, '#d3eff0'], [1, '#94c4ca']]);
    if (warm) {
      ctx.fillStyle = 'rgba(200,116,72,0.45)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(80, 0); ctx.quadraticCurveTo(55, 120, 24, 256); ctx.lineTo(0, 256); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(188, 0); ctx.quadraticCurveTo(215, 130, 237, 256); ctx.lineTo(256, 256); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(126,86,55,0.4)'; ctx.fillRect(110, 150, 30, 68); ctx.beginPath(); ctx.arc(125, 140, 19, 0, TAU); ctx.fill();
      ellipse(ctx, 125, 86, 34, 34, '#fff6d0', 0.35);
      for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(128,107,67,0.13)'; ctx.fillRect(rng() * w, 0, 2 + rng() * 5, h); }
    } else {
      ellipse(ctx, 180, 70, 38, 38, '#fffbe0', 0.7);
      ctx.fillStyle = 'rgba(95,145,149,0.22)'; ctx.fillRect(0, 178, w, 78);
      ctx.strokeStyle = 'rgba(255,255,246,0.3)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(10, 150); ctx.lineTo(90, 20); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(81,69,49,0.72)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h * 0.48); ctx.lineTo(w, h * 0.48); ctx.stroke();
    ctx.strokeStyle = 'rgba(248,224,161,0.26)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(w / 2 + 6, 0); ctx.lineTo(w / 2 + 6, h); ctx.moveTo(0, h * 0.48 + 6); ctx.lineTo(w, h * 0.48 + 6); ctx.stroke();
    ctx.strokeStyle = 'rgba(59,52,38,0.75)'; ctx.lineWidth = 16; ctx.strokeRect(0, 0, w, h);
  }, { aniso: 8, name: 'window' });
}

export function texSticker(kind = 0) {
  return canvasTex(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (kind === 0) {
      fillGrad(ctx, 0, 0, w, h, [[0, '#f0d489'], [1, '#e9b860']], false);
      roundRectPath(ctx, 4, 4, w - 8, h - 8, 20); ctx.fill();
      ctx.fillStyle = '#2b5860'; ctx.font = `bold 40px ${FONT.sans}`; ctx.textAlign = 'center'; ctx.fillText('海風音楽祭', w / 2, 62);
      ctx.font = `bold 24px ${FONT.mono}`; ctx.fillText('2026.06.18  TAIYOU-U', w / 2, 99);
    } else if (kind === 1) {
      fillGrad(ctx, 0, 0, w, h, [[0, '#f5f1df'], [1, '#dae8dd']], false);
      roundRectPath(ctx, 4, 4, w - 8, h - 8, 20); ctx.fill();
      ctx.strokeStyle = '#2f6c72'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#2e6268'; ctx.font = `bold 34px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.fillText('太 阳 雨 渔 港', w / 2, 58);
      ctx.font = `bold 21px ${FONT.mono}`; ctx.fillText('TAIYOU-U FISHING PORT', w / 2, 92);
    } else {
      ctx.fillStyle = '#d55d46'; roundRectPath(ctx, 4, 4, w - 8, h - 8, 18); ctx.fill();
      ctx.fillStyle = '#f6efd8'; ctx.font = `bold 39px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.fillText('放 学 后', w / 2, 61);
      ctx.font = `bold 24px ${FONT.mono}`; ctx.fillText('AFTER SCHOOL · 17:40', w / 2, 99);
    }
    for (let i = 0; i < 8; i++) ellipse(ctx, 12 + (i * 53 % 228), 10 + (i * 31 % 100), 4 + i % 5, 2 + i % 3, '#7c8a78', 0.15);
  }, { aniso: 8, name: 'sticker' });
}
