// sound.js: sound effects made with the Web Audio API (no sound files). M mutes.
// Needs: state.js (store).
let audioCtx = null;
let muted = store.get('snake-muted') === '1';

function ac() {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; } }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// each theme has its own sound: Pixel Peach keeps the 8-bit square waves, the others use softer waves
const VOICES = {
  candy: { square: 'sine', sawtooth: 'triangle' }, meadow: { square: 'triangle', sawtooth: 'triangle' },
  starlight: { square: 'sine', sawtooth: 'sine' }, lagoon: { square: 'sine', sawtooth: 'sine', bloop: true },
  honey: { square: 'triangle', sawtooth: 'triangle' }, cloud: { square: 'sine', sawtooth: 'sine' }, notebook: { square: 'triangle', sawtooth: 'triangle' },
};

function tone(freq, dur, type, slide, vol, delay) {
  const c = ac(); if (!c) return;
  const voice = VOICES[themeId] || {}, want = type || 'square';
  if (voice[want]) { type = voice[want]; vol = (vol || 0.06) * 1.5; }        // softer waves are quieter, so lift them a little
  if (voice.bloop && !slide) slide = freq * 0.45;                              // Lagoon: every sound is a little bloop
  const t0 = c.currentTime + (delay || 0);
  const o = c.createOscillator(), gain = c.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.06, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(gain); gain.connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

const SFX = {
  start() { tone(330, 0.12, 'square', 330); },
  eat(combo) { const up = (combo || 1) * 60; tone(480 + up, 0.09, 'square', 380); },
  bonus() { [700, 880, 1180].forEach((f, i) => tone(f, 0.1, 'triangle', 0, 0.07, i * 0.07)); },
  trim() { tone(260, 0.18, 'sawtooth', -160, 0.05); },
  rock() { tone(120, 0.08, 'square', 0, 0.04); },
  die() { tone(240, 0.5, 'sawtooth', -200, 0.08); tone(90, 0.6, 'square', -40, 0.05, 0.05); },
  combo(n) { [523, 659, 784, 1046, 1318].slice(0, n + 1).forEach((f, i) => tone(f, 0.12, 'square', 0, 0.1 + n * 0.02, i * 0.055)); },   // louder the higher the combo
  power(type) { const f = { slow: 300, ghost: 880, magnet: 600, shrink: 440 }[type] || 500; tone(f, 0.12, 'triangle', f, 0.08); tone(f * 1.5, 0.16, 'triangle', 0, 0.06, 0.08); },
  poison() { tone(200, 0.3, 'sawtooth', -120, 0.07); tone(150, 0.3, 'square', -90, 0.04, 0.06); },
  trap() { [500, 420, 500, 420].forEach((f, i) => tone(f, 0.07, 'square', 0, 0.05, i * 0.07)); },
  mouse() { [900, 1200, 1500].forEach((f, i) => tone(f, 0.06, 'square', 0, 0.06, i * 0.05)); },
  shatter() { for (let i = 0; i < 6; i++) tone(180 + Math.random() * 500, 0.1, 'square', -120, 0.04, i * 0.06); },
  fxEnd() { tone(300, 0.08, 'sine', -60, 0.04); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'triangle', 0, 0.07, i * 0.1)); },
  time() { [660, 520, 400].forEach((f, i) => tone(f, 0.16, 'square', 0, 0.05, i * 0.12)); },
};

function sfx(name, arg) { if (!muted) { try { SFX[name](arg); } catch (e) { /* audio blocked: stay silent */ } } }

function setMuted(m) {
  muted = m;
  store.set('snake-muted', m ? '1' : '0');
  const b = document.getElementById('btnSound');
  if (b) b.textContent = 'Sound: ' + (m ? 'off' : 'on') + ' (M)';
}
