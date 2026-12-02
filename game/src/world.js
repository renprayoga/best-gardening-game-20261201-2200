// The garden itself: plots, crops, water, seasons, pests and the coin
// purse. No drawing here and no DOM — the same garden runs in the
// browser, in the screenshot autopilot and in a plain node test, and one
// seed replays it exactly.
import {
  BEDS, PLOTS_PER_BED, PLOT, GARDEN, DAYS_PER_SEASON, DAYS_PER_YEAR,
  SEASONS, CROPS, CROP_ORDER, CAN_MAX, START_COINS, START_SEEDS,
  PEST_CHANCE_PER_DAY, PEST_EAT_DAYS, FAVOURITE_BONUS,
} from './config.js';

export const TOOL_CAN = 'can';
export const TOOL_HAND = 'hand';

export function plotCount() {
  return BEDS * PLOTS_PER_BED;
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ripe. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const done = Math.min(1, plot.growth / crop.days);
  if (done >= 1) return 4;
  return Math.min(3, Math.floor(done * 4));
}

export function ripe(plot) {
  return plot.crop !== null && stageOf(plot) === 4;
}

/** Screen rectangle of a plot, so the pointer handler and the painter share one layout. */
export function bedRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  return {
    x: GARDEN.x + col * (PLOT.width + PLOT.gapX),
    y: GARDEN.y + bed * (PLOT.height + PLOT.gapY),
    width: PLOT.width,
    height: PLOT.height,
  };
}

