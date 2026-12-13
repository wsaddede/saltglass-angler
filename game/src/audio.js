// audio.js — WebAudio-synthesised sound: cast, plip, bite, reel, catch.
// No audio files. Starts on first user gesture (browser policy).

let ctx = null, master = null, waveGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  // Gentle looping wave wash: filtered noise with a slow swell.
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 520;
  waveGain = ctx.createGain(); waveGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain); lfoGain.connect(waveGain.gain);
  src.connect(filt); filt.connect(waveGain); waveGain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noiseBurst(dur, freq, vol, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

export const sfx = {
  cast() { noiseBurst(0.35, 1400, 0.12); tone(700, 0.3, 'sine', 0.05, 1500); },
  plip(big = false) { tone(big ? 320 : 520, 0.16, 'sine', 0.22, 140); noiseBurst(0.12, 900, 0.1); },
  nibble() { tone(880, 0.07, 'triangle', 0.1); },
  bite() { tone(1320, 0.12, 'triangle', 0.28); tone(1760, 0.18, 'triangle', 0.22, null, 0.07); noiseBurst(0.2, 700, 0.16); },
  hook(perfect) { tone(perfect ? 990 : 660, 0.2, 'square', 0.08, perfect ? 1480 : 880); },
  reelTick() { noiseBurst(0.03, 2600, 0.05); },
  surge() { tone(180, 0.4, 'sawtooth', 0.06, 90); noiseBurst(0.35, 480, 0.12); },
  snap() { noiseBurst(0.08, 3200, 0.3); tone(1400, 0.25, 'sine', 0.15, 300); },
  splash() { noiseBurst(0.4, 650, 0.22); tone(240, 0.3, 'sine', 0.12, 90); },
  coin() { tone(1568, 0.1, 'triangle', 0.16); tone(2093, 0.22, 'triangle', 0.14, null, 0.07); },
  buy() { sfx.coin(); tone(1047, 0.16, 'triangle', 0.12, null, 0.14); },
  denied() { tone(196, 0.18, 'square', 0.07); },
  catchFanfare(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.34, 'triangle', 0.2, null, i * 0.09));
    if (rarity >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, null, 0.38 + i * 0.12));
    if (rarity >= 4) tone(2093, 0.9, 'sine', 0.2, null, 0.65);
  },
  gull() { tone(1450, 0.22, 'sine', 0.05, 980); tone(1380, 0.28, 'sine', 0.04, 900, 0.26); },
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, null, i * 0.16)); },
};
