// All sound is synthesized with WebAudio: short oscillator blips and a little
// filtered noise. No audio files, no network, nothing to load.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splash() {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * 0.18);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, ac.currentTime);
  filter.frequency.exponentialRampToValueAtTime(500, ac.currentTime + 0.18);
  const amp = ac.createGain();
  amp.gain.value = 0.16;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() { tone(180, 0.12, 'triangle', 0.14, 0, 90); },
  water() { splash(); tone(520, 0.1, 'sine', 0.05, 0.05, 300); },
  harvest() { tone(523, 0.12, 'triangle', 0.12); tone(659, 0.12, 'triangle', 0.12, 0.09); tone(784, 0.2, 'triangle', 0.12, 0.18); },
  coin() { tone(988, 0.1, 'sine', 0.1); tone(1319, 0.22, 'sine', 0.1, 0.08); },
  till() { tone(140, 0.1, 'square', 0.06, 0, 90); tone(110, 0.12, 'square', 0.06, 0.07, 70); },
  error() { tone(160, 0.16, 'sawtooth', 0.05, 0, 110); },
  day() { tone(392, 0.15, 'triangle', 0.1); tone(523, 0.15, 'triangle', 0.1, 0.12); tone(659, 0.3, 'triangle', 0.1, 0.24); },
  click() { tone(700, 0.05, 'sine', 0.06); },
  yearEnd() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, i * 0.14)); },
};
