// The garden itself: plots, crops, water, seasons, pests and the coin purse.
// No drawing here and no DOM: the same world runs in the browser, in the
// screenshot autopilot and in a plain node test, and one seed replays it.
import {
  BEDS, PLOTS_PER_BED, PLOT, GARDEN, DAYS_PER_SEASON, SEASONS, CROPS,
  CROP_ORDER, CAN_MAX, START_COINS, START_SEEDS, PEST_CHANCE_PER_DAY,
  PEST_EAT_DAYS, FAVOURITE_BONUS,
} from './config.js';

export const TOOL_CAN = 'can';
export const TOOL_HAND = 'hand';
export const EVENT_NONE = 0;
export const EVENT_DAY = 1;

export function plotCount() {
  return BEDS * PLOTS_PER_BED;
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready. */
export function cropStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const progress = Math.min(1, plot.growth / crop.days);
  if (progress >= 1) return 4;
  return Math.min(3, Math.floor(progress * 4));
}

export function isReady(plot) {
  return plot.crop !== null && cropStage(plot) === 4;
}

/** Screen rectangle of a plot, so input and render share one layout. */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  return {
    x: GARDEN.x + col * (PLOT.width + PLOT.gapX),
    y: GARDEN.y + bed * (PLOT.height + PLOT.gapY),
    width: PLOT.width,
    height: PLOT.height,
  };
}

