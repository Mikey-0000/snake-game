// tests/run.js: tests the rules in game.js on their own (no browser). Run: node tests/run.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['constants', 'util', 'game'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8')).join('\n');
const L = vm.runInNewContext(src + '\n({Game, MODES, COLS, ROWS, DIRS, OPP, BONUS_EVERY, COMBO_MS, SLOW_MS, GHOST_MS, MAGNET_MS, TRAP_MS, POISON_SHRINK, HISTORY_FRAMES, MODE_ORDER, fmtTimeMs})', {});
const { Game, MODES, COLS, ROWS, SLOW_MS, GHOST_MS, MAGNET_MS, TRAP_MS, HISTORY_FRAMES, MODE_ORDER, fmtTimeMs } = L;

let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } }
function eq(a, b, m) { if (a !== b) throw new Error((m || '') + ' expected ' + b + ' got ' + a); }
function ok(c, m) { if (!c) throw new Error(m || 'not true'); }
const steps = (g, n) => { for (let i = 0; i < n && g.alive; i++) g.step(); };
const free = (g) => { g.food = { x: 0, y: 0 }; };   // park the apple out of the way

t('same seed gives the same apples', () => {
  const a = new Game(), b = new Game(); a.reset('classic', 42); b.reset('classic', 42);
  eq(JSON.stringify(a.food), JSON.stringify(b.food));
  let differs = false; for (let k = 43; k < 60; k++) { const c = new Game(); c.reset('classic', k); if (JSON.stringify(c.food) !== JSON.stringify(a.food)) differs = true; } ok(differs, 'other seeds differ');
});
t('apple never spawns on the snake', () => {
  for (let s = 1; s < 300; s++) { const g = new Game(); g.reset('classic', s); ok(!g.snake.some((p) => p.x === g.food.x && p.y === g.food.y), 'seed ' + s); }
});
t('classic: wall kills', () => {
  const g = new Game(); g.reset('classic', 1); free(g); steps(g, 100);
  eq(g.alive, false); eq(g.over, 'wall');
});
t('wrap: walls do not kill', () => {
  const g = new Game(); g.reset('wrap', 1); free(g); g.food = { x: 5, y: 0 }; steps(g, COLS * 2);
  eq(g.alive, true); ok(g.snake[0].x >= 0 && g.snake[0].x < COLS);
});
t('cannot reverse into yourself', () => {
  const g = new Game(); g.reset('classic', 1); free(g);
  eq(g.queueTurn('LEFT'), false); g.step(); eq(g.dir, 'RIGHT');
});
t('two quick turns are both used (buffered)', () => {
  const g = new Game(); g.reset('classic', 1); free(g);
  g.queueTurn('UP'); g.queueTurn('LEFT'); g.step(); eq(g.dir, 'UP'); g.step(); eq(g.dir, 'LEFT');
});
t('quick U-turn buffer cannot make a 180', () => {
  const g = new Game(); g.reset('classic', 1); free(g);
  g.queueTurn('UP'); eq(g.queueTurn('DOWN'), false);
});
t('eating grows, scores 10, then combo scales', () => {
  const g = new Game(); g.reset('classic', 1);
  const h = g.snake[0]; g.food = { x: h.x + 1, y: h.y }; g.step();
  eq(g.score, 10); eq(g.snake.length, 4); eq(g.apples, 1);
  const h2 = g.snake[0]; g.food = { x: h2.x + 1, y: h2.y }; g.step();
  eq(g.score, 10 + 20, 'combo x2'); eq(g.combo, 2);
});
t('combo resets after the window', () => {
  const g = new Game(); g.reset('classic', 1);
  const h = g.snake[0]; g.food = { x: h.x + 1, y: h.y }; g.step();
  free(g); g.food = { x: 0, y: 0 }; g.comboLeft = 1; g.step(); eq(g.combo, 0);
});
t('biting yourself ends classic', () => {
  const g = new Game(); g.reset('classic', 1); free(g);
  g.snake = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }, { x: 4, y: 4 }];
  g.dir = 'UP'; g.queueTurn('LEFT'); g.queue = ['LEFT']; g.dir = 'UP';
  // head (5,5) moving LEFT hits (4,5) which is body
  g.step(); eq(g.over, 'self');
});
t('moving into the tail cell is fine (tail moves away)', () => {
  const g = new Game(); g.reset('classic', 1); free(g);
  g.snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }];   // a 2x2 loop, tail at (6,5)
  g.dir = 'UP'; g.queue = ['RIGHT']; g.step(); eq(g.alive, true);
});
t('maze: has rocks, rocks kill, never on snake/apple', () => {
  const g = new Game(); g.reset('maze', 7);
  eq(g.rocks.length, 5);
  ok(!g.rocks.some((r) => (g.food.x === r.x && g.food.y === r.y) || g.snake.some((s) => s.x === r.x && s.y === r.y)));
  g.rocks = [{ x: g.snake[0].x + 1, y: g.snake[0].y }]; g.step(); eq(g.over, 'rock');
});
t('maze: a new rock every 3 apples', () => {
  const g = new Game(); g.reset('maze', 7); g.rocks = [];
  for (let i = 0; i < 3; i++) { const h = g.snake[0], d = { UP: 1 }; g.rocks = []; g.food = { x: (h.x + 1) % COLS, y: h.y }; g.step(); }
  eq(g.rocks.length, 1);
});
t('golden star appears every 5 apples, expires, and grows you by 2', () => {
  const g = new Game(); g.reset('wrap', 3);
  for (let i = 0; i < 5; i++) { const h = g.snake[0]; g.bonus = null; g.food = { x: (h.x + 1) % COLS, y: h.y }; g.step(); }
  ok(g.bonus, 'bonus spawned');
  const len = g.snake.length, b = g.bonus; g.food = { x: 0, y: 0 };
  g.snake = [{ x: b.x - 1, y: b.y }, { x: b.x - 2, y: b.y }, { x: b.x - 3, y: b.y }]; g.dir = 'RIGHT';
  const before = g.score; g.step(); eq(g.score - before, 50);
  g.step(); g.step(); g.step(); eq(g.snake.length, 3 + 2, 'grew by 2 over the next steps');
});
t('star expires', () => {
  const g = new Game(); g.reset('wrap', 3); free(g); g.bonus = { x: 10, y: 3, left: 50 };
  g.step(); g.step(); g.step(); eq(g.bonus, null);
});
t('zen: biting only loses the tail', () => {
  const g = new Game(); g.reset('zen', 1); free(g);
  g.snake = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }, { x: 4, y: 4 }];
  g.dir = 'UP'; g.queue = ['LEFT']; g.step();
  eq(g.alive, true); eq(g.trims, 1); ok(g.snake.length < 7 && g.snake.length >= 3, 'length ' + g.snake.length);
});
t('ultra: ends on time, not death', () => {
  const g = new Game(); g.reset('ultra', 1); free(g);
  let n = 0; while (g.alive && n++ < 5000) { g.food = { x: 0, y: 0 }; g.step(); if (g.snake[0].x === 0 && g.snake[0].y === 0) g.food = { x: 3, y: 3 }; }
  eq(g.over, 'time'); ok(g.elapsed >= 120000);
});
t('daily: same seed same board', () => {
  const a = new Game(), b = new Game(); a.reset('daily', 12345); b.reset('daily', 12345);
  for (let i = 0; i < 20; i++) { const ha = a.snake[0], hb = b.snake[0]; a.food = { x: ha.x + 1, y: ha.y }; b.food = { x: hb.x + 1, y: hb.y }; a.step(); b.step(); }
  eq(JSON.stringify(a.food), JSON.stringify(b.food));
});
t('filling the board wins', () => {
  const g = new Game(); g.reset('wrap', 1);
  // every cell is snake except (0,0); the head sits at (COLS-1,0) and wraps round onto the apple
  g.snake = [{ x: COLS - 1, y: 0 }];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!(x === 0 && y === 0) && !(x === COLS - 1 && y === 0)) g.snake.push({ x, y });
  g.rocks = []; g.bonus = null; g.dir = 'RIGHT'; g.queue = [];
  g.food = { x: 0, y: 0 };
  g.step(); eq(g.alive, false); eq(g.over, 'win'); eq(g.snake.length, COLS * ROWS);
});
t('speed rises with apples but is capped', () => {
  const g = new Game(); g.reset('classic', 1); const t0 = g.tps(); g.apples = 9; ok(g.tps() > t0); g.apples = 9999; eq(g.tps(), MODES.classic.maxTps);
});
t('zen speed is constant', () => { const g = new Game(); g.reset('zen', 1); g.apples = 50; eq(g.tps(), 9); });

