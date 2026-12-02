// Drawing only: the garden's state and the current screen in, pixels
// out. The 1280x720 playfield is scaled to fit the window and centred.
// Flat shapes and canvas text; the beds stay the hero, the panels stay
// tidy, and every number the first criterion wants is on screen at once:
// beds at several growth stages, the gardener with the can, the seed and
// harvest inventory, and the season calendar.
import {
  VIEW, PLOT, GARDEN, BEDS, PLOTS_PER_BED, CROP_ORDER, CROPS,
  SEASONS, CAN_MAX, DAYS_PER_SEASON,
} from './config.js';
import { bedRect, stageOf, ripe } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_OVER = 'over';

// Hit regions the pointer handler shares with this painter — one source
// of truth, so a click never lands somewhere the picture did not show.
export const WELL_RECT = { x: 1000, y: 236, width: 140, height: 164 };
export const END_DAY_RECT = { x: 800, y: 444, width: 408, height: 56 };
export const SHOP = { x: 36, y: 536, width: 196, height: 64, gap: 12 };
export const BASKET_RECT = { x: 36, y: 608, width: 1028, height: 36 };

export function seedSlotRect(i) {
  return {
    x: SHOP.x + i * (SHOP.width + SHOP.gap),
    y: SHOP.y, width: SHOP.width, height: SHOP.height,
  };
}

