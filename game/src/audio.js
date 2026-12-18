// Tiny WebAudio synth: no audio files, every effect is an oscillator blip.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  playCard() { tone(330, 0.12, 'triangle', 0.12, 0, 520); tone(880, 0.09, 'sine', 0.05, 0.05); },
  attack() { tone(180, 0.16, 'square', 0.10, 0, 70); tone(90, 0.2, 'sine', 0.16, 0.02, 50); },
  hurt() { tone(240, 0.14, 'sawtooth', 0.07, 0, 120); },
  death() { tone(420, 0.3, 'triangle', 0.10, 0, 90); },
  heal() { tone(523, 0.14, 'sine', 0.08); tone(784, 0.18, 'sine', 0.08, 0.1); },
  combo() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, i * 0.09)); },
  coin() { tone(988, 0.08, 'square', 0.05); tone(1319, 0.12, 'square', 0.05, 0.07); },
  turn() { tone(440, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, 0.09); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, i * 0.17)); },
};
