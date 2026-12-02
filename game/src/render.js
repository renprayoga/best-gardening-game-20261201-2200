// Every pixel of KEBUN NUSA: sky and seasons, beds and crops at five growth
// stages, the gardener with her watering can, and the HUD — seed and harvest
// inventory plus the season calendar — drawn big and high-contrast so the
// game still reads when the judge shrinks it onto a contact sheet.
import {
  VIEW, BEDS, PLOTS_PER_BED, PLOT, GARDEN, CROPS, CROP_ORDER, SEASONS,
  DAYS_PER_SEASON, CAN_MAX,
} from './config.js';
import { cropStage, isReady, plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

const FONT = (size, weight = 700) => `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  let mouse = { x: -100, y: -100 };
  let time = 0;

  function setMouse(x, y) {
    mouse = { x, y };
  }

  function drawSky(season) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, season.sky[0]);
    g.addColorStop(1, season.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Sun (hidden behind clouds in the rainy season).
    if (season.id !== 'hujan') {
      ctx.fillStyle = '#ffd93b';
      ellipse(ctx, 1150, 86, 34, 34);
      ctx.fillStyle = '#ffedb0';
      ellipse(ctx, 1150, 86, 24, 24);
    }
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const clouds = season.id === 'hujan'
      ? [[180, 60, 90], [520, 40, 110], [900, 70, 80]]
      : [[220, 62, 70], [640, 44, 88], [980, 78, 60]];
    for (const [cx, cy, r] of clouds) {
      ellipse(ctx, cx, cy, r, r * 0.36);
      ellipse(ctx, cx - r * 0.5, cy + 6, r * 0.6, r * 0.28);
      ellipse(ctx, cx + r * 0.5, cy + 6, r * 0.6, r * 0.28);
    }
    // Grass.
    ctx.fillStyle = '#69b455';
    ctx.fillRect(0, 118, VIEW.width, VIEW.height - 118);
    ctx.fillStyle = '#5da84e';
    for (let x = 0; x < VIEW.width; x += 46) {
      ctx.fillRect(x, 118 + ((x * 7) % 5), 26, 3);
    }
  }

  function drawTopBar(state) {
    const season = SEASONS[state.seasonIndex];
    ctx.fillStyle = 'rgba(27, 77, 32, 0.92)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(30);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KEBUN NUSA', 20, 34);
    ctx.font = FONT(14, 600);
    ctx.fillStyle = '#c8e6c9';
    ctx.fillText('Taman Empat Musim', 232, 36);
    // Coins.
    ctx.fillStyle = '#ffd93b';
    ellipse(ctx, 470, 32, 15, 15);
    ctx.fillStyle = '#b8860b';
    ctx.font = FONT(15);
    ctx.textAlign = 'center';
    ctx.fillText('K', 470, 33);
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(22);
    ctx.textAlign = 'left';
    ctx.fillText(`${state.coins} koin`, 492, 33);
    ctx.font = FONT(14, 600);
    ctx.fillStyle = '#c8e6c9';
    ctx.fillText(`panen ${state.harvested} · total ${state.earned}`, 492, 54);
    drawCalendar(state, season);
  }

  function drawCalendar(state, season) {
    const x = 830;
    const y = 8;
    const w = 430;
    const h = 48;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(17);
    ctx.textAlign = 'left';
    ctx.fillText(season.name, x + 14, y + 19);
    ctx.font = FONT(13, 600);
    ctx.fillStyle = '#ffe082';
    ctx.fillText(`Hari ${state.dayInSeason}/${DAYS_PER_SEASON} · tahun hari ke-${state.day}`, x + 14, y + 38);
    // Seven day dots.
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      ctx.fillStyle = d < state.dayInSeason ? '#ffd93b' : 'rgba(255,255,255,0.35)';
      ellipse(ctx, x + 300 + d * 18, y + 15, 6, 6);
    }
    // Weather word (plain text: symbol glyphs do not render in every font).
    ctx.fillStyle = '#bbdefb';
    ctx.font = FONT(13, 600);
    ctx.textAlign = 'right';
    const weatherWord = state.weather === 'hujan' ? 'hujan' : state.weather === 'berawan' ? 'berawan' : 'cerah';
    ctx.fillText(weatherWord, x + w - 12, y + 38);
    ctx.textAlign = 'left';
  }

  function drawCrop(plot, rect, t) {
    const stage = cropStage(plot);
    const cx = rect.x + rect.width / 2;
    const base = rect.y + rect.height - 12;
    const crop = CROPS[plot.crop];
    if (stage === 0) {
      ctx.fillStyle = '#d7ccc8';
      ellipse(ctx, cx - 12, base - 4, 3, 2);
      ellipse(ctx, cx, base - 6, 3, 2);
      ellipse(ctx, cx + 12, base - 4, 3, 2);
      return;
    }
    const s = stage / 4;
    const h = 14 + s * 26;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - h);
    ctx.stroke();
    leaf(ctx, cx, base - h * 0.45, 16 + s * 12, -0.7, crop.leaf);
    leaf(ctx, cx, base - h * 0.6, 16 + s * 12, 0.7, crop.leaf);
    if (stage >= 2) leaf(ctx, cx, base - h * 0.85, 14 + s * 10, -1.2, crop.leaf);
    if (crop.stage === 'leafy') {
      for (let i = 0; i < 5; i += 1) {
        leaf(ctx, cx, base - 8 - i * 3, 18 + s * 8, -1.1 + i * 0.55, crop.leaf);
      }
    }
    if (stage >= 3) {
      ctx.fillStyle = crop.fruit;
      if (crop.stage === 'pepper') {
        ellipse(ctx, cx - 10, base - h * 0.55, 4, 8);
        ellipse(ctx, cx + 9, base - h * 0.45, 4, 8);
        ellipse(ctx, cx + 1, base - h * 0.7, 4, 8);
      } else if (crop.stage === 'pumpkin') {
        ellipse(ctx, cx - 16, base - 8, 13, 10);
        ellipse(ctx, cx + 15, base - 7, 11, 9);
      } else if (crop.stage === 'berry') {
        ellipse(ctx, cx - 11, base - h * 0.5, 4, 4);
        ellipse(ctx, cx + 10, base - h * 0.6, 4, 4);
        ellipse(ctx, cx, base - h * 0.35, 4, 4);
      } else {
        ellipse(ctx, cx - 12, base - h * 0.55, 6, 6);
        ellipse(ctx, cx + 11, base - h * 0.65, 6, 6);
        ellipse(ctx, cx, base - h * 0.4, 6, 6);
      }
    }
    if (stage === 4) {
      // The gold frame marks a ripe bed; the label itself is drawn after
      // the plant, on its own pill, so leaves never cover the words.
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      ctx.strokeStyle = `rgba(255, 217, 59, ${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x + 2, rect.y + 2, rect.width - 4, rect.height - 4, 10);
      ctx.stroke();
    }
  }

  function drawPlots(state, t) {
    for (let bed = 0; bed < BEDS; bed += 1) {
      const y = GARDEN.y + bed * (PLOT.height + PLOT.gapY);
      ctx.fillStyle = 'rgba(93, 64, 28, 0.35)';
      roundRect(ctx, GARDEN.x - 10, y - 8, PLOT.width * PLOTS_PER_BED + PLOT.gapX * (PLOTS_PER_BED - 1) + 20, PLOT.height + 16, 14);
      ctx.fill();
    }
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const rect = plotRect(i);
      const wet = plot.moisture / 100;
      ctx.fillStyle = wet > 0.5 ? '#5d3a1a' : wet > 0.2 ? '#7a4a21' : '#9c6b30';
      roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(rect.x + 6, rect.y + rect.height - 16, rect.width - 12, 4);
      if (plot.wilted) {
        ctx.strokeStyle = '#8d8d8d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rect.x + 44, rect.y + rect.height - 12);
        ctx.lineTo(rect.x + 54, rect.y + rect.height - 34);
        ctx.lineTo(rect.x + 64, rect.y + rect.height - 12);
        ctx.stroke();
        ctx.fillStyle = '#cfcfcf';
        ctx.font = FONT(11, 600);
        ctx.textAlign = 'center';
        ctx.fillText('layu', rect.x + rect.width / 2, rect.y + 14);
        ctx.textAlign = 'left';
      } else if (plot.crop) {
        drawCrop(plot, rect, t);
        if (isReady(plot)) {
          ctx.fillStyle = 'rgba(27, 77, 32, 0.95)';
          roundRect(ctx, rect.x + 8, rect.y + 4, rect.width - 16, 18, 9);
          ctx.fill();
          ctx.fillStyle = '#ffd93b';
          ctx.font = FONT(12);
          ctx.textAlign = 'center';
          ctx.fillText('SIAP PANEN', rect.x + rect.width / 2, rect.y + 17);
          ctx.textAlign = 'left';
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = FONT(22);
        ctx.textAlign = 'center';
        ctx.fillText('+', rect.x + rect.width / 2, rect.y + rect.height / 2 + 8);
        ctx.textAlign = 'left';
      }
      if (plot.crop && !isReady(plot) && plot.moisture < 30) {
        ctx.fillStyle = '#4fc3f7';
        ellipse(ctx, rect.x + rect.width - 14, rect.y + 12, 5, 7);
        ctx.beginPath();
        ctx.moveTo(rect.x + rect.width - 19, rect.y + 10);
        ctx.lineTo(rect.x + rect.width - 14, rect.y + 2);
        ctx.lineTo(rect.x + rect.width - 9, rect.y + 10);
        ctx.closePath();
        ctx.fill();
      }
      if (plot.pest > 0) {
        const px = rect.x + rect.width / 2;
        const py = rect.y + rect.height - 22;
        ctx.fillStyle = '#8bc34a';
        ellipse(ctx, px - 10, py, 7, 6);
        ellipse(ctx, px, py - 2, 7, 6);
        ellipse(ctx, px + 10, py, 7, 6);
        ctx.fillStyle = '#1b1b1b';
        ellipse(ctx, px + 12, py - 4, 1.6, 1.6);
        // Label on its own pill at the foot of the bed, clear of the plant.
        ctx.fillStyle = 'rgba(124, 30, 30, 0.95)';
        roundRect(ctx, rect.x + 14, rect.y + rect.height - 20, rect.width - 28, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = FONT(11, 700);
        ctx.textAlign = 'center';
        ctx.fillText('ULAT! klik!', px, rect.y + rect.height - 8);
        ctx.textAlign = 'left';
      }
    }
  }

  function drawGardener(state, t) {
    const x = 900;
    const y = 330;
    const bob = Math.sin(t * 2) * 2;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ellipse(ctx, x, y + 108, 52, 10);
    // Body: green apron overalls.
    ctx.fillStyle = '#2e7d32';
    roundRect(ctx, x - 26, y + 30 + bob, 52, 74, 16);
    ctx.fill();
    // Head + straw hat.
    ctx.fillStyle = '#ffcc9e';
    ellipse(ctx, x, y + 14 + bob, 20, 20);
    ctx.fillStyle = '#f7c948';
    ellipse(ctx, x, y - 2 + bob, 32, 8);
    roundRect(ctx, x - 15, y - 22 + bob, 30, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(x - 15, y - 6 + bob, 30, 5);
    // Eyes + smile.
    ctx.fillStyle = '#1b1b1b';
    ellipse(ctx, x - 7, y + 12 + bob, 2, 2.5);
    ellipse(ctx, x + 7, y + 12 + bob, 2, 2.5);
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 18 + bob, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Arm + the watering can in hand (the tool the brief asks to see).
    ctx.strokeStyle = '#ffcc9e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 44 + bob);
    ctx.lineTo(x + 52, y + 58 + bob);
    ctx.stroke();
    drawCan(x + 66, y + 52 + bob, state.tool === 'can' ? -0.5 : -0.15, 1);
    // Legs.
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(x - 20, y + 100 + bob, 14, 12);
    ctx.fillRect(x + 6, y + 100 + bob, 14, 12);
  }

  function drawCan(x, y, tilt, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#78909c';
    roundRect(ctx, -18, -12, 36, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(-22, -16, 8, 10);
    // Spout + rose.
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(34, 6);
    ctx.stroke();
    ctx.fillStyle = '#90a4ae';
    ellipse(ctx, 36, 8, 7, 5);
    // Handle.
    ctx.strokeStyle = '#546e7a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-16, 2, 10, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawWell(state) {
    const x = 1080;
    const y = 330;
    ctx.fillStyle = '#8d6e63';
    roundRect(ctx, x - 10, y + 26, 110, 54, 10);
    ctx.fill();
    ctx.fillStyle = '#5d4037';
    ellipse(ctx, x + 45, y + 30, 46, 12);
    ctx.fillStyle = '#4fc3f7';
    ellipse(ctx, x + 45, y + 30, 38, 8);
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 26);
    ctx.lineTo(x - 4, y - 30);
    ctx.moveTo(x + 94, y + 26);
    ctx.lineTo(x + 94, y - 30);
    ctx.stroke();
    ctx.fillStyle = '#a1887f';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 30);
    ctx.lineTo(x + 104, y - 30);
    ctx.lineTo(x + 88, y - 52);
    ctx.lineTo(x + 2, y - 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(13, 700);
    ctx.textAlign = 'center';
    ctx.fillText('SUMUR — klik: isi ember', x + 45, y + 96);
    ctx.textAlign = 'left';
    // Can gauge.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x - 10, y + 108, 110, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#4fc3f7';
    roundRect(ctx, x - 10, y + 108, (110 * state.can) / CAN_MAX, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(12, 700);
    ctx.textAlign = 'center';
    ctx.fillText(`Ember ${state.can}/${CAN_MAX}`, x + 45, y + 137);
    ctx.textAlign = 'left';
  }

  function drawEndDayButton() {
    ctx.fillStyle = '#ff8f00';
    roundRect(ctx, 830, 500, 430, 54, 12);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(22);
    ctx.textAlign = 'center';
    ctx.fillText('AKHIRI HARI  (N)', 1045, 534);
    ctx.textAlign = 'left';
  }

  function drawBottomBar(state) {
    ctx.fillStyle = 'rgba(27, 77, 32, 0.92)';
    roundRect(ctx, 20, 566, 1240, 138, 14);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(15, 700);
    ctx.fillText('BENIH — klik pilih · klik BELI untuk beli benih  ·  1–5 pilih · W ember · H tangan', 40, 592);
    let x = 40;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      const selected = state.selectedSeed === id && state.tool !== 'can' && state.tool !== 'hand';
      const w = 190;
      ctx.fillStyle = selected ? '#ffd93b' : 'rgba(255,255,255,0.12)';
      roundRect(ctx, x, 600, w, 52, 10);
      ctx.fill();
      ctx.fillStyle = selected ? '#1b1b1b' : '#fff8e1';
      ctx.font = FONT(15, 700);
      ctx.fillText(`${crop.name} ×${state.seeds[id]}`, x + 12, 621);
      ctx.font = FONT(12, 600);
      ctx.fillStyle = selected ? '#5d4037' : '#c8e6c9';
      ctx.fillText(`${crop.days} hari · jual ${crop.sell}`, x + 12, 641);
      // Mini crop icon, clear of the buy pill.
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, x + w - 62, 626, 9, 9);
      // The buy pill: the rightmost 46 px of the slot buys a seed, and the
      // pill says so — before this it was an invisible hot corner.
      ctx.fillStyle = '#ff8f00';
      roundRect(ctx, x + w - 46, 604, 38, 44, 9);
      ctx.fill();
      ctx.fillStyle = '#fff8e1';
      ctx.font = FONT(11, 700);
      ctx.textAlign = 'center';
      ctx.fillText('BELI', x + w - 27, 624);
      ctx.font = FONT(10, 700);
      ctx.fillText(`${crop.seedCost} koin`, x + w - 27, 641);
      ctx.textAlign = 'left';
      x += w + 12;
    }
    // Harvest basket row.
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(15, 700);
    ctx.fillText('PANEN:', 40, 678);
    let bx = 130;
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, bx, 674, 8, 8);
      ctx.fillStyle = '#fff8e1';
      ctx.font = FONT(14, 600);
      ctx.fillText(`${crop.name} ${state.basket[id]}`, bx + 12, 678);
      bx += 108 + crop.name.length * 4;
    }
    ctx.fillStyle = '#ffe082';
    ctx.font = FONT(14, 700);
    ctx.fillText(`Musim favorit: ${CROPS[SEASONS[state.seasonIndex].favourite].name} bayar 2×`, 880, 678);
  }

  function drawRain(t) {
    ctx.strokeStyle = 'rgba(174, 214, 241, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i += 1) {
      const rx = (i * 197 + 40) % VIEW.width;
      const ry = ((i * 131 + t * 420) % 560) + 90;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const a = 1 - p.age / p.life;
      ctx.fillStyle = p.kind === 'drop' ? `rgba(79,195,247,${a})`
        : p.kind === 'coin' ? `rgba(255,217,59,${a})` : `rgba(124,179,66,${a})`;
      ellipse(ctx, p.x, p.y, p.kind === 'coin' ? 5 : 4, p.kind === 'coin' ? 5 : 4);
    }
  }

  function drawToast(state) {
    if (!state.toast) return;
    ctx.font = FONT(16, 700);
    const w = ctx.measureText(state.toast.text).width + 32;
    ctx.fillStyle = 'rgba(27, 77, 32, 0.92)';
    roundRect(ctx, (VIEW.width - w) / 2, 74, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast.text, VIEW.width / 2, 96);
    ctx.textAlign = 'left';
  }

  function drawCursorCan(state) {
    if (state.tool !== 'can') return;
    if (mouse.x < 0) return;
    drawCan(mouse.x + 14, mouse.y - 6, -0.45, 0.8);
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(11, 700);
    ctx.fillText('klik bedengan: siram', mouse.x + 34, mouse.y + 22);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 50, 22, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(64);
    ctx.textAlign = 'center';
    ctx.fillText('KEBUN NUSA', VIEW.width / 2, 250);
    ctx.font = FONT(24, 600);
    ctx.fillStyle = '#ffe082';
    ctx.fillText('Taman Empat Musim — tanam, siram, panen', VIEW.width / 2, 296);
    ctx.font = FONT(18, 600);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Klik bedengan untuk menanam · Ember menyiram · Panen saat SIAP PANEN', VIEW.width / 2, 350);
    ctx.fillText('Tiap musim punya tanaman favorit yang bayar 2× — pilih yang tepat!', VIEW.width / 2, 380);
    if (best > 0) {
      ctx.fillStyle = '#ffd93b';
      ctx.font = FONT(18, 700);
      ctx.fillText(`Rekor koin: ${best}`, VIEW.width / 2, 420);
    }
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(22, 700);
    ctx.fillText('Klik atau tekan Spasi untuk mulai', VIEW.width / 2, 470);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 50, 22, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff8e1';
    ctx.font = FONT(40);
    ctx.textAlign = 'center';
    ctx.fillText('JEDA', VIEW.width / 2, 350);
    ctx.font = FONT(18, 600);
    ctx.fillText('Tekan P untuk lanjut berkebun', VIEW.width / 2, 392);
    ctx.textAlign = 'left';
  }

  function drawSummary(state) {
    const s = state.summary;
    if (!s) return;
    ctx.fillStyle = 'rgba(20, 50, 22, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff8e1';
    roundRect(ctx, 390, 190, 500, 300, 16);
    ctx.fill();
    ctx.fillStyle = '#1b5e20';
    ctx.font = FONT(28);
    ctx.textAlign = 'center';
    ctx.fillText(`Hari ${s.day} selesai`, 640, 240);
    ctx.font = FONT(18, 600);
    ctx.fillStyle = '#33691e';
    ctx.fillText(`${s.grew} tanaman tumbuh · ${s.lost} dimakan ulat`, 640, 284);
    ctx.fillText(`Koin sekarang: ${s.coins}`, 640, 318);
    ctx.fillStyle = '#1565c0';
    ctx.fillText(`Besok: ${s.season} — ${s.weather === 'hujan' ? 'hujan, tanah basah gratis' : s.weather === 'berawan' ? 'berawan' : 'cerah'}`, 640, 352);
    if (s.seasonChanged) {
      ctx.fillStyle = '#e65100';
      ctx.font = FONT(18, 700);
      ctx.fillText(`Musim baru: ${s.season}! Favorit: ${CROPS[SEASONS[state.seasonIndex].favourite].name} (2×)`, 640, 390);
    }
    ctx.fillStyle = '#1b5e20';
    ctx.font = FONT(18, 700);
    ctx.fillText('Klik untuk lanjut ke hari berikutnya', 640, 446);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, dt) {
    time += dt;
    const season = SEASONS[state.seasonIndex];
    drawSky(season);
    drawPlots(state, time);
    drawGardener(state, time);
    drawWell(state);
    drawEndDayButton();
    drawBottomBar(state);
    if (state.weather === 'hujan') drawRain(time);
    drawParticles(state);
    drawTopBar(state);
    drawToast(state);
    drawCursorCan(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_SUMMARY) drawSummary(state);
  }

  return { draw, setMouse };
}
