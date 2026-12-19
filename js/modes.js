// modes.js: the mode buttons, starting a run, and the overlay messages (ready / paused / game over).
// Needs: constants.js, state.js, leaderboard.js, effects.js, sound.js.
const modeButtons = [];

function buildModeButtons() {
  const row = $('modeRow');
  MODE_ORDER.forEach((id, i) => {
    const b = el('button', 'pill', MODES[id].name);
    b.type = 'button'; b.dataset.mode = id; b.title = 'Press ' + (i + 1);
    b.addEventListener('click', () => { startMode(id); b.blur(); });
    row.appendChild(b); modeButtons.push(b);
  });
}

function showOverlay(title, sub, hint, kind) {
  const o = $('overlay');
  o.className = 'show ' + (kind || '');
  $('ovTitle').textContent = title;
  $('ovSub').textContent = sub || '';
  $('ovHint').textContent = hint || '';
  $('nameForm').classList.add('hidden');
  $('btnReplay').classList.add('hidden');
}
function hideOverlay() { $('overlay').className = ''; }

function startMode(id) {
  modeId = id;
  const seed = MODES[id].daily ? hashString('snake-' + todayKey()) : newSeed();
  g.reset(id, seed);
  if (replay) endReplay(true);
  started = false; paused = false; overShown = false; acc = 0;
  shattered = false; dying = false; hitStop = 0; overSaved = false;
  setView(g);
  fxClear();
  modeButtons.forEach((b) => b.classList.toggle('active', b.dataset.mode === id));
  $('modeDesc').textContent = MODES[id].desc;
  $('timeLabel').textContent = MODES[id].timeLimit ? 'Left' : 'Time';
  showOverlay(MODES[id].name.toUpperCase(), MODES[id].desc, (TOUCH ? 'Tap the board or an arrow to start' : 'Press an arrow key or WASD to start'), 'ready');
  renderLB();
}

const OVER_TEXT = {
  wall: 'You hit the wall', rock: 'You hit a rock', self: 'You bit your tail',
  time: "Time's up", win: 'You filled the whole board!', goal: 'Length ' + MODES.sprint.goalLen + ' reached',
};
const DEATHS = ['wall', 'rock', 'self'];

function showGameOver() {
  overShown = true;
  addRunToTotals();
  presentOver();
}

// the game over screen (also shown again when a replay ends)
function presentOver() {
  const won = g.over === 'win' || g.over === 'goal';
  const title = won ? 'YOU WIN' : g.over === 'time' ? "TIME'S UP" : 'GAME OVER';
  const detail = g.mode.lbTime && g.over === 'goal' ? 'Time ' + fmtTimeMs(g.result()) : 'Score ' + g.score + ' · Length ' + g.snake.length;
  showOverlay(title, OVER_TEXT[g.over] + ' · ' + detail, (TOUCH ? 'Tap the board to play again' : 'R or Enter: play again'), 'over');
  if (DEATHS.includes(g.over) && g.history.length > 2) $('btnReplay').classList.remove('hidden');
  const eligible = !g.mode.lbTime || g.over === 'goal';       // a Sprint run only counts if you reached the goal
  if (!overSaved && eligible && lbQualifies(modeId, g.result())) {
    $('nameForm').classList.remove('hidden');
    $('nameInput').value = store.get('snake-name') || '';
    $('ovHint').textContent = 'New top 5! Enter your name.';
    setTimeout(() => { try { $('nameInput').focus(); } catch (e) { /* ignore */ } }, 50);
  }
}

function saveScore() {
  const name = $('nameInput').value.trim() || 'Player';
  store.set('snake-name', name);
  lbAdd(modeId, name, g.result(), g.snake.length);
  overSaved = true;
  $('nameForm').classList.add('hidden');
  $('ovHint').textContent = 'Saved. ' + (TOUCH ? 'Tap the board to play again' : 'R or Enter: play again');
  $('nameInput').blur();
  renderLB();
}

function togglePause() {
  if (!started || !g.alive) return;
  paused = !paused;
  if (paused) showOverlay('PAUSED', '', (TOUCH ? 'Tap the board or an arrow to resume' : 'P or any arrow key to resume · R to restart'), 'paused');
  else hideOverlay();
}

function beginRun(dir) {            // first key of a run
  if (dir === OPP[g.dir]) return;
  started = true; paused = false;
  hideOverlay();
  g.queueTurn(dir);
  sfx('start');
}