const PALETTE = {
  panel: '#fff8e7',
  panelEdge: '#8a5a33',
  ink: '#2e2a22',
  muted: '#7a6a55',
  green: '#2e7d32',
  gold: '#f2c94c',
  soilDry: '#a9713f',
  soilWet: '#6e4423',
  bedEdge: '#7c4a21',
  grass: '#7cb342',
  skyFallback: '#bfe3f2',
};
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let mouse = { x: -1, y: -1 };
  let clock = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? '700 ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  function sky(state) {
    const season = SEASONS[state.seasonIdx];
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, season.sky[0]);
    grad.addColorStop(1, season.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Grass strip the garden sits on.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, GARDEN.y + BEDS * (PLOT.height + PLOT.gapY) + 8, VIEW.width, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, GARDEN.y + BEDS * (PLOT.height + PLOT.gapY) + 8, VIEW.width, 4);
  }

  function weatherIcon(state) {
    if (state.weather === 'hujan') return '🌧';
    if (state.weather === 'berawan') return '☁';
    return '☀';
  }

  function drawRain() {
    ctx.strokeStyle = 'rgba(70,120,180,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 60; i += 1) {
      const x = ((i * 173 + clock * 260) % 1400) - 60;
      const y = ((i * 97 + clock * 520) % 760) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 8, y + 22);
    }
    ctx.stroke();
  }

  // One plant, drawn by crop shape and growth stage: leaves first, then
  // the fruit in the crop's own colour, so every stage reads at a glance.
  function drawCrop(crop, stage, cx, cy) {
    const leaf = crop.leaf;
    const fruit = crop.fruit;
    ctx.fillStyle = leaf;
    if (stage === 0) {
      ctx.fillStyle = '#5d4037';
      for (const dx of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (stage === 1) {
      ctx.beginPath();
      ctx.ellipse(cx - 8, cy, 7, 12, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, cy, 7, 12, 0.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Stages 2-4: a bush, then buds, then fruit.
    for (const [dx, dy, r] of [[-16, 4, 11], [0, -6, 13], [16, 4, 11], [-8, 10, 10], [8, 10, 10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14);
    ctx.lineTo(cx, cy + 26);
    ctx.stroke();
    if (stage === 2) return;
    ctx.fillStyle = fruit;
    if (stage === 3) {
      for (const [dx, dy] of [[-12, -2], [10, -8], [0, 6]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // Ripe: the fruit is big and unmistakable, per crop shape.
    if (crop.shape === 'pumpkin') {
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d35400';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 12);
      ctx.quadraticCurveTo(cx, cy + 18, cx - 8, cy + 16);
      ctx.moveTo(cx + 8, cy - 12);
      ctx.quadraticCurveTo(cx, cy + 18, cx + 8, cy + 16);
      ctx.stroke();
    } else if (crop.shape === 'pepper') {
      for (const [dx, dy, rot] of [[-12, 0, -0.4], [2, -4, 0.3], [12, 4, 0.5]]) {
        ctx.save();
        ctx.translate(cx + dx, cy + dy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (crop.shape === 'berry') {
      for (const [dx, dy] of [[-14, -2], [0, -10], [14, 0], [-6, 8], [8, 8]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const [dx, dy] of [[-14, -4], [0, -10], [14, -2], [-7, 8], [9, 8]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPlot(plot, index) {
    const r = bedRect(index);
    const wet = plot.wet >= 50;
    ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
    roundRect(ctx, r.x, r.y, r.width, r.height, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bedEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (const fy of [r.y + 22, r.y + 48]) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, fy);
      ctx.lineTo(r.x + r.width - 8, fy);
      ctx.stroke();
    }
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2 - 4;
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      drawCrop(crop, stageOf(plot), cx, cy);
      if (ripe(plot)) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 4;
        roundRect(ctx, r.x - 3, r.y - 3, r.width + 6, r.height + 6, 10);
        ctx.stroke();
        ctx.fillStyle = PALETTE.gold;
        roundRect(ctx, cx - 34, r.y - 12, 68, 20, 10);
        ctx.fill();
        text('PANEN', cx, r.y + 3, 12, '#5d4037', 'center', true);
      }
    } else if (plot.wilted) {
      ctx.strokeStyle = '#9e9e9e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 12);
      ctx.lineTo(cx, cy - 10);
      ctx.lineTo(cx + 8, cy + 12);
      ctx.stroke();
      text('layu', cx, r.y + r.height - 8, 11, '#e0e0e0', 'center');
    }
    if (plot.bug > 0) {
      // The ulat: a green caterpillar curled on the plant.
      ctx.fillStyle = '#8bc34a';
      for (const [dx, dy, rr] of [[-12, -14, 7], [0, -18, 8], [12, -14, 7]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, r.y + 26 + dy + 14, rr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#33691e';
      ctx.beginPath();
      ctx.arc(cx + 18, r.y + 24, 2, 0, Math.PI * 2);
      ctx.fill();
      text('ULAT!', cx, r.y + 16, 12, '#33691e', 'center', true);
    }
    // Soil moisture bar along the plot's foot.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(r.x + 8, r.y + r.height - 10, r.width - 16, 5);
    ctx.fillStyle = '#4fc3f7';
    ctx.fillRect(r.x + 8, r.y + r.height - 10, (r.width - 16) * (plot.wet / 100), 5);
    // Hover ring so a click target is never a guess.
    if (mouse.x >= r.x && mouse.x < r.x + r.width && mouse.y >= r.y && mouse.y < r.y + r.height) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x + 1, r.y + 1, r.width - 2, r.height - 2, 8);
      ctx.stroke();
    }
  }

  function drawGardener(state) {
    // The keeper, standing by the well with the watering can in hand.
    const gx = 872;
    const gy = 258;
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 128, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: green apron over a cream shirt.
    ctx.fillStyle = '#fff3e0';
    roundRect(ctx, gx - 20, gy + 52, 40, 62, 10);
    ctx.fill();
    ctx.fillStyle = '#43a047';
    roundRect(ctx, gx - 20, gy + 78, 40, 36, 8);
    ctx.fill();
    // Head + straw hat.
    ctx.fillStyle = '#ffcc9e';
    ctx.beginPath();
    ctx.arc(gx, gy + 34, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f9d976';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 20, 30, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(gx - 16, gy + 4, 32, 14);
    // Arm out to the can.
    ctx.strokeStyle = '#ffcc9e';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(gx + 16, gy + 62);
    ctx.lineTo(gx + 44, gy + 84);
    ctx.stroke();
    // The watering can, in hand.
    ctx.fillStyle = '#42a5f5';
    roundRect(ctx, gx + 40, gy + 74, 34, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#1e88e5';
    ctx.beginPath();
    ctx.moveTo(gx + 74, gy + 80);
    ctx.lineTo(gx + 92, gy + 66);
    ctx.lineTo(gx + 92, gy + 74);
    ctx.lineTo(gx + 74, gy + 90);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#90caf9';
    ctx.fillRect(gx + 88, gy + 62, 8, 8);
    // Below the shadow, so the caption never hides behind it.
    text('Ember di tangan', gx + 52, gy + 150, 13, PALETTE.muted, 'center');
  }

  function drawWell(state) {
    const w = WELL_RECT;
    // Stone well with a little roof and a bucket.
    ctx.fillStyle = '#b0bec5';
    roundRect(ctx, w.x, w.y + 60, w.width, w.height - 60, 8);
    ctx.fill();
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#37474f';
    ctx.beginPath();
    ctx.ellipse(w.x + w.width / 2, w.y + 62, w.width / 2 - 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.ellipse(w.x + w.width / 2, w.y + 62, w.width / 2 - 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w.x + 8, w.y + 58);
    ctx.lineTo(w.x + 8, w.y + 6);
    ctx.moveTo(w.x + w.width - 8, w.y + 58);
    ctx.lineTo(w.x + w.width - 8, w.y + 6);
    ctx.stroke();
    ctx.fillStyle = '#e65100';
    ctx.beginPath();
    ctx.moveTo(w.x - 8, w.y + 14);
    ctx.lineTo(w.x + w.width / 2, w.y - 16);
    ctx.lineTo(w.x + w.width + 8, w.y + 14);
    ctx.closePath();
    ctx.fill();
    text('SUMUR — klik: isi ember', w.x + w.width / 2, w.y + w.height + 18, 13, PALETTE.ink, 'center', true);
    text(`Ember ${state.can}/${CAN_MAX}`, w.x + w.width / 2, w.y + w.height + 36, 13, PALETTE.muted, 'center');
  }

  function drawHud(state, best) {
    const season = SEASONS[state.seasonIdx];
    // Top strip.
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    roundRect(ctx, 24, 10, VIEW.width - 48, 76, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('🌱 KEBUN NUSA', 44, 44, 30, PALETTE.green, 'left', true);
    text('Taman Empat Musim', 44, 68, 14, PALETTE.muted, 'left');
    text(`🪙 ${state.coins} koin`, 300, 44, 26, '#b8860b', 'left', true);
    text(`Panen ${state.picked} · Terbaik ${best}`, 300, 68, 14, PALETTE.muted, 'left');
    // The season title sits left-aligned clear of the coins, not centred
    // over them: long coin totals used to run into it.
    text(`${season.name} · Hari ${state.dayInSeason}/${DAYS_PER_SEASON} · ${weatherIcon(state)} ${state.weather}`, 480, 40, 22, PALETTE.ink, 'left', true);
    text(season.blurb, 640, 66, 14, PALETTE.muted, 'center');
    // The can gauge: six drops, filled or empty, with the count clear of them.
    text('Ember', 1080, 40, 16, PALETTE.ink, 'left', true);
    for (let i = 0; i < CAN_MAX; i += 1) {
      ctx.fillStyle = i < state.can ? '#42a5f5' : '#cfd8dc';
      ctx.beginPath();
      ctx.arc(1108 + i * 18, 62, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    text(`${state.can}/${CAN_MAX}`, 1224, 68, 14, PALETTE.muted, 'left');
  }

  function drawCalendar(state) {
    const season = SEASONS[state.seasonIdx];
    const x = 800;
    const y = 104;
    const w = 408;
    const h = 100;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(`📅 ${season.name} — Hari ${state.dayInSeason} dari ${DAYS_PER_SEASON}`, x + 16, y + 28, 18, PALETTE.ink, 'left', true);
    // Seven day dots: done, today, to come.
    for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
      const dx = x + 24 + (d - 1) * 52;
      ctx.fillStyle = d < state.dayInSeason ? PALETTE.green : d === state.dayInSeason ? PALETTE.gold : '#e0d6c2';
      ctx.beginPath();
      ctx.arc(dx, y + 56, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = d === state.dayInSeason ? '#8a5a33' : 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(String(d), dx, y + 61, 13, d === state.dayInSeason ? '#5d4037' : '#ffffff', 'center', true);
    }
    const fav = CROPS[season.favourite];
    text(`Musim favorit: ${fav.name} bayar 2×`, x + 16, y + 88, 15, '#b8860b', 'left', true);
    text(`Tahun: hari ${state.day}/28`, x + w - 16, y + 88, 14, PALETTE.muted, 'right');
  }

  function drawShop(state) {
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const crop = CROPS[id];
      const r = seedSlotRect(i);
      const picked = state.seed === id;
      ctx.fillStyle = picked ? '#e8f5e9' : PALETTE.panel;
      roundRect(ctx, r.x, r.y, r.width, r.height, 10);
      ctx.fill();
      ctx.strokeStyle = picked ? PALETTE.green : PALETTE.panelEdge;
      ctx.lineWidth = picked ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(r.x + 20, r.y + 20, 9, 0, Math.PI * 2);
      ctx.fill();
      text(crop.name, r.x + 36, r.y + 26, 17, PALETTE.ink, 'left', true);
      text(`×${state.seeds[id]} benih`, r.x + 36, r.y + 48, 13, PALETTE.muted, 'left');
      text(`${crop.days} hari`, r.x + r.width - 10, r.y + 26, 13, PALETTE.muted, 'right');
      // The BELI pill: the buy zone, labelled, with its price.
      ctx.fillStyle = '#ef6c00';
      roundRect(ctx, r.x + 118, r.y + 34, 66, 22, 11);
      ctx.fill();
      text(`BELI ${crop.seedCost}`, r.x + 151, r.y + 50, 12, '#ffffff', 'center', true);
    }
    // Harvest basket strip.
    const b = BASKET_RECT;
    ctx.fillStyle = 'rgba(255,248,231,0.92)';
    roundRect(ctx, b.x, b.y, b.width, b.height, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text('🧺 PANEN:', b.x + 14, b.y + 24, 15, PALETTE.ink, 'left', true);
    let bx = b.x + 110;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(bx, b.y + 18, 7, 0, Math.PI * 2);
      ctx.fill();
      text(`${crop.name} ×${state.basket[id]}`, bx + 12, b.y + 23, 14, PALETTE.ink, 'left');
      bx += 108 + crop.name.length * 4;
    }
    // Keys, bottom right.
    text('1–5 benih · W ember · H tangan · R isi ember · N akhiri hari · P jeda · M suara', 640, 688, 14, PALETTE.muted, 'center');
  }

  function drawEndDayButton() {
    const b = END_DAY_RECT;
    ctx.fillStyle = '#2e7d32';
    roundRect(ctx, b.x, b.y, b.width, b.height, 12);
    ctx.fill();
    text('🌙 AKHIRI HARI  (N)', b.x + b.width / 2, b.y + 36, 22, '#ffffff', 'center', true);
  }

  function drawToast(state) {
    if (!state.toast) return;
    const t = state.toast.text;
    ctx.font = `16px ${FONT}`;
    const w = Math.min(760, ctx.measureText(t).width + 36);
    ctx.fillStyle = 'rgba(46,42,34,0.9)';
    roundRect(ctx, (VIEW.width - w) / 2, 496, w, 32, 16);
    ctx.fill();
    text(t, VIEW.width / 2, 518, 16, '#ffffff', 'center');
  }

  function drawSparks(state) {
    for (const p of state.sparks) {
      const alpha = Math.max(0, 1 - p.age / p.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.kind === 'drop' ? '#4fc3f7' : p.kind === 'coin' ? PALETTE.gold : '#7ed957';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.kind === 'coin' ? 5 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const lineH = 32;
    const height = 150 + lines.length * lineH + 64;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    ctx.fillStyle = 'rgba(30,25,18,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, width, height, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.stroke();
    text(title, VIEW.width / 2, y + 64, 40, PALETTE.green, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], VIEW.width / 2, y + 120 + i * lineH, 20, PALETTE.muted, 'center');
    }
    text(prompt, VIEW.width / 2, y + height - 30, 20, '#b8860b', 'center', true);
  }

  /** Paint one frame: the garden, then the HUD, shop and any panel. */
  function draw(state, screen, best, dt) {
    clock += dt || 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.skyFallback;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    sky(state);
    for (let i = 0; i < state.plots.length; i += 1) drawPlot(state.plots[i], i);
    drawGardener(state);
    drawWell(state);
    drawCalendar(state);
    drawEndDayButton();
    drawHud(state, best);
    drawShop(state);
    drawSparks(state);
    drawToast(state);
    if (state.weather === 'hujan' && screen === SCREEN_PLAY) drawRain();
    if (screen === SCREEN_TITLE) {
      drawPanel('KEBUN NUSA', [
        'Tanam benih, siram dengan ember, panen saat SIAP PANEN.',
        'Empat musim × 7 hari — tiap musim membayar 2× untuk tanaman favoritnya.',
        'Hujan menyiram gratis · panas mengeringkan cepat · ulat makan tanaman yang diabaikan.',
        `Skor terbaik: ${best} koin`,
      ], 'Tekan Spasi atau klik untuk mulai');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', ['Bedenganmu menunggu dengan sabar.'], 'Tekan P untuk lanjut');
    } else if (screen === SCREEN_SUMMARY && state.dayCard) {
      const c = state.dayCard;
      const lines = [
        `${c.grew} tanaman tumbuh · ${c.lost} tanaman dimakan ulat · +${c.earned} koin`,
        `Besok: ${c.weather} di ${c.season}.`,
      ];
      if (c.seasonChanged) lines.push(`Musim berganti — favorit baru: ${CROPS[SEASONS[(state.seasonIdx)].favourite].name} bayar 2×!`);
      drawPanel(`Hari ${c.day} selesai`, lines, 'Tekan Spasi atau klik — lanjut berkebun');
    } else if (screen === SCREEN_OVER) {
      drawPanel('🌻 Panen Raya Selesai!', [
        `Setahun penuh berkebun: ${state.earned} koin terkumpul.`,
        `${state.picked} tanaman dipanen dari kebunmu.`,
        `Skor terbaik: ${best} koin`,
      ], 'Tekan Spasi atau klik — tanam musim baru');
    }
  }

  function setMouse(x, y) {
    mouse = { x, y };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, setMouse };
}