export function createWorld(random) {
  const state = {
    day: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    weather: 'cerah',
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    seeds: { ...START_SEEDS },
    basket: { kangkung: 0, cabai: 0, tomat: 0, labu: 0, stroberi: 0 },
    can: CAN_MAX,
    tool: TOOL_CAN,
    selectedSeed: 'kangkung',
    plots: [],
    particles: [],
    toast: null,
    summary: null,
    stats: { planted: 0, watered: 0, harvested: 0, pests: 0 },
  };

  function freshPlot() {
    return { crop: null, growth: 0, moisture: 0, pest: 0, wilted: false };
  }

  function season() {
    return SEASONS[state.seasonIndex];
  }

  function say(text) {
    state.toast = { text, ttl: 3 };
  }

  function burst(x, y, kind, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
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

  // Day one already shows the whole game: beds at several stages, one crop
  // ready to pick, a damp bed and a dry one, so the first screen is the game.
  function reset() {
    state.day = 1;
    state.seasonIndex = 0;
    state.dayInSeason = 1;
    state.weather = 'cerah';
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.seeds = { ...START_SEEDS };
    state.basket = { kangkung: 0, cabai: 0, tomat: 0, labu: 0, stroberi: 0 };
    state.can = CAN_MAX;
    state.tool = TOOL_CAN;
    state.selectedSeed = 'kangkung';
    state.particles = [];
    state.toast = null;
    state.summary = null;
    state.stats = { planted: 0, watered: 0, harvested: 0, pests: 0 };
    state.plots = [];
    for (let i = 0; i < plotCount(); i += 1) state.plots.push(freshPlot());
    const starter = [
      [0, 'kangkung', 1, 60], [1, 'cabai', 1.1, 80], [2, 'tomat', 1.6, 70],
      [5, 'labu', 2.6, 45], [7, 'stroberi', 2, 85], [8, 'cabai', 0.4, 55],
      [12, 'tomat', 3, 65], [13, 'kangkung', 0.5, 40], [18, 'labu', 1.2, 75],
      [19, 'stroberi', 1.1, 50],
    ];
    for (const [index, crop, growth, moisture] of starter) {
      state.plots[index].crop = crop;
      state.plots[index].growth = growth;
      state.plots[index].moisture = moisture;
    }
  }

  function plant(index, cropId) {
    const plot = state.plots[index];
    if (!plot || plot.crop) return false;
    if ((state.seeds[cropId] ?? 0) <= 0) {
      say(`Benih ${CROPS[cropId].name} habis — beli di toko benih.`);
      return false;
    }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 20);
    plot.wilted = false;
    state.stats.planted += 1;
    const r = plotRect(index);
    burst(r.x + r.width / 2, r.y + 20, 'leaf', 6);
    say(`${CROPS[cropId].name} ditanam. Siram supaya tumbuh.`);
    return true;
  }

  function water(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return false;
    if (state.can <= 0) {
      say('Ember kosong — isi di sumur (klik sumur / tekan R).');
      return false;
    }
    if (plot.moisture >= 100) return false;
    state.can -= 1;
    plot.moisture = 100;
    state.stats.watered += 1;
    const r = plotRect(index);
    burst(r.x + r.width / 2, r.y + 10, 'drop', 10);
    return true;
  }

  function harvest(index) {
    const plot = state.plots[index];
    if (!plot || !isReady(plot)) return false;
    const crop = CROPS[plot.crop];
    const bonus = season().favourite === plot.crop;
    const price = crop.sell * (bonus ? FAVOURITE_BONUS : 1);
    state.coins += price;
    state.earned += price;
    state.harvested += 1;
    state.basket[plot.crop] += 1;
    state.stats.harvested += 1;
    const r = plotRect(index);
    burst(r.x + r.width / 2, r.y + 10, 'coin', 8);
    say(bonus
      ? `Panen ${crop.name} +${price} koin — favorit ${season().name}!`
      : `Panen ${crop.name} +${price} koin.`);
    state.plots[index] = freshPlot();
    state.plots[index].moisture = 40;
    return true;
  }

  function squashPest(index) {
    const plot = state.plots[index];
    if (!plot || plot.pest === 0) return false;
    plot.pest = 0;
    state.stats.pests += 1;
    const r = plotRect(index);
    burst(r.x + r.width / 2, r.y + 20, 'leaf', 5);
    say('Ulat diusir! Tanaman selamat.');
    return true;
  }

  function refillCan() {
    if (state.can === CAN_MAX) return false;
    state.can = CAN_MAX;
    say('Ember penuh lagi. Siap menyiram.');
    return true;
  }

  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.coins < crop.seedCost) {
      say(`Koin kurang — ${crop.name} butuh ${crop.seedCost} koin.`);
      return false;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    say(`Beli benih ${crop.name} (${crop.seedCost} koin).`);
    return true;
  }

  function rollWeather() {
    const s = season();
    const roll = random.next();
    if (roll < s.rainChance) return 'hujan';
    if (roll < s.rainChance + 0.25) return 'berawan';
    return 'cerah';
  }

  // One night passes: watered crops grow by the season's rate, soil dries
  // (rain waters everything free), pests arrive and, ignored, eat a crop.
  function endDay() {
    const s = season();
    let grew = 0;
    let lost = 0;
    const earnedBefore = state.earned;
    for (const plot of state.plots) {
      if (plot.pest > 0) {
        plot.pest += 1;
        if (plot.pest > PEST_EAT_DAYS && plot.crop) {
          plot.crop = null;
          plot.growth = 0;
          plot.wilted = true;
          plot.pest = 0;
          lost += 1;
        }
        continue;
      }
      if (!plot.crop) {
        // A wilted stump stays until the bed is replanted: the loss is visible.
        continue;
      }
      if (plot.moisture > 0) {
        plot.growth += s.growth;
        grew += 1;
      }
      plot.moisture = state.weather === 'hujan'
        ? 100
        : Math.max(0, plot.moisture - s.dry);
    }
    if (random.next() < PEST_CHANCE_PER_DAY) {
      const growing = state.plots
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => p.crop && p.pest === 0 && !isReady(p));
      if (growing.length > 0) {
        const pick = growing[random.int(growing.length)];
        pick.p.pest = 1;
        say('Ada ulat di bedengan! Klik untuk mengusirnya.');
      }
    }
    state.day += 1;
    state.dayInSeason += 1;
    let seasonChanged = false;
    if (state.dayInSeason > DAYS_PER_SEASON) {
      state.dayInSeason = 1;
      state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
      seasonChanged = true;
    }
    state.weather = rollWeather();
    if (state.weather === 'hujan') {
      for (const plot of state.plots) if (plot.crop) plot.moisture = 100;
    }
    const summary = {
      day: state.day - 1,
      grew,
      lost,
      earned: state.earned - earnedBefore,
      weather: state.weather,
      season: season().name,
      seasonChanged,
      coins: state.coins,
    };
    state.summary = summary;
    return summary;
  }

  function tick(dt) {
    for (const p of state.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);
    if (state.toast) {
      state.toast.ttl -= dt;
      if (state.toast.ttl <= 0) state.toast = null;
    }
  }

  reset();

  return {
    state, season, reset, plant, water, harvest, squashPest, refillCan,
    buySeed, endDay, tick, say, burst,
  };
}
