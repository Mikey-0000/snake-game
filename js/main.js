// main.js: the loop, the side-panel numbers, button wiring and startup. Loaded last.
let lastTs = 0;
const shown = {};   // what each number on the page says now, so we only touch the page when it changes

function setText(id, v) {
  v = String(v);
  if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; }
}

const POWER_NAMES = { slow: 'Slow-mo', ghost: 'Ghost', magnet: 'Magnet', shrink: 'Shrunk!' };
const COMBO_BANNER = { 3: 'COMBO x3', 4: 'x4 NICE!', 5: 'x5 MAX!' };

function handleEvents() {
  g.drain().forEach((e) => {
    if (e.t === 'eat') {
      fxBurst(e, pal.food, 16 + e.combo * 4, 4.5);
      fxFloat(e, '+' + e.pts, pal.food);
      if (e.combo >= 3) {                       // a big combo: flash, a short freeze, a banner and a louder sound
        fxFlash(0.45 + (e.combo - 3) * 0.2, pal.bonus);
        fxBanner(COMBO_BANNER[e.combo], pal.bonus);
        if (!reduceMotion) hitStop = 70 + (e.combo - 3) * 45;
        sfx('combo', e.combo - 2);
      } else sfx('eat', e.combo);
    } else if (e.t === 'bonus') {
      fxBurst(e, pal.bonus, 36, 6); fxFloat(e, '+' + e.pts, pal.bonus); sfx('bonus');
    } else if (e.t === 'power') {
      const c = POWER_STYLE[e.type].colour;
      fxBurst(e, c, 28, 5); fxFloat(e, POWER_NAMES[e.type], c); sfx('power', e.type);
      if (e.type === 'shrink') fxShake(4);
    } else if (e.t === 'poison') {
      fxBurst(e, '#60c060', 26, 4); fxFloat(e, 'POISON! -20', '#60c060'); fxShake(8); fxFlash(0.3, '#60c060'); sfx('poison');
    } else if (e.t === 'trap') {
      fxBurst(e, pal.food, 20, 4); fxFloat(e, 'REVERSED!', pal.food); fxShake(5); sfx('trap');
    } else if (e.t === 'mouse') {
      fxBurst(e, pal.bonus, 40, 6); fxFloat(e, '+' + e.pts, pal.bonus); fxBanner('MOUSE!', pal.bonus); sfx('mouse');
    } else if (e.t === 'fxEnd') {
      sfx('fxEnd');
    } else if (e.t === 'trim') {
      fxBurst(e, pal.a, 24, 5); fxShake(6); sfx('trim');
    } else if (e.t === 'rock') {
      sfx('rock');
    } else if (e.t === 'end') {
      if (['wall', 'rock', 'self'].includes(e.reason)) {        // death: the snake breaks apart block by block
        sfx('die'); sfx('shatter'); fxShake(14);
        shattered = true; dying = true;
        fxBreakSnake(g.snake, (i) => mix(pal.a, pal.b, g.snake.length > 1 ? i / (g.snake.length - 1) : 0));
      } else {
        sfx(e.reason === 'time' ? 'time' : 'win');
        showGameOver();
      }
    }
  });
}

const CHIPS = [['slow', 'chipSlow', 'SLOW-MO'], ['ghost', 'chipGhost', 'GHOST'], ['magnet', 'chipMagnet', 'MAGNET'], ['rev', 'chipRev', 'REVERSED']];

function updateHud() {
  const timeMode = !!g.mode.lbTime;
  setText('score', g.score);
  setText('best', timeMode ? (bestScore ? fmtTimeMs(bestScore) : '--') : Math.max(bestScore, g.score));
  $('bestLabel').textContent = timeMode ? 'Best time' : 'Best';
  setText('len', g.mode.goalLen ? g.snake.length + '/' + g.mode.goalLen : g.snake.length);
  setText('time', g.mode.timeLimit ? fmtTime(g.timeLeft()) : timeMode ? fmtTimeMs(g.elapsed) : fmtTime(g.elapsed));
  setText('combo', g.combo > 1 ? 'x' + g.combo : '-');
  $('comboBar').style.width = (g.comboLeft > 0 ? (g.comboLeft / COMBO_MS) * 100 : 0).toFixed(0) + '%';
  setText('stApples', g.apples);
  setText('stApm', g.applesPerMin().toFixed(1));
  setText('stCombo', g.bestCombo);
  setText('stStars', g.bonusesEaten);
  setText('stPowers', g.powersTaken);
  setText('stMice', g.miceCaught);
  setText('stSpeed', g.tps() + ' / s');
  setText('tGames', totals.games);
  setText('tApples', totals.apples);
  setText('tLongest', totals.longest);
  CHIPS.forEach(([k, id, label]) => {
    const chip = $(id), ms = g.eff[k];
    chip.classList.toggle('hidden', !(ms > 0));
    if (ms > 0) setText(id, label + ' ' + (ms / 1000).toFixed(1));
  });
}

