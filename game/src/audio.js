// Small synthesised sounds — no audio files, no network: short
// oscillator notes for each garden action, through one AudioContext that
// only wakes up after the first user gesture.
const NOTES = {
  plant: [[440, 0.1, 'triangle'], [660, 0.12, 'triangle']],
  water: [[620, 0.14, 'sine'], [480, 0.12, 'sine']],
  harvest: [[780, 0.09, 'triangle'], [1040, 0.14, 'triangle']],
  coin: [[990, 0.08, 'square'], [1320, 0.16, 'square']],
  error: [[150, 0.16, 'sawtooth']],
  season: [[520, 0.12, 'sine'], [660, 0.12, 'sine'], [880, 0.2, 'sine']],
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
    const notes = NOTES[name] ?? NOTES.error;
    try {
      if (ac.state === 'suspended') void ac.resume();
      let at = ac.currentTime;
      for (const [freq, dur, type] of notes) {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.07, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(at);
        osc.stop(at + dur);
        at += dur * 0.7;
      }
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
