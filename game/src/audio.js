// Procedural WebAudio: bells, card swishes and hits are synthesised, never
// loaded, so the game makes no network request. M toggles mute. The context
// is created lazily on the first user gesture, as browsers require.

let ctx = null;
let muted = false;

// Browsers only allow audio after a gesture; main.js calls this on the
// first click or keypress so the first card already swishes.
export function unlockAudio() { ensure(); }

export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 1400, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noise(0.14, 0.06, 2200); tone(620, 0.09, 'triangle', 0.05, 940); },
  hit() { noise(0.16, 0.14, 700); tone(150, 0.18, 'square', 0.07, 70); },
  bigHit() { noise(0.3, 0.2, 420); tone(95, 0.34, 'square', 0.11, 48); },
  block() { tone(340, 0.16, 'triangle', 0.1, 300); tone(510, 0.12, 'sine', 0.06, null, 0.03); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.09, 130); },
  heal() { tone(523, 0.22, 'sine', 0.08); tone(784, 0.3, 'sine', 0.08, null, 0.1); },
  coin() { tone(1180, 0.1, 'square', 0.05); tone(1560, 0.16, 'square', 0.05, null, 0.07); },
  draw() { noise(0.1, 0.045, 3000); },
  turn() { tone(392, 0.16, 'triangle', 0.08); tone(587, 0.2, 'triangle', 0.08, null, 0.09); },
  bell() { // an inharmonic bronze toll: fundamental + two partials
    tone(196, 1.6, 'sine', 0.16); tone(294, 1.2, 'sine', 0.08); tone(466, 0.8, 'sine', 0.05);
  },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.11, null, i * 0.14)); sfx.bell(); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.2)); },
};