function frame(ts) {
  const dt = Math.min(100, ts - lastTs || 0);
  lastTs = ts;
  const running = started && !paused && g.alive && !replay;
  if (hitStop > 0) hitStop -= dt;                          // a short freeze after a big combo
  else if (running) {
    acc += dt;
    for (let n = 0; acc >= g.stepMs() && n < 6 && g.alive; n++) { acc -= g.stepMs(); g.step(); handleEvents(); if (hitStop > 0) break; }
    if (!g.alive) acc = 0;
  }
  fxUpdate(dt);
  if (dying && fxDebrisDone()) { dying = false; showGameOver(); }
  if (replay) replayTick(dt);
  dangerNow = running && g.alive ? g.danger() : null;
  $('boardWrap').classList.toggle('danger', !!dangerNow && dangerNow.level === 2);
  musicSync(running);
  render(ts);
  updateHud();
  requestAnimationFrame(frame);
}

// ---- floating background squares ----
function buildBackground() {
  const bg = $('bg');
  for (let i = 0; i < 14; i++) {
    const s = el('i');
    s.style.left = Math.random() * 100 + '%';
    s.style.width = s.style.height = 14 + Math.random() * 26 + 'px';
    s.style.animationDuration = 22 + Math.random() * 30 + 's';
    s.style.animationDelay = -Math.random() * 40 + 's';
    bg.appendChild(s);
  }
}

function setMotion(reduce) {
  reduceMotion = reduce;
  document.body.classList.toggle('reduce', reduce);
  $('btnMotion').textContent = 'Motion: ' + (reduce ? 'reduced' : 'full');
  store.set('snake-reduce', reduce ? '1' : '0');
}

// ---- wiring and start ----
buildModeButtons();
buildThemeButtons();
buildBackground();
bindInput();
$('verNote').textContent = 'Version ' + VERSION + ' \u00b7 made by ';
{ const a = el('a', '', AUTHOR); a.href = AUTHOR_URL; a.target = '_blank'; a.rel = 'noopener'; $('verNote').appendChild(a); }
$('btnSound').addEventListener('click', (e) => { setMuted(!muted); e.currentTarget.blur(); });
$('btnMusic').addEventListener('click', (e) => { setMusic(!musicOn); e.currentTarget.blur(); });
$('btnMotion').addEventListener('click', (e) => { setMotion(!reduceMotion); e.currentTarget.blur(); });
$('btnReplay').addEventListener('click', (e) => { startReplay(); e.currentTarget.blur(); });
$('btnReset').addEventListener('click', (e) => {
  if (!confirm('Delete all saved scores and totals?')) return;
  MODE_ORDER.forEach((id) => store.set(lbKey(id), '[]'));
  totals = { games: 0, apples: 0, longest: 0 }; store.set(TOTALS_KEY, JSON.stringify(totals));
  renderLB(); e.currentTarget.blur();
});
$('saveScore').addEventListener('click', saveScore);
$('overlay').addEventListener('click', (e) => {
  if (e.target.closest('#nameForm') || e.target.closest('button')) return;
  if (g.over) restart(); else if (!started) beginRun(g.dir); else if (paused) togglePause();
});

const savedTheme = store.get('snake-theme');
setMuted(muted);
setMusic(musicOn);
setMotion(store.get('snake-reduce') === '1' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
setTheme(THEMES.some((t) => t.id === savedTheme) ? savedTheme : 'candy');
startMode('classic');
requestAnimationFrame(frame);
