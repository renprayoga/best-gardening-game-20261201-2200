// Mouse and keyboard: every click and key the garden answers to, mapped to
// the world's actions. Hit regions mirror render.js exactly.
import { CROP_ORDER } from './config.js';
import { plotRect, TOOL_CAN, TOOL_HAND, isReady } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

const SEED_SLOT = { x: 40, y: 600, width: 190, height: 52, gap: 12 };
const WELL = { x: 1064, y: 272, width: 132, height: 200 };
const END_DAY = { x: 830, y: 500, width: 430, height: 54 };

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function createInput(canvas, world, setMouse, playSound = () => {}) {
  const state = world.state;
  let queued = 0;
  const keys = new Set();

  function toGame(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * 1280,
      y: ((clientY - r.top) / r.height) * 720,
    };
  }

  function clickSeedSlot(x, y) {
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const rect = {
        x: SEED_SLOT.x + i * (SEED_SLOT.width + SEED_SLOT.gap),
        y: SEED_SLOT.y, width: SEED_SLOT.width, height: SEED_SLOT.height,
      };
      if (!inside(rect, x, y)) continue;
      const id = CROP_ORDER[i];
      if (x > rect.x + rect.width - 46) {
        if (world.buySeed(id)) playSound('coin');
        else playSound('error');
        return true;
      }
      state.selectedSeed = id;
      state.tool = id;
      playSound('plant');
      world.say(`Benih ${id} dipilih — klik bedengan kosong untuk menanam.`);
      return true;
    }
    return false;
  }

  function clickPlot(x, y) {
    for (let i = 0; i < state.plots.length; i += 1) {
      if (!inside(plotRect(i), x, y)) continue;
      const plot = state.plots[i];
      if (plot.pest > 0) {
        if (world.squashPest(i)) playSound('harvest');
        return true;
      }
      if (state.tool === TOOL_CAN) {
        // A silent miss teaches nothing: say why the can did nothing.
        if (!plot.crop) {
          world.say('Bedengan kosong — pilih benih dulu, baru disiram.');
          playSound('error');
          return false;
        }
        if (plot.moisture >= 100) {
          world.say('Tanah sudah basah — tidak perlu disiram lagi.');
          playSound('error');
          return false;
        }
        if (world.water(i)) playSound('water');
        else playSound('error');
        return true;
      }
      if (state.tool === TOOL_HAND) {
        if (isReady(plot)) {
          if (world.harvest(i)) playSound('coin');
          return true;
        }
        world.say(plot.crop ? 'Belum siap panen — tunggu sampai SIAP PANEN.' : 'Bedengan kosong — pilih benih dulu.');
        playSound('error');
        return false;
      }
      if (world.plant(i, state.selectedSeed)) playSound('plant');
      else playSound('error');
      return true;
    }
    return false;
  }

  function onPointer(clientX, clientY) {
    const { x, y } = toGame(clientX, clientY);
    if (inside(WELL, x, y)) {
      if (world.refillCan()) playSound('water');
      else playSound('error');
      return;
    }
    if (inside(END_DAY, x, y)) {
      queued |= ACTION_END_DAY;
      return;
    }
    if (clickSeedSlot(x, y)) return;
    if (clickPlot(x, y)) return;
    queued |= ACTION_CONFIRM;
  }

  canvas.addEventListener('pointerdown', (e) => {
    const { x, y } = toGame(e.clientX, e.clientY);
    setMouse(x, y);
    onPointer(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = toGame(e.clientX, e.clientY);
    setMouse(x, y);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === ' ' || k === 'enter') { queued |= ACTION_CONFIRM; e.preventDefault(); }
    else if (k === 'p') queued |= ACTION_PAUSE;
    else if (k === 'n') queued |= ACTION_END_DAY;
    else if (k === 'm') queued |= ACTION_MUTE;
    else if (k === 'r') world.refillCan();
    else if (k === 'w') { state.tool = TOOL_CAN; world.say('Ember dipilih — klik bedengan untuk menyiram.'); }
    else if (k === 'h') { state.tool = TOOL_HAND; world.say('Tangan dipilih — klik tanaman SIAP PANEN.'); }
    else if (k >= '1' && k <= '5') {
      const id = CROP_ORDER[Number(k) - 1];
      state.selectedSeed = id;
      state.tool = id;
      world.say(`Benih ${id} dipilih.`);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return { takeActions };
}
