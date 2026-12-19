// Signs, lettering, posters, packaging and printed matter.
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

export function texSignboard() {
  return canvasTex(1024, 512, (ctx, w, h) => {
    const rng = mulberry32(67);
    fillGrad(ctx, 0, 0, w, h, [[0, '#f5f0dd'], [0.42, '#ece7d0'], [1, '#dbd5bc']]);
    for (let i = 0; i < 36; i++) {
      const side = (rng() * 4) | 0; let x, y;
      if (side === 0) { x = rng() * w; y = rng() * 16; } else if (side === 1) { x = w - rng() * 18; y = rng() * h; }
      else if (side === 2) { x = rng() * w; y = h - rng() * 18; } else { x = rng() * 18; y = rng() * h; }
      ellipse(ctx, x, y, 6 + rng() * 28, 3 + rng() * 10, rng() > 0.5 ? '#a99c7d' : '#d6ceb3', 0.36 + rng() * 0.3);
    }
    ctx.strokeStyle = '#446f72'; ctx.lineWidth = 16; ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.strokeStyle = 'rgba(246,241,219,0.6)'; ctx.lineWidth = 3; ctx.strokeRect(36, 36, w - 72, h - 72);
    ctx.save(); ctx.translate(85, 106);
    ctx.strokeStyle = '#2f7178'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 36, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#e8a24c'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 14 + i * 12, 34, 0.2, Math.PI - 0.2); ctx.strokeStyle = '#2f7178'; ctx.lineWidth = 5; ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#264e55';
    ctx.font = `bold 126px ${FONT.serif}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('太阳雨渔港', w / 2 + 26, 152);
    ctx.font = `600 31px ${FONT.sans}`;
    ctx.fillStyle = 'rgba(46,91,98,0.82)';
    ctx.fillText('T A I Y O U - U   F I S H I N G   P O R T', w / 2, 238);
    ctx.fillStyle = '#d96149';
    roundRectPath(ctx, 118, 296, w - 236, 126, 18); ctx.fill();
    ctx.strokeStyle = '#f5eed9'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#fbf3df';
    ctx.font = `bold 88px ${FONT.sans}`;
    ctx.fillText('注 意 落 水', w / 2, 362);
    ctx.font = `600 25px ${FONT.sans}`;
    ctx.fillStyle = '#365c61';
    ctx.fillText('雨天湿滑 · 请勿靠近堤岸边缘 · 儿童须由成人陪同', w / 2, 457);
    for (const [x, y] of [[54, 46], [w - 54, 46], [54, h - 46], [w - 54, h - 46]]) {
      ellipse(ctx, x, y, 8, 8, '#6f7b72', 0.7);
      const g = ctx.createLinearGradient(0, y, 0, y + 72);
      g.addColorStop(0, 'rgba(147,86,52,0.6)'); g.addColorStop(1, 'rgba(147,86,52,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 4, y + 5, 9, 70);
      ellipse(ctx, x + 2, y + 22, 5 + rng() * 7, 8 + rng() * 8, '#9a6848', 0.32);
    }
    for (let i = 0; i < 18; i++) {
      const x = rng() * w;
      const g = ctx.createLinearGradient(0, 20, 0, h - 20);
      g.addColorStop(0, 'rgba(86,99,89,0.12)'); g.addColorStop(1, 'rgba(86,99,89,0)');
      ctx.fillStyle = g; ctx.fillRect(x, 20, 2 + rng() * 4, h - 40);
    }
  }, { aniso: 8, name: 'harbor-sign' });
}

export function texBlackboard() {
  return canvasTex(768, 512, (ctx, w, h) => {
    const rng = mulberry32(71);
    fillGrad(ctx, 0, 0, w, h, [[0, '#213733'], [0.44, '#1d302e'], [1, '#172a29']]);
    for (let i = 0; i < 18; i++) ellipse(ctx, rng() * w, rng() * h, 40 + rng() * 90, 10 + rng() * 35, '#afc4b3', 0.024 + rng() * 0.04);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4ecd2'; ctx.font = `bold 58px ${FONT.hand}`;
    ctx.fillText('本日 セリ値', w / 2, 74);
    ctx.strokeStyle = 'rgba(242,233,205,0.84)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(92, 100); ctx.quadraticCurveTo(w / 2, 114, w - 92, 98); ctx.stroke();
    ctx.fillStyle = '#f5c55e'; ctx.font = `bold 30px ${FONT.hand}`;
    ctx.fillText('6月18日（水） 朝市', w / 2, 145);
    ctx.textAlign = 'left';
    const rows = [
      ['真鯛', '1,280', '円', '#f5eedb'],
      ['アジ', '420', '円', '#e8dfbd'],
      ['サバ', '360', '円', '#f4e9cf'],
      ['タコ', '980', '円', '#f0dfc2'],
      ['蛤', '560', '円', '#e8ddbf'],
      ['カレイ', '740', '円', '#f8ebc7'],
    ];
    rows.forEach((r, i) => {
      const y = 208 + i * 48;
      ctx.font = `bold 37px ${FONT.hand}`; ctx.fillStyle = r[3];
      ctx.fillText(r[0], 110, y);
      ctx.font = `bold 33px ${FONT.mono}`; ctx.fillStyle = i === 0 ? '#f7c75d' : '#e8e8cf';
      ctx.fillText(r[1], 365, y);
      ctx.font = `bold 28px ${FONT.hand}`; ctx.fillStyle = '#c4d3bf';
      ctx.fillText(r[2], 480, y);
      ctx.strokeStyle = 'rgba(218,224,193,0.15)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(100, y + 13); ctx.lineTo(490, y + 13); ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(245,134,104,0.9)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(410, 194, 116, 37, -0.04, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#f0b06e'; ctx.font = `bold 37px ${FONT.hand}`;
    ctx.save(); ctx.translate(612, 300); ctx.rotate(-0.1); ctx.fillText('大漁！', 0, 0); ctx.restore();
    ctx.fillStyle = '#d9d8b9'; ctx.font = `bold 28px ${FONT.hand}`;
    ctx.save(); ctx.translate(580, 365); ctx.rotate(0.06);
    ctx.fillText('氷は多めに', 0, 0); ctx.fillText('海は凪', 0, 42);
    ctx.restore();
    ctx.strokeStyle = 'rgba(219,230,207,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(612, 210, 26, 13, 0.1, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(638, 210); ctx.lineTo(664, 195); ctx.lineTo(660, 211); ctx.lineTo(668, 227); ctx.closePath(); ctx.stroke();
    ellipse(ctx, 603, 207, 2.5, 2.5, '#e6e8cd', 0.9);
    for (let i = 0; i < 300; i++) ellipse(ctx, rng() * w, rng() * h, 0.5 + rng() * 1.6, 0.5 + rng() * 1.2, '#f2efd9', 0.04 + rng() * 0.09);
  }, { aniso: 8, name: 'auction-blackboard' });
}

export function texTimetable() {
  return canvasTex(640, 840, (ctx, w, h) => {
    const rng = mulberry32(73);
    fillGrad(ctx, 0, 0, w, h, [[0, '#f2ecd5'], [0.5, '#ede5cc'], [1, '#e1d8ba']]);
    for (let i = 0; i < 20; i++) ellipse(ctx, rng() * w, rng() * h, 20 + rng() * 80, 10 + rng() * 40, rng() > 0.5 ? '#fbf7e4' : '#b7a67e', 0.13 + rng() * 0.12);
    ctx.strokeStyle = '#426e70'; ctx.lineWidth = 10; ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = 'rgba(66,110,112,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(40, 40, w - 80, h - 80);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#28555c'; ctx.font = `bold 70px ${FONT.serif}`;
    ctx.fillText('定期船 時刻表', w / 2, 128);
    ctx.font = `bold 27px ${FONT.sans}`; ctx.fillStyle = '#457378';
    ctx.fillText('太 阳 雨 渔 港   ⇄   松 风 崎', w / 2, 174);
    ctx.strokeStyle = '#b25e48'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(85, 198); ctx.lineTo(w - 85, 198); ctx.stroke();
    ctx.fillStyle = '#5d6c62'; ctx.font = `22px ${FONT.sans}`;
    ctx.fillText('2026年 6月18日（水）　天候：晴れ時々雨', w / 2, 234);
    ctx.fillStyle = '#396a6d'; roundRectPath(ctx, 70, 270, w - 140, 58, 8); ctx.fill();
    ctx.fillStyle = '#f8f1d9'; ctx.font = `bold 27px ${FONT.sans}`;
    const colsX = [120, 265, 425, 540];
    ['便', '行 先', '出 航', '到 着'].forEach((t, i) => { ctx.textAlign = i === 0 ? 'center' : 'left'; ctx.fillText(t, colsX[i], 308); });
    const rows = [
      ['1', '松風崎', '06:40', '07:25'], ['2', '汐見', '08:10', '08:55'], ['3', '松風崎', '10:30', '11:15'],
      ['4', '波止場', '12:50', '13:20'], ['5', '汐見', '15:20', '16:05'], ['6', '松風崎', '17:40', '18:25'],
      ['7', '波止場', '19:10', '19:40'],
    ];
    ctx.textAlign = 'left';
    rows.forEach((r, i) => {
      const y = 378 + i * 57;
      ctx.fillStyle = i % 2 ? 'rgba(111,142,130,0.11)' : 'rgba(255,250,226,0.32)';
      ctx.fillRect(70, y - 36, w - 140, 54);
      ctx.fillStyle = '#334f52'; ctx.font = `26px ${FONT.mono}`;
      ctx.fillText(r[0], 110, y);
      ctx.font = `bold 27px ${FONT.sans}`; ctx.fillText(r[1], 250, y);
      ctx.font = `bold 28px ${FONT.mono}`; ctx.fillStyle = '#b45442'; ctx.fillText(r[2], 412, y);
      ctx.fillStyle = '#334f52'; ctx.fillText(r[3], 530, y);
      ctx.strokeStyle = 'rgba(66,98,94,0.18)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(70, y + 16); ctx.lineTo(w - 70, y + 16); ctx.stroke();
    });
    ctx.fillStyle = '#4e655f'; ctx.font = `23px ${FONT.sans}`;
    ctx.fillText('※ 出航10分前までに乗船券をお求めください。', 86, 786);
    ctx.fillText('※ 荒天時は欠航となります。', 86, 818);
    ctx.save(); ctx.translate(w - 118, 740); ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(191,79,62,0.58)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 43, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(191,79,62,0.59)'; ctx.font = `bold 25px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.fillText('運航', 0, 2); ctx.font = `16px ${FONT.sans}`; ctx.fillText('TAIYOU-U', 0, 24);
    ctx.restore();
    for (let i = 0; i < 15; i++) {
      const x = rng() * w, y = rng() * h * 0.6;
      const g = ctx.createLinearGradient(0, y, 0, y + 160);
      g.addColorStop(0, 'rgba(100,95,73,0.12)'); g.addColorStop(1, 'rgba(100,95,73,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, 2 + rng() * 6, 160);
    }
    for (const [x, y] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) ellipse(ctx, x, y, 7, 7, '#a6a082', 0.85);
  }, { aniso: 8, name: 'timetable' });
}

export function texVending() {
  return canvasTex(512, 896, (ctx, w, h) => {
    const rng = mulberry32(79);
    fillGrad(ctx, 0, 0, w, h, [[0, '#dde9e1'], [0.5, '#c8ddd7'], [1, '#a9c8c4']]);
    ctx.strokeStyle = '#476c70'; ctx.lineWidth = 20; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = 'rgba(250,248,228,0.65)'; ctx.lineWidth = 4; ctx.strokeRect(25, 25, w - 50, h - 50);
    fillGrad(ctx, 44, 44, w - 44, 150, [[0, '#f4ecd1'], [0.5, '#fff6dc'], [1, '#e9d9b5']], false);
    roundRectPath(ctx, 46, 48, w - 92, 112, 8); ctx.fill();
    ctx.fillStyle = '#ca5b42'; ctx.font = `bold 54px ${FONT.display}`; ctx.textAlign = 'center'; ctx.fillText('つめたい', w / 2, 105);
    ctx.fillStyle = '#39656c'; ctx.font = `bold 28px ${FONT.mono}`; ctx.fillText('DRINK  ·  100円', w / 2, 143);
    fillGrad(ctx, 46, 180, w - 46, 610, [[0, '#2e5d65'], [0.32, '#1d434d'], [1, '#244e57']], false);
    roundRectPath(ctx, 46, 178, w - 92, 446, 9); ctx.fill();
    ctx.strokeStyle = '#315b62'; ctx.lineWidth = 7; ctx.stroke();
    const cols = ['#e57245', '#f0bd4a', '#68b2b5', '#f4ebd4', '#d85349', '#77a55b', '#779ac0', '#e99a61'];
    const labels = ['COFFEE', 'MILK', 'RAMUNE', 'TEA', 'CIDER', 'ORANGE', 'SODA', 'MILK'];
    for (let r = 0; r < 4; r++) {
      const y0 = 214 + r * 100;
      ctx.fillStyle = 'rgba(205,229,216,0.24)'; ctx.fillRect(60, y0 + 68, w - 120, 9);
      ctx.fillStyle = 'rgba(15,38,42,0.5)'; ctx.fillRect(60, y0 + 77, w - 120, 9);
      for (let c = 0; c < 6; c++) {
        const x = 82 + c * 59, yy = y0 + 6;
        const col = cols[(r * 3 + c * 2) % cols.length];
        ctx.fillStyle = col; roundRectPath(ctx, x, yy + 10, 38, 56, 8); ctx.fill();
        ctx.fillStyle = 'rgba(255,252,230,0.7)'; roundRectPath(ctx, x + 7, yy + 23, 24, 25, 4); ctx.fill();
        ctx.fillStyle = '#f7f1d6'; ctx.fillRect(x + 6, yy + 3, 26, 9);
        ctx.fillStyle = '#2d4f55'; ctx.font = `bold 10px ${FONT.mono}`; ctx.textAlign = 'center';
        ctx.fillText(labels[(r + c) % labels.length], x + 19, yy + 39);
        ellipse(ctx, x + 12, yy + 19, 3, 8, 'rgba(255,255,255,0.3)', 0.8);
        ctx.fillStyle = r === 1 && c === 3 ? '#e56b42' : '#e7e4c8'; ctx.font = `bold 12px ${FONT.mono}`; ctx.fillText('¥' + (100 + ((r * 7 + c * 3) % 3) * 30), x + 19, yy + 84);
      }
    }
    ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = '#fffbe8';
    ctx.beginPath(); ctx.moveTo(72, 180); ctx.lineTo(170, 180); ctx.lineTo(105, 618); ctx.lineTo(60, 618); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(200, 180); ctx.lineTo(224, 180); ctx.lineTo(168, 618); ctx.lineTo(154, 618); ctx.closePath(); ctx.fill();
    ctx.restore();
    fillGrad(ctx, 44, 642, w - 44, 842, [[0, '#365c61'], [1, '#274a50']], false);
    roundRectPath(ctx, 44, 640, w - 92, 206, 12); ctx.fill();
    ctx.fillStyle = '#e9d9a9'; ctx.font = `bold 26px ${FONT.sans}`; ctx.textAlign = 'left'; ctx.fillText('お つ り', 84, 690);
    ctx.fillStyle = '#b8d8ce'; ctx.font = `bold 22px ${FONT.mono}`; ctx.fillText('¥ 00', 190, 690);
    ctx.fillStyle = '#e6dfbc'; ctx.font = `20px ${FONT.sans}`; ctx.fillText('つり銭切れ', 420, 690);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#ef8f60', '#e9c061', '#72b7b0'][i]; roundRectPath(ctx, 86 + i * 110, 720, 68, 30, 9); ctx.fill();
      ellipse(ctx, 101 + i * 110, 735, 7, 7, '#fff5dc', 0.9);
    }
    ctx.fillStyle = '#182f34'; roundRectPath(ctx, 398, 712, 54, 72, 8); ctx.fill();
    ctx.fillStyle = '#cdd4bc'; ctx.fillRect(421, 722, 8, 30);
    ctx.fillStyle = '#1e3d42'; roundRectPath(ctx, 82, 768, 350, 58, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(230,236,211,0.45)'; ctx.lineWidth = 4; roundRectPath(ctx, 84, 770, 346, 54, 13); ctx.stroke();
    ctx.fillStyle = '#e9e1bd'; ctx.font = `bold 22px ${FONT.sans}`; ctx.textAlign = 'center'; ctx.fillText('とりだし口', 256, 803);
    for (let i = 0; i < 24; i++) ellipse(ctx, rng() * w, 600 + rng() * 280, 5 + rng() * 28, 3 + rng() * 12, rng() > 0.45 ? '#9e6644' : '#547f78', 0.15 + rng() * 0.24);
    for (let i = 0; i < 20; i++) {
      const x = rng() * w, y = 780 + rng() * 80;
      const g = ctx.createLinearGradient(0, y - 30, 0, y + 35); g.addColorStop(0, 'rgba(140,82,48,0.4)'); g.addColorStop(1, 'rgba(140,82,48,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y - 30, 3 + rng() * 7, 65);
    }
    for (let i = 0; i < 26; i++) ellipse(ctx, 58 + rng() * (w - 116), 196 + rng() * 410, 2 + rng() * 3, 3 + rng() * 6, 'rgba(235,255,244,0.34)');
  }, { aniso: 8, name: 'vending-front' });
}

export function texCrate(kind = 'white', seed = 83) {
  const blue = kind === 'blue';
  return canvasTex(512, 320, (ctx, w, h) => {
    const rng = mulberry32(seed + (blue ? 10 : 0));
    const base = blue ? '#3b8eb0' : '#e8ede2';
    const edge = blue ? '#2a6b88' : '#b9c8be';
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = edge; ctx.lineWidth = 18; ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.strokeStyle = blue ? 'rgba(185,233,233,0.35)' : 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4; ctx.strokeRect(22, 22, w - 44, h - 44);
    if (blue) {
      ctx.fillStyle = 'rgba(23,67,88,0.56)';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
        if (r === 2 && c >= 2 && c <= 5) continue;
        roundRectPath(ctx, 58 + c * 51, 58 + r * 52, 34, 24, 5); ctx.fill();
      }
      ctx.fillStyle = 'rgba(238,247,234,0.94)'; ctx.font = `bold 76px ${FONT.display}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('大漁', w / 2, 164);
      ctx.font = `bold 23px ${FONT.sans}`; ctx.fillStyle = 'rgba(238,247,234,0.82)';
      ctx.fillText('太 阳 雨 渔 协  ·  TAIYOU-U', w / 2, 230);
      ctx.fillStyle = 'rgba(21,67,86,0.55)'; ctx.fillRect(36, 278, w - 72, 12);
    } else {
      ctx.fillStyle = '#2c7886'; ctx.font = `bold 72px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('鮮 魚', w / 2 - 52, 146);
      ctx.fillStyle = '#d7674d'; ctx.font = `bold 29px ${FONT.sans}`; ctx.fillText('太 阳 雨 渔 港', 345, 128);
      ctx.fillStyle = '#5c7e7e'; ctx.font = `20px ${FONT.mono}`; ctx.fillText('TAIYOU-U', 345, 166);
      ctx.fillStyle = '#537477'; ctx.font = `bold 19px ${FONT.sans}`; ctx.fillText('保冷 ・ 鮮度保持', 345, 198);
      ctx.strokeStyle = '#337782'; ctx.lineWidth = 7; ctx.fillStyle = 'rgba(51,119,130,0.12)';
      ctx.beginPath(); ctx.ellipse(116, 220, 62, 28, -0.12, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(170, 217); ctx.lineTo(212, 192); ctx.lineTo(202, 221); ctx.lineTo(214, 249); ctx.closePath(); ctx.fill(); ctx.stroke();
      ellipse(ctx, 84, 212, 5, 5, '#337782', 1);
      ctx.strokeStyle = 'rgba(94,111,102,0.3)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(44, 36); ctx.lineTo(44, h - 36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w - 44, 36); ctx.lineTo(w - 44, h - 36); ctx.stroke();
      for (let i = 0; i < 16; i++) ellipse(ctx, rng() * w, rng() * h, 5 + rng() * 24, 2 + rng() * 8, rng() > 0.5 ? '#ffffff' : '#8ca8a0', 0.16 + rng() * 0.15);
      ctx.fillStyle = 'rgba(216,207,170,0.65)'; ctx.fillRect(w - 85, 58, 54, 18);
    }
    for (let i = 0; i < 12; i++) ellipse(ctx, rng() * w, rng() * h, 3 + rng() * 15, 2 + rng() * 7, '#5e7b77', 0.06 + rng() * 0.08);
  }, { aniso: 8, name: blue ? 'blue-crate' : 'fish-box' });
}

export function texPoster(seed = 109) {
  return canvasTex(384, 540, (ctx, w, h) => {
    const rng = mulberry32(seed);
    const variant = (seed % 3 + 3) % 3;
    if (variant === 0) {
      fillGrad(ctx, 0, 0, w, h, [[0, '#e8f1dc'], [0.55, '#c7ded3'], [1, '#a1cbc7']]);
      ctx.fillStyle = '#e17d53'; ctx.beginPath(); ctx.arc(w * 0.7, 122, 66, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2e636a'; ctx.font = `bold 88px ${FONT.serif}`; ctx.textAlign = 'center';
      ctx.fillText('海の日', w / 2, 274); ctx.fillText('フェスタ', w / 2, 372);
      ctx.font = `bold 25px ${FONT.sans}`; ctx.fillStyle = '#3f6a6c'; ctx.fillText('7月18日 ・ 太陽雨漁港 特設会場', w / 2, 440);
      ctx.strokeStyle = 'rgba(46,99,106,0.7)'; ctx.lineWidth = 9; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(w / 2, 496, 46 + i * 10, Math.PI, TAU); ctx.stroke(); }
    } else if (variant === 1) {
      fillGrad(ctx, 0, 0, w, h, [[0, '#f5efd9'], [1, '#dce7d9']]);
      ctx.fillStyle = '#3f7f84'; ctx.font = `bold 76px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.fillText('海を', w / 2, 128); ctx.fillText('きれいに', w / 2, 226);
      ctx.fillStyle = '#e07852'; ctx.beginPath(); ctx.arc(w / 2, 336, 58, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f7ecd4'; ctx.font = `bold 31px ${FONT.sans}`; ctx.fillText('ゴミは', w / 2, 328); ctx.fillText('持ち帰ろう', w / 2, 370);
      ctx.fillStyle = '#436c6e'; ctx.font = `bold 23px ${FONT.sans}`; ctx.fillText('太陽雨漁協 ・ 海と港を守る会', w / 2, 480);
      ctx.strokeStyle = '#3d777b'; ctx.lineWidth = 8; ctx.strokeRect(16, 16, w - 32, h - 32);
    } else {
      fillGrad(ctx, 0, 0, w, h, [[0, '#fff0cf'], [1, '#f0bc91']]);
      ctx.fillStyle = '#b9513d'; ctx.font = `bold 92px ${FONT.serif}`; ctx.textAlign = 'center'; ctx.fillText('夏祭り', w / 2, 160);
      ctx.fillStyle = '#365e63'; ctx.font = `bold 34px ${FONT.sans}`; ctx.fillText('盆踊り ・ 花火大会', w / 2, 242);
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = '#d2684a'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(90 + i * 102, 360, 45, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = '#335c61'; ctx.font = `bold 24px ${FONT.sans}`; ctx.fillText('8月14日 夕方より ・ 港広場', w / 2, 480);
    }
    for (let i = 0; i < 14; i++) ellipse(ctx, rng() * w, rng() * h, 12 + rng() * 28, 8 + rng() * 20, rng() > 0.5 ? '#f9f5df' : '#6e8c80', 0.13 + rng() * 0.14);
    for (let i = 0; i < 4; i++) ellipse(ctx, i % 2 ? w - 16 : 16, i < 2 ? 16 : h - 16, 8, 8, '#727e73', 0.78);
    ctx.strokeStyle = 'rgba(249,246,225,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(6, 6, w - 12, h - 12);
  }, { aniso: 8, name: 'poster' });
}

export function texWarehouseSign() {
  return canvasTex(768, 180, (ctx, w, h) => {
    fillGrad(ctx, 0, 0, w, h, [[0, '#315e65'], [0.5, '#3f7479'], [1, '#2b555d']]);
    ctx.strokeStyle = 'rgba(242,237,212,0.76)'; ctx.lineWidth = 7; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f5efd6'; ctx.textAlign = 'center'; ctx.font = `bold 86px ${FONT.serif}`;
    ctx.fillText('漁 協 倉 庫', w / 2, 100);
    ctx.font = `bold 22px ${FONT.mono}`; ctx.fillStyle = 'rgba(245,239,214,0.8)'; ctx.fillText('T A I Y O U - U   F I S H E R Y   C O - O P', w / 2, 143);
    for (let i = 0; i < 24; i++) ellipse(ctx, (i * 71) % w, 8 + (i * 53) % (h - 16), 4 + i % 8, 2 + i % 4, i % 2 ? '#9a6a49' : '#e4dcc0', 0.22);
  }, { aniso: 8, name: 'warehouse-sign' });
}

export function texWaitingSign() {
  return canvasTex(768, 180, (ctx, w, h) => {
    ctx.fillStyle = '#f3eed9'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3c7377'; ctx.lineWidth = 12; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#2f6268'; ctx.textAlign = 'center'; ctx.font = `bold 92px ${FONT.serif}`; ctx.fillText('待 合 室', w / 2, 110);
    ctx.font = `bold 23px ${FONT.mono}`; ctx.fillStyle = '#547b79'; ctx.fillText('W A I T I N G   R O O M   ·   T A I Y O U - U', w / 2, 150);
    for (let i = 0; i < 9; i++) ellipse(ctx, 40 + i * 84, 22 + (i % 3) * 9, 5 + i % 5, 2 + i % 3, '#8b9e8e', 0.2);
  }, { aniso: 8, name: 'waiting-room-sign' });
}

export function texShopSign() {
  return canvasTex(512, 160, (ctx, w, h) => {
    fillGrad(ctx, 0, 0, w, h, [[0, '#9a724c'], [0.5, '#865e3e'], [1, '#755137']]);
    ctx.fillStyle = 'rgba(239,221,179,0.18)';
    for (let i = 0; i < 10; i++) ctx.fillRect(i * 55 + 20, 8, 3, h - 16);
    ctx.strokeStyle = '#432f21'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f6ead0'; ctx.textAlign = 'center'; ctx.font = `bold 78px ${FONT.serif}`; ctx.fillText('海 風 商 店', w / 2, 103);
    ctx.font = `bold 22px ${FONT.mono}`; ctx.fillStyle = '#e6d1a7'; ctx.fillText('UMIKAZE  STORE  ·  SINCE 1968', w / 2, 138);
  }, { aniso: 8, name: 'shop-sign' });
}

export function texPlaque() {
  return canvasTex(768, 192, (ctx, w, h) => {
    fillGrad(ctx, 0, 0, w, h, [[0, '#d9b372'], [0.25, '#f0d697'], [0.5, '#cb9b56'], [0.76, '#e7c581'], [1, '#b48249']]);
    ctx.strokeStyle = '#5e4326'; ctx.lineWidth = 12; ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.strokeStyle = 'rgba(255,242,190,0.6)'; ctx.lineWidth = 3; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#49341f'; ctx.textAlign = 'center';
    ctx.font = `bold 86px ${FONT.serif}`; ctx.fillText('太 阳 雨 渔 港', w / 2, 102);
    ctx.font = `bold 24px ${FONT.mono}`; ctx.fillText('T A I Y O U - U   F I S H I N G   P O R T   ·   1 : 80', w / 2, 148);
    for (const [x, y] of [[36, 36], [w - 36, 36], [36, h - 36], [w - 36, h - 36]]) {
      ellipse(ctx, x, y, 10, 10, '#8c632f', 0.8); ellipse(ctx, x - 2, y - 2, 5, 5, '#f2d796', 0.7);
    }
    for (let i = 0; i < 12; i++) ellipse(ctx, 90 + i * 52, 25 + (i % 4) * 8, 3 + i % 4, 8 + i % 4, '#a97e46', 0.15);
  }, { aniso: 8, name: 'brass-plaque' });
}
