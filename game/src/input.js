// Mouse and keyboard: every click and key the garden answers to, mapped
// to the garden's actions. Hit regions come from render.js, so the picture
// and the pointer can never disagree. A failed action is never silent: it
// says why, and plays the error note.
import { CROP_ORDER, CROPS } from './config.js';
import { bedRect, TOOL_CAN, TOOL_HAND, ripe } from './world.js';
import { WELL_RECT, END_DAY_RECT, seedSlotRect } from './render.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function createInput(canvas, garden, setMouse, playSound = () => {}) {
  const state = garden.state;
  let queued = 0;

  function toGame(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * 1280,
      y: ((clientY - r.top) / r.height) * 720,
    };
  }

  function clickSeedSlot(x, y) {
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const rect = seedSlotRect(i);
      if (!inside(rect, x, y)) continue;
      const id = CROP_ORDER[i];
      // The right-hand end of the slot is the BELI pill.
      if (x > rect.x + rect.width - 78) {
        if (garden.buySeed(id)) playSound('coin');
        else playSound('error');
        return true;
      }
      state.seed = id;
      state.tool = id;
      playSound('plant');
      garden.note(`Benih ${CROPS[id].name} dipilih — klik bedengan kosong untuk menanam.`);
      return true;
    }
    return false;
  }

  function clickPlot(x, y) {
    for (let i = 0; i < state.plots.length; i += 1) {
      if (!inside(bedRect(i), x, y)) continue;
      const plot = state.plots[i];
      if (plot.bug > 0) {
        if (garden.chaseBug(i)) playSound('harvest');
        return true;
      }
      if (state.tool === TOOL_CAN) {
        if (!plot.crop) {
          garden.note('Bedengan kosong — pilih benih dulu, baru disiram.');
          playSound('error');
          return false;
        }
        if (plot.wet >= 100) {
          garden.note('Tanah sudah basah — tidak perlu disiram lagi.');
          playSound('error');
          return false;
        }
        if (garden.pour(i)) playSound('water');
        else playSound('error');
        return true;
      }
      if (state.tool === TOOL_HAND) {
        if (ripe(plot)) {
          if (garden.pick(i)) playSound('coin');
          return true;
        }
        garden.note(plot.crop ? 'Belum siap panen — tunggu sampai SIAP PANEN.' : 'Bedengan kosong — pilih benih dulu.');
        playSound('error');
        return false;
      }
      if (garden.sow(i, state.seed)) playSound('plant');
      else playSound('error');
      return true;
    }
    return false;
  }

  function onPointer(clientX, clientY) {
    const { x, y } = toGame(clientX, clientY);
    if (inside(WELL_RECT, x, y)) {
      if (garden.fillCan()) playSound('water');
      else playSound('error');
      return;
    }
    if (inside(END_DAY_RECT, x, y)) {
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
    if (k === ' ' || k === 'enter') { queued |= ACTION_CONFIRM; e.preventDefault(); }
    else if (k === 'p') queued |= ACTION_PAUSE;
    else if (k === 'n') queued |= ACTION_END_DAY;
    else if (k === 'm') queued |= ACTION_MUTE;
    else if (k === 'r') {
      if (garden.fillCan()) playSound('water');
      else playSound('error');
    }
    else if (k === 'w') { state.tool = TOOL_CAN; garden.note('Ember dipilih — klik bedengan untuk menyiram.'); }
    else if (k === 'h') { state.tool = TOOL_HAND; garden.note('Tangan dipilih — klik tanaman SIAP PANEN.'); }
    else if (k >= '1' && k <= '5') {
      const id = CROP_ORDER[Number(k) - 1];
      state.seed = id;
      state.tool = id;
      garden.note(`Benih ${CROPS[id].name} dipilih.`);
    }
  });

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return { takeActions };
}