export function createGarden(random) {
  const state = {
    day: 1,
    seasonIdx: 0,
    dayInSeason: 1,
    weather: 'cerah',
    coins: START_COINS,
    earned: 0,
    picked: 0,
    seeds: { ...START_SEEDS },
    basket: { kangkung: 0, cabai: 0, tomat: 0, labu: 0, stroberi: 0 },
    can: CAN_MAX,
    tool: TOOL_CAN,
    seed: 'kangkung',
    plots: [],
    sparks: [],
    toast: null,
    dayCard: null,
    yearDone: false,
    stats: { sown: 0, poured: 0, picked: 0, chased: 0 },
  };

  function newPlot() {
    return { crop: null, growth: 0, wet: 0, bug: 0, wilted: false };
  }

  function seasonNow() {
    return SEASONS[state.seasonIdx];
  }

  function note(text) {
    state.toast = { text, ttl: 3 };
  }

  function spark(x, y, kind, n) {
    for (let i = 0; i < n; i += 1) {
      state.sparks.push({
        x: x + (random.next() - 0.5) * 30,
        y: y + (random.next() - 0.5) * 10,
        vx: (random.next() - 0.5) * 40,
        vy: -30 - random.next() * 50,
        life: 0.7 + random.next() * 0.4,
        age: 0,
        kind,
      });
    }
  }

  // Morning one already shows the whole game: beds at several stages, one
  // crop ripe to pick, a damp bed and a dry one, so the first screen is
  // the game and not an empty field.
  function reset() {
    state.day = 1;
    state.seasonIdx = 0;
    state.dayInSeason = 1;
    state.weather = 'cerah';
    state.coins = START_COINS;
    state.earned = 0;
    state.picked = 0;
    state.seeds = { ...START_SEEDS };
    state.basket = { kangkung: 0, cabai: 0, tomat: 0, labu: 0, stroberi: 0 };
    state.can = CAN_MAX;
    state.tool = TOOL_CAN;
    state.seed = 'kangkung';
    state.sparks = [];
    state.toast = null;
    state.dayCard = null;
    state.yearDone = false;
    state.stats = { sown: 0, poured: 0, picked: 0, chased: 0 };
    state.plots = [];
    for (let i = 0; i < plotCount(); i += 1) state.plots.push(newPlot());
    const starter = [
      [0, 'kangkung', 1, 60], [1, 'cabai', 1.1, 80], [2, 'tomat', 1.6, 70],
      [4, 'labu', 2.6, 45], [6, 'stroberi', 2, 85], [7, 'cabai', 0.4, 55],
      [11, 'tomat', 3, 65], [12, 'kangkung', 0.5, 40], [17, 'labu', 1.2, 75],
      [18, 'stroberi', 1.1, 50],
    ];
    for (const [index, crop, growth, wet] of starter) {
      state.plots[index].crop = crop;
      state.plots[index].growth = growth;
      state.plots[index].wet = wet;
    }
  }

  function sow(index, cropId) {
    const plot = state.plots[index];
    if (!plot || plot.crop) return false;
    if ((state.seeds[cropId] ?? 0) <= 0) {
      note(`Benih ${CROPS[cropId].name} habis — beli di toko benih.`);
      return false;
    }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.wet = Math.max(plot.wet, 20);
    plot.wilted = false;
    state.stats.sown += 1;
    const r = bedRect(index);
    spark(r.x + r.width / 2, r.y + 20, 'leaf', 6);
    note(`${CROPS[cropId].name} ditanam. Siram supaya tumbuh.`);
    return true;
  }

  function pour(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return false;
    if (state.can <= 0) {
      note('Ember kosong — isi di sumur (klik sumur / tekan R).');
      return false;
    }
    if (plot.wet >= 100) return false;
    state.can -= 1;
    plot.wet = 100;
    state.stats.poured += 1;
    const r = bedRect(index);
    spark(r.x + r.width / 2, r.y + 10, 'drop', 10);
    return true;
  }

  function pick(index) {
    const plot = state.plots[index];
    if (!plot || !ripe(plot)) return false;
    const crop = CROPS[plot.crop];
    const fav = seasonNow().favourite === plot.crop;
    const price = crop.sell * (fav ? FAVOURITE_BONUS : 1);
    state.coins += price;
    state.earned += price;
    state.picked += 1;
    state.basket[plot.crop] += 1;
    state.stats.picked += 1;
    const r = bedRect(index);
    spark(r.x + r.width / 2, r.y + 10, 'coin', 8);
    note(fav
      ? `Panen ${crop.name} +${price} koin — favorit ${seasonNow().name}!`
      : `Panen ${crop.name} +${price} koin.`);
    state.plots[index] = newPlot();
    state.plots[index].wet = 40;
    return true;
  }

  function chaseBug(index) {
    const plot = state.plots[index];
    if (!plot || plot.bug === 0) return false;
    plot.bug = 0;
    state.stats.chased += 1;
    const r = bedRect(index);
    spark(r.x + r.width / 2, r.y + 20, 'leaf', 5);
    note('Ulat diusir! Tanaman selamat.');
    return true;
  }

  function fillCan() {
    if (state.can === CAN_MAX) return false;
    state.can = CAN_MAX;
    note('Ember penuh lagi. Siap menyiram.');
    return true;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.seedCost) {
      note(`Koin kurang — ${crop.name} butuh ${crop.seedCost} koin.`);
      return false;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    note(`Beli benih ${crop.name} (${crop.seedCost} koin).`);
    return true;
  }

  function rollWeather() {
    const s = seasonNow();
    const roll = random.next();
    if (roll < s.rainChance) return 'hujan';
    if (roll < s.rainChance + 0.25) return 'berawan';
    return 'cerah';
  }

  // One night passes: watered crops grow by the season's rate, soil dries
  // (rain waters everything free), pests arrive and, ignored, eat a crop.
  // After the 28th day the year is over and the harvest festival begins.
  function closeDay() {
    const s = seasonNow();
    let grew = 0;
    let lost = 0;
    const earnedBefore = state.earned;
    for (const plot of state.plots) {
      if (plot.bug > 0) {
        plot.bug += 1;
        if (plot.bug > PEST_EAT_DAYS && plot.crop) {
          plot.crop = null;
          plot.growth = 0;
          plot.wilted = true;
          plot.bug = 0;
          lost += 1;
        }
        continue;
      }
      if (!plot.crop) continue; // a wilted stump stays until replanted
      if (plot.wet > 0) {
        plot.growth += s.growth;
        grew += 1;
      }
      plot.wet = state.weather === 'hujan'
        ? 100
        : Math.max(0, plot.wet - s.dry);
    }
    if (random.next() < PEST_CHANCE_PER_DAY) {
      const growing = state.plots
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.crop && p.bug === 0 && !ripe(p));
      if (growing.length > 0) {
        const chosen = growing[random.int(growing.length)];
        chosen.p.bug = 1;
        note('Ada ulat di bedengan! Klik untuk mengusirnya.');
      }
    }
    state.day += 1;
    state.dayInSeason += 1;
    let seasonChanged = false;
    if (state.dayInSeason > DAYS_PER_SEASON) {
      state.dayInSeason = 1;
      state.seasonIdx = (state.seasonIdx + 1) % SEASONS.length;
      seasonChanged = true;
    }
    state.weather = rollWeather();
    if (state.weather === 'hujan') {
      for (const plot of state.plots) if (plot.crop) plot.wet = 100;
    }
    const card = {
      day: state.day - 1,
      grew,
      lost,
      earned: state.earned - earnedBefore,
      weather: state.weather,
      season: seasonNow().name,
      seasonChanged,
      coins: state.coins,
      yearDone: state.day > DAYS_PER_YEAR,
    };
    state.dayCard = card;
    state.yearDone = card.yearDone;
    return card;
  }

  function advance(dt) {
    for (const p of state.sparks) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
    state.sparks = state.sparks.filter((p) => p.age < p.life);
    if (state.toast) {
      state.toast.ttl -= dt;
      if (state.toast.ttl <= 0) state.toast = null;
    }
  }

  reset();

  return {
    state, seasonNow, reset, sow, pour, pick, chaseBug, fillCan,
    buySeed, closeDay, advance, note, spark,
  };
}
