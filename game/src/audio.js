// Tiny synthesised sounds — no audio files, no network: a few oscillator
// blips for plant, water, harvest, coin and error, through one AudioContext
// that only starts after the first user gesture.
const SOUNDS = {
  plant: [520, 0.09, 'triangle'],
  water: [740, 0.12, 'sine'],
  harvest: [880, 0.1, 'triangle'],
  coin: [1180, 0.14, 'square'],
  error: [180, 0.12, 'sawtooth'],
};

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      context = null;
    }
    return context;
  }

  function play(name) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const [freq, dur, type] = SOUNDS[name] ?? SOUNDS.error;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  return { play, toggleMute };
}