// ---------- v1.1: Chaos, Sprint, danger, history ----------
const row = (g, n, y) => { g.snake = []; for (let i = 0; i < n; i++) g.snake.push({ x: 10 - i, y }); g.dir = 'RIGHT'; g.queue = []; };
const clean = (g) => { g.food = { x: 0, y: 0 }; g.bonus = null; g.item = null; g.mouse = null; g.hazards = []; g.rocks = []; };

t('modes list has chaos and sprint', () => { ok(MODE_ORDER.includes('chaos') && MODE_ORDER.includes('sprint')); });
t('slow-mo apple halves the speed and wears off', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 4, 10);
  const t0 = g.tps(); g.item = { x: 11, y: 10, type: 'slow', left: 9000 }; g.step();
  ok(g.eff.slow > 0); eq(g.tps(), Math.round(t0 * 0.5));
  g.eff.slow = 10; g.step(); eq(g.eff.slow, 0); eq(g.tps(), t0);
});
t('ghost apple: you can pass through yourself, then it ends', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g);
  g.snake = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }, { x: 4, y: 4 }];
  g.eff.ghost = GHOST_MS; g.dir = 'UP'; g.queue = ['LEFT']; g.step();
  eq(g.alive, true, 'survived the bite'); eq(g.trims, 0);
  const g2 = new Game(); g2.reset('chaos', 1); clean(g2);
  g2.snake = g.history[0].snake.map((c) => ({ ...c })); g2.dir = 'UP'; g2.queue = ['LEFT']; g2.step();
  eq(g2.over, 'self', 'without the ghost it kills');
});
t('magnet pulls the apple closer', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 4, 10); g.eff.magnet = MAGNET_MS; g.food = { x: 20, y: 10 };
  const d0 = 20 - g.snake[0].x; g.step(); g.step(); const d1 = g.food.x - g.snake[0].x;
  ok(d1 < d0 - 2, 'apple closed in faster than the snake alone: ' + d0 + ' -> ' + d1);
});
t('apples in Chaos shy away when you are close', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 4, 10); g.food = { x: 14, y: 10 }; g.stepCount = 2;
  g.step(); ok(g.food.x > 14 || g.food.y !== 10, 'moved off');
});
t('poison apple: shrinks, costs points, resets combo', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 8, 10); g.score = 100; g.combo = 3; g.comboLeft = 1000;
  g.hazards = [{ x: 11, y: 10, kind: 'poison', left: 9000 }]; g.step();
  eq(g.snake.length, 8 - 3 + 0, 'length'); eq(g.score, 80); eq(g.combo, 0);
});
t('poison never shrinks below 3', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 4, 10); g.hazards = [{ x: 11, y: 10, kind: 'poison', left: 9000 }]; g.step(); eq(g.snake.length, 3);
});
t('trap apple flips controls for a while', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 4, 10); g.hazards = [{ x: 11, y: 10, kind: 'trap', left: 9000 }]; g.step();
  ok(g.eff.rev > 0); g.queueTurn('UP'); eq(g.queue[0], 'DOWN', 'UP became DOWN');
  g.eff.rev = 0; g.queue = []; g.queueTurn('UP'); eq(g.queue[0], 'UP');
});
t('shrink power-up trims 4 and scores', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 9, 10); g.item = { x: 11, y: 10, type: 'shrink', left: 9000 }; g.step();
  eq(g.snake.length, 5); eq(g.score, 20);
});
t('golden mouse: +100 and grows', () => {
  const g = new Game(); g.reset('chaos', 1); clean(g); row(g, 4, 10); g.mouse = { x: 11, y: 10, left: 9000 }; g.step();
  eq(g.score, 100); eq(g.mouse, null); g.step(); eq(g.snake.length, 5);
});
t('power-ups, mouse and hazards appear in Chaos only', () => {
  const c = new Game(); c.reset('chaos', 5); let spawned = false;
  for (let i = 0; i < 30; i++) { const h = c.snake[0]; c.food = { x: (h.x + 1) % COLS, y: h.y }; c.dir = 'RIGHT'; c.queue = []; c.mode = Object.assign({}, c.mode, { wrap: true }); c.step(); if (c.item || c.mouse || c.hazards.length) spawned = true; if (!c.alive) break; }
  ok(spawned, 'something spawned');
  const k = new Game(); k.reset('classic', 5);
  for (let i = 0; i < 12; i++) { const h = k.snake[0]; k.food = { x: h.x + 1, y: h.y }; k.step(); }
  ok(!k.item && !k.mouse && k.hazards.length === 0);
});
t('chaos is repeatable from a seed', () => {
  const run = () => { const g = new Game(); g.reset('chaos', 77); const out = []; for (let i = 0; i < 25 && g.alive; i++) { const h = g.snake[0]; g.food = { x: h.x + 1, y: h.y }; g.step(); out.push(JSON.stringify([g.item, g.mouse, g.hazards, g.rocks])); } return out.join('|'); };
  eq(run(), run());
});
t('sprint: ends with a goal at length 30 and reports the time', () => {
  const g = new Game(); g.reset('sprint', 1); clean(g); row(g, 29, 10); g.food = { x: 11, y: 10 }; g.step();
  eq(g.over, 'goal'); eq(g.snake.length, 30); ok(g.result() > 0 && g.result() === Math.round(g.elapsed));
});
t('sprint speed is fixed', () => { const g = new Game(); g.reset('sprint', 1); g.apples = 40; eq(g.tps(), 14); });
t('danger warning: wall two cells ahead is level 1, next cell level 2', () => {
  const g = new Game(); g.reset('classic', 1); clean(g); row(g, 3, 10); g.snake = [{ x: COLS - 2, y: 10 }, { x: COLS - 3, y: 10 }, { x: COLS - 4, y: 10 }];
  eq(g.danger().level, 1); g.step(); eq(g.danger().level, 2);
});
t('danger warning: rock, own body, and nothing when safe', () => {
  const g = new Game(); g.reset('classic', 1); clean(g); row(g, 3, 10); eq(g.danger(), null);
  g.rocks = [{ x: 12, y: 10 }]; eq(g.danger().level, 1);
  const h = new Game(); h.reset('classic', 1); clean(h);
  h.snake = [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }, { x: 4, y: 4 }];
  h.dir = 'LEFT'; eq(h.danger().level, 2, 'own body next cell');
  h.eff.ghost = 1000; eq(h.danger(), null, 'ghost removes the danger');
});
t('history keeps the last frames and the fatal cell', () => {
  const g = new Game(); g.reset('classic', 1); clean(g);
  for (let i = 0; i < 100 && g.alive; i++) g.step();
  eq(g.over, 'wall'); ok(g.history.length <= HISTORY_FRAMES && g.history.length > 5);
  const last = g.history[g.history.length - 1]; ok(last.fatal && last.fatal.x === COLS, 'fatal cell recorded'); eq(g.fatal.x, COLS);
  g.reset('classic', 2); eq(g.history.length, 1); eq(g.fatal, null);
});
t('time formatting', () => { eq(fmtTimeMs(65320), '1:05.32'); eq(fmtTimeMs(900), '0:00.90'); });

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
