// Ashen Deck — synthesized WebAudio sound effects, no audio assets.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.1, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(); s.buffer = buf;
  const g = a.createGain(); g.gain.value = vol;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}
export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.06),
  card: () => { noise(0.12, 0.05); tone(440, 0.08, 'triangle', 0.05, 220); },
  hit: () => { noise(0.15, 0.16); tone(140, 0.16, 'sawtooth', 0.1, -70); },
  block: () => tone(300, 0.12, 'square', 0.06, 120),
  hurt: () => tone(220, 0.2, 'sawtooth', 0.12, -110),
  poison: () => tone(520, 0.25, 'sine', 0.08, -320),
  coin: () => { tone(990, 0.08, 'square', 0.05); tone(1320, 0.14, 'square', 0.05, 0, 0.07); },
  heal: () => { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, 0, 0.1); },
  power: () => { tone(392, 0.2, 'triangle', 0.1); tone(587, 0.26, 'triangle', 0.1, 0, 0.09); },
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, 0, i * 0.13)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, 0, i * 0.16)),
  turn: () => tone(880, 0.07, 'triangle', 0.05),
};
