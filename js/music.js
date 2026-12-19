// music.js: a soft synth loop (Web Audio, no files). It gets faster as the snake does. U toggles it.
// Needs: sound.js (ac, muted), state.js (store, g).
let musicOn = store.get('snake-music') === '1';
const MUSIC = { timer: null, next: 0, step: 0, master: null, running: false };
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];   // Am  F  C  G (the default)
const BRIGHT = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];   // C  Am  F  G
// every theme has its own tune flavour: chords and the wave that plays the arpeggio
const MUSIC_STYLE = {
  candy: { chords: BRIGHT, wave: 'sine', vol: 0.7 }, meadow: { chords: BRIGHT, wave: 'triangle', vol: 0.5 },
  starlight: { chords: [[62, 65, 69], [58, 62, 65], [55, 58, 62], [57, 61, 64]], wave: 'sine', vol: 0.8 },   // Dm  Bb  Gm  A
  pixel: { chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], wave: 'square', vol: 0.22 },     // C  G  Am  F
  lagoon: { chords: [[62, 65, 69], [58, 62, 65], [53, 57, 60], [60, 64, 67]], wave: 'sine', vol: 0.8 },       // Dm  Bb  F  C
  honey: { chords: BRIGHT, wave: 'triangle', vol: 0.5 }, cloud: { chords: [[65, 69, 72], [62, 65, 69], [60, 64, 67], [67, 71, 74]], wave: 'sine', vol: 0.7 },
};
const ARP = [0, 1, 2, 1, 2, 1, 2, 1];
const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

function musicNote(freq, when, dur, type, vol) {
  const c = ac(); if (!c || !MUSIC.master) return;
  const o = c.createOscillator(), gain = c.createGain();
  o.type = type; o.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(vol, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(gain); gain.connect(MUSIC.master);
  o.start(when); o.stop(when + dur + 0.05);
}

function musicBpm() {
  const t = g.eff.slow > 0 ? g.tps() * 2 : g.tps();          // slow-mo apple: the music stays calm too
  return Math.min(150, 84 + (t - 9) * 5) * (g.eff.slow > 0 ? 0.6 : 1);
}

function musicSched() {
  const c = ac(); if (!c) return;
  const eighth = 60 / musicBpm() / 2;
  while (MUSIC.next < c.currentTime + 0.18) {
    const style = MUSIC_STYLE[themeId] || { chords: CHORDS, wave: 'triangle', vol: 0.5 };
    const i = MUSIC.step % 8, chord = style.chords[Math.floor(MUSIC.step / 8) % 4];
    musicNote(midiHz(chord[ARP[i]] + 12), MUSIC.next, eighth * 1.6, style.wave, style.vol);
    if (i === 0) musicNote(midiHz(chord[0] - 24), MUSIC.next, eighth * 7, 'sine', 0.9);
    if (i === 4) musicNote(midiHz(chord[2] - 12), MUSIC.next, eighth * 3, 'sine', 0.25);
    MUSIC.next += eighth; MUSIC.step++;
  }
}

function musicStart() {
  const c = ac(); if (!c || MUSIC.running) return;
  MUSIC.master = c.createGain(); MUSIC.master.gain.value = 0.06; MUSIC.master.connect(c.destination);
  MUSIC.next = c.currentTime + 0.05; MUSIC.running = true;
  MUSIC.timer = setInterval(musicSched, 40);
}
function musicStop() {
  if (!MUSIC.running) return;
  clearInterval(MUSIC.timer); MUSIC.running = false;
  const m = MUSIC.master, c = ac();
  if (m && c) { m.gain.setTargetAtTime(0, c.currentTime, 0.08); setTimeout(() => { try { m.disconnect(); } catch (e) { /* already gone */ } }, 400); }
  MUSIC.master = null;
}
// called every frame: play only while a run is actually going
function musicSync(playing) {
  const want = playing && musicOn && !muted;
  if (want && !MUSIC.running) musicStart();
  else if (!want && MUSIC.running) musicStop();
}
function setMusic(on) {
  musicOn = on; store.set('snake-music', on ? '1' : '0');
  const b = document.getElementById('btnMusic');
  if (b) b.textContent = 'Music: ' + (on ? 'on' : 'off') + ' (U)';
}
