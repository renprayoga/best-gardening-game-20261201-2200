// The screenshot scenes behind ?shot=cover|harvest|rain|dawn. Each one plays
// the real rules forward from a fresh world for a fixed number of days,
// steered by a plain autopilot — plant a spread of crops, keep the soil wet,
// pick what is ripe — so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { CROP_ORDER, CROPS, CAN_MAX } from './config.js';
import { isReady } from './world.js';
import { SCREEN_PLAY } from './render.js';

/** One day of honest gardening: harvest, replant, water, then sleep. */
function playDay(world) {
  const state = world.state;
  // Harvest everything ripe first, so beds free up for new seed.
  for (let i = 0; i < state.plots.length; i += 1) {
    if (isReady(state.plots[i])) world.harvest(i);
  }
  // Plant a spread: the crop for this bed's column keeps the beds varied.
  // Out of that seed, buy exactly it first, so beds rarely sit empty.
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop) continue;
    const id = CROP_ORDER[i % CROP_ORDER.length];
    if ((state.seeds[id] ?? 0) <= 0 && state.coins >= CROPS[id].seedCost) {
      world.buySeed(id);
    }
    if ((state.seeds[id] ?? 0) > 0) world.plant(i, id);
  }
  // Water every thirsty bed; refill at the well when the can runs dry.
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot.crop || plot.moisture >= 60) continue;
    if (state.can <= 0) world.refillCan();
    world.water(i);
  }
  // Chase off any ulat before sleeping.
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].pest > 0) world.squashPest(i);
  }
  world.endDay();
  state.summary = null;
  state.toast = null;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: day 4 of spring, beds at every stage, can in hand.
 * harvest: day 6, ripe crops glowing, basket full.
 * rain: the rainy season, wet beds, rain falling.
 * dawn: the first morning of the hot season, a new favourite crop.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  state.tool = 'can';
  state.selectedSeed = 'kangkung';
  if (name === 'rain') {
    // Fourteen days in: day 15, the first day of the rainy season.
    for (let d = 0; d < 14; d += 1) playDay(world);
    // The rainy-season shot needs rain on screen, not a lucky roll.
    state.weather = 'hujan';
    for (const plot of state.plots) if (plot.crop) plot.moisture = 100;
    state.particles = [];
    return { screen: SCREEN_PLAY, best: state.earned };
  }
  if (name === 'dawn') {
    for (let d = 0; d < 7; d += 1) playDay(world);
    state.can = CAN_MAX;
    state.particles = [];
    return { screen: SCREEN_PLAY, best: state.earned };
  }
  const days = name === 'harvest' ? 5 : 3;
  for (let d = 0; d < days; d += 1) playDay(world);
  // The cover wants the can visibly in hand and a few beds mid-growth.
  state.tool = 'can';
  state.can = CAN_MAX;
  // Bursts from the autopilot's last plant/water/harvest freeze mid-air in
  // a still frame — clear them so the shot shows the garden, not the spray.
  state.particles = [];
  return { screen: SCREEN_PLAY, best: state.earned };
}
