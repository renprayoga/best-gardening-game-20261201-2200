// Boot and the one loop: input is read every frame, the garden ticks in
// fixed 1/60 s steps, and the painter draws what is there. The game moves
// between five screens: title, play, paused, the day-end card, and the
// harvest festival when the 28-day year is over.
//
// ?seed=N fixes the weather and pests. ?shot=cover|harvest|rain|dawn (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGarden, TOOL_CAN } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_END_DAY, ACTION_MUTE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts one visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden);
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, scene.screen, scene.best, STEP);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, garden, (x, y) => renderer.setMouse(x, y), (name) => audio.play(name));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function bankBest() {
    if (garden.state.earned > best) {
      best = garden.state.earned;
      saveBest(best);
    }
  }

  function startGame() {
    garden.reset();
    garden.state.tool = TOOL_CAN;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Berkebun. Tanam benih, siram dengan ember, panen saat siap.');
  }

  function finishDay() {
    const card = garden.closeDay();
    screen = SCREEN_SUMMARY;
    if (card.seasonChanged) audio.play('season');
    announce(`Hari ${card.day} selesai. ${card.grew} tanaman tumbuh.`);
  }

  function closeSummary() {
    garden.state.dayCard = null;
    bankBest();
    if (garden.state.yearDone) {
      screen = SCREEN_OVER;
      announce(`Panen Raya selesai. ${garden.state.earned} koin terkumpul.`);
    } else {
      screen = SCREEN_PLAY;
      announce(`Hari ${garden.state.day} di ${garden.seasonNow().name}. Lanjut berkebun.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      finishDay();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Jeda.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Lanjut berkebun.');
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_SUMMARY) closeSummary();
      else if (screen === SCREEN_OVER) startGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      garden.advance(STEP);
      accumulator -= STEP;
    }
    renderer.draw(garden.state, screen, best, STEP);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Kebun Nusa. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
