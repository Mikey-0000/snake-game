// input.js: keyboard, swipe and on-screen buttons. They all end up in press(dir).
// Needs: state.js, modes.js, replay.js, themes.js, sound.js, music.js.
const KEYMAP = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT',
};

function press(dir) {
  if (g.over) return;
  if (!started) { beginRun(dir); return; }
  if (paused) { togglePause(); }
  if (g.queueTurn(dir)) sfx('turn');
}

function restart() { startMode(modeId); }

function onKeyDown(e) {
  if (replay) { endReplay(); return; }                       // any key skips the replay
  if (e.target && e.target.tagName === 'INPUT') {            // typing a name
    if (e.key === 'Enter') saveScore();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const dir = KEYMAP[key];
  if (dir) { e.preventDefault(); press(dir); return; }
  if (key === 'p') togglePause();
  else if (key === 'r') restart();
  else if (key === 'm') setMuted(!muted);
  else if (key === 'u') setMusic(!musicOn);
  else if (key === 'v') startReplay();
  else if (key === 't') cycleTheme();
  else if (key === 'Enter' && g.over) restart();
  else if (key === ' ') { e.preventDefault(); if (g.over) restart(); else if (!started) beginRun(g.dir); else togglePause(); }
  else if (key >= '1' && key <= String(MODE_ORDER.length)) startMode(MODE_ORDER[+key - 1]);
}

function bindSwipe() {
  const wrap = $('boardWrap');
  let sx = 0, sy = 0, tracking = false;
  wrap.addEventListener('touchstart', (e) => {
    if (e.target.closest && e.target.closest('input, button, form')) { tracking = false; return; }   // tapping Save, the name box or Watch replay is not a swipe
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; tracking = true;
  }, { passive: true });
  wrap.addEventListener('touchmove', (e) => { if (tracking) e.preventDefault(); }, { passive: false });
  wrap.addEventListener('touchend', (e) => {
    if (!tracking) return; tracking = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) { if (replay) endReplay(); else if (g.over) restart(); else if (!started) beginRun(g.dir); else if (paused) togglePause(); return; }
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP'));
  });
}

function bindInput() {
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('blur', () => { if (started && g.alive && !paused) togglePause(); });   // alt-tab pauses
  document.querySelectorAll('#touch button').forEach((b) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(b.dataset.dir); });
  });
  bindSwipe();
}
