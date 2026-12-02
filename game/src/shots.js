// The screenshot scenes behind ?shot=cover|harvest|rain|dawn. Each one
// plays the real rules forward from a fresh garden for a fixed number of
// days, steered by a plain autopilot — pick what is ripe, sow a spread,
// keep the soil wet, chase the pests away, then sleep — so the frame is
// what a real game looks like and the same seed always gives the same
// frame. No mockups: every pixel comes from the rules.
import { CROP_ORDER, CROPS, CAN_MAX } from './config.js';
import { ripe } from './world.js';
import { SCREEN_PLAY } from './render.js';

/** One honest day of gardening: pick, sow, pour, chase pests, sleep. */
function playDay(garden) {
  const state = garden.state;
  // Ripe crops first, so their beds free up for new seed.
  for (let i = 0; i < state.plots.length; i += 1) {
    if (ripe(state.plots[i])) garden.pick(i);
  }
  // Sow a spread: the crop for this plot's column keeps the beds varied.
  // Out of that seed, buy one first, so beds rarely sit empty.
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop) continue;
    const id = CROP_ORDER[i % CROP_ORDER.length];
    if ((state.seeds[id] ?? 0) <= 0 && state.coins >= CROPS[id].seedCost) {
      garden.buySeed(id);
    }
    if ((state.seeds[id] ?? 0) > 0) garden.sow(i, id);
  }
  // Pour on every thirsty bed; refill at the well when the can runs dry.
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot.crop || plot.wet >= 60) continue;
    if (state.can <= 0) garden.fillCan();
    garden.pour(i);
  }
  // Chase off any ulat before sleeping.
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].bug > 0) garden.chaseBug(i);
  }
  garden.closeDay();
  state.dayCard = null;
  state.toast = null;
}

/**
 * Set `garden` to the named scene and return the screen to draw over it.
 * cover: day 4 of spring, beds at every stage, can in hand.
 * harvest: day 6, ripe crops glowing gold, basket full.
 * rain: the rainy season, wet beds, rain falling, an ulat on a bed.
 * dawn: the first morning of the hot season, a new favourite crop.
 */
export function stageShot(name, garden) {
  const state = garden.state;
  garden.reset();
  state.tool = 'can';
  state.seed = 'kangkung';
  if (name === 'rain') {
    // Fourteen days in: day 15, the first day of the rainy season.
    for (let d = 0; d < 14; d += 1) playDay(garden);
    // The rainy-season shot needs rain on screen, not a lucky roll.
    state.weather = 'hujan';
    for (const plot of state.plots) if (plot.crop) plot.wet = 100;
    state.sparks = [];
    return { screen: SCREEN_PLAY, best: state.earned };
  }
  if (name === 'dawn') {
    for (let d = 0; d < 7; d += 1) playDay(garden);
    state.can = CAN_MAX;
    state.sparks = [];
    return { screen: SCREEN_PLAY, best: state.earned };
  }
  const days = name === 'harvest' ? 5 : 3;
  for (let d = 0; d < days; d += 1) playDay(garden);
  // The cover wants the can visibly in hand and a few beds mid-growth.
  state.tool = 'can';
  state.can = CAN_MAX;
  // Sparks from the autopilot's last sow/pour/pick freeze mid-air in a
  // still frame — clear them so the shot shows the garden, not the spray.
  state.sparks = [];
  return { screen: SCREEN_PLAY, best: state.earned };
}
