// game.js: class Game, the whole rule set for one board. It never touches the page (no DOM, no sound),
// so it can be tested on its own. It reports what happened through `events`; main.js reads them.
// Everything random comes from the seeded generator, so a seed always replays the same board.
// Needs: constants.js, util.js (mulberry32).
class Game {
  constructor() { this.reset('classic', 1); }

  reset(modeId, seed) {
    this.modeId = modeId;
    this.mode = MODES[modeId];
    this.seed = seed;
    this.rng = mulberry32(seed);
    const sx = Math.floor(COLS / 4), sy = Math.floor(ROWS / 2);
    this.snake = [{ x: sx, y: sy }, { x: sx - 1, y: sy }, { x: sx - 2, y: sy }];
    this.dir = 'RIGHT';
    this.queue = [];            // buffered turns (max 2)
    this.score = 0;
    this.apples = 0;
    this.combo = 0;
    this.comboLeft = 0;
    this.bestCombo = 0;
    this.bonusesEaten = 0;
    this.powersTaken = 0;
    this.miceCaught = 0;
    this.poisoned = 0;
    this.trims = 0;             // Zen: how many times you bit yourself
    this.elapsed = 0;           // milliseconds of play
    this.stepCount = 0;
    this.pendingGrow = 0;
    this.rocks = [];
    this.bonus = null;          // golden star { x, y, left }
    this.item = null;           // Chaos power-up { x, y, type, left }
    this.mouse = null;          // Chaos golden mouse { x, y, left }
    this.hazards = [];          // Chaos poison / trap apples { x, y, kind, left }
    this.eff = { slow: 0, ghost: 0, magnet: 0, rev: 0 };   // milliseconds left of each effect
    this.food = null;
    this.alive = true;
    this.over = '';             // '', 'wall', 'rock', 'self', 'time', 'win', 'goal'
    this.fatal = null;          // the cell you died on (or tried to enter)
    this.history = [];          // recent snapshots, for the "last moments" replay
    this.events = [];
    this.food = this.freeCell(0);
    if (this.mode.rocks) for (let i = 0; i < START_ROCKS; i++) this.addRock();
    this.history.push(this.snap());
  }

  get ghost() { return this.eff.ghost > 0; }

  // ---- speed and time ----
  tps() {
    let t = Math.min(this.mode.maxTps, this.mode.startTps + Math.floor(this.apples / SPEEDUP_EVERY));
    if (this.eff.slow > 0) t = Math.max(4, Math.round(t * 0.5));
    return t;
  }
  stepMs() { return 1000 / this.tps(); }
  timeLeft() { return this.mode.timeLimit ? Math.max(0, this.mode.timeLimit * 1000 - this.elapsed) : null; }
  result() { return this.mode.lbTime ? Math.round(this.elapsed) : this.score; }   // what goes on the leaderboard

  // ---- board helpers ----
  things() { return [this.food, this.bonus, this.item, this.mouse].concat(this.hazards); }

  freeCell(minHeadDist) {
    const taken = new Set();
    const mark = (c) => { if (c) taken.add(c.y * COLS + c.x); };
    this.snake.forEach(mark); this.rocks.forEach(mark); this.things().forEach(mark);
    const head = this.snake[0];
    const free = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (taken.has(y * COLS + x)) continue;
        if (minHeadDist && Math.abs(x - head.x) + Math.abs(y - head.y) < minHeadDist) continue;
        free.push({ x, y });
      }
    }
    return free.length ? free[Math.floor(this.rng() * free.length)] : null;
  }

  isFree(x, y) {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return false;
    const same = (c) => c && c.x === x && c.y === y;
    return !this.snake.some(same) && !this.rocks.some(same) && !this.things().some(same);
  }

  addRock() { const c = this.freeCell(6); if (c) this.rocks.push(c); }
  hasRock(x, y) { return this.rocks.some((r) => r.x === x && r.y === y); }

  // ---- input ----
  queueTurn(d) {
    if (this.eff.rev > 0) d = OPP[d];                     // trap apple: controls are flipped
    const last = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
    if (d === last || d === OPP[last]) return false;
    if (this.queue.length >= 2) return false;
    this.queue.push(d);
    return true;
  }

  drain() { const e = this.events; this.events = []; return e; }

  // ---- one step of the game ----
  step() {
    if (!this.alive) return;
    const ms = this.stepMs();
    if (this.queue.length) { const d = this.queue.shift(); if (d !== OPP[this.dir]) this.dir = d; }

    const v = DIRS[this.dir];
    const head = this.snake[0];
    let nx = head.x + v.x, ny = head.y + v.y;
    if (this.mode.wrap) { nx = (nx + COLS) % COLS; ny = (ny + ROWS) % ROWS; }
    else if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return this.finish('wall', { x: nx, y: ny });

    const at = (o) => !!o && o.x === nx && o.y === ny;
    const eatFood = at(this.food), eatBonus = at(this.bonus), eatItem = at(this.item), eatMouse = at(this.mouse);
    const haz = this.hazards.find(at);
    const growing = eatFood || this.pendingGrow > 0;
    if (this.hasRock(nx, ny)) return this.finish('rock', { x: nx, y: ny });

    // the tail moves out of the way this step unless we are growing
    const body = growing ? this.snake : this.snake.slice(0, -1);
    const hit = body.findIndex((s) => s.x === nx && s.y === ny);
    const ghost = this.eff.ghost > 0;                       // ghost apple: pass through yourself
    if (hit >= 0 && !ghost && !this.mode.zen) return this.finish('self', { x: nx, y: ny });

    this.snake.unshift({ x: nx, y: ny });
    if (hit >= 0 && !ghost) {             // Zen: lose everything from the bite onwards
      const lost = this.snake.length - (hit + 1);
      this.snake.length = hit + 1;
      this.trims++;
      this.events.push({ t: 'trim', x: nx, y: ny, lost });
    } else if (this.pendingGrow > 0 && !eatFood) {
      this.pendingGrow--;
    } else if (!growing) {
      this.snake.pop();
    }

    // clocks
    this.elapsed += ms;
    this.stepCount++;
    if (this.comboLeft > 0) { this.comboLeft -= ms; if (this.comboLeft <= 0) { this.comboLeft = 0; this.combo = 0; } }
    ['slow', 'ghost', 'magnet', 'rev'].forEach((k) => {
      if (this.eff[k] > 0) { this.eff[k] = Math.max(0, this.eff[k] - ms); if (this.eff[k] === 0) this.events.push({ t: 'fxEnd', type: k }); }
    });
    if (this.bonus) { this.bonus.left -= ms; if (this.bonus.left <= 0) { this.events.push({ t: 'bonusGone', x: this.bonus.x, y: this.bonus.y }); this.bonus = null; } }
    if (this.item) { this.item.left -= ms; if (this.item.left <= 0) this.item = null; }
    if (this.mouse) { this.mouse.left -= ms; if (this.mouse.left <= 0) this.mouse = null; }
    this.hazards = this.hazards.filter((h) => h === haz || (h.left -= ms) > 0);

    // eating
    if (haz) this.onHazard(haz);
    if (eatFood) this.onApple(nx, ny);
    if (eatBonus && this.bonus) this.onBonus(nx, ny);
    if (eatItem && this.item) this.onItem(nx, ny);
    if (eatMouse && this.mouse) this.onMouse(nx, ny);

    if (this.alive && this.mode.extras) this.moveThings();
    if (this.alive && this.mode.timeLimit && this.elapsed >= this.mode.timeLimit * 1000) this.finish('time');
    if (this.alive) this.record();
  }

  onApple(x, y) {
    this.apples++;
    this.combo = this.comboLeft > 0 ? Math.min(COMBO_MAX, this.combo + 1) : 1;
    this.comboLeft = COMBO_MS;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const pts = 10 * this.combo;
    this.score += pts;
    this.events.push({ t: 'eat', x, y, pts, combo: this.combo });
    this.food = null;
    if (this.mode.rocks && this.apples % ROCK_EVERY === 0) { this.addRock(); this.events.push({ t: 'rock' }); }
    if (!this.bonus && this.apples % BONUS_EVERY === 0) {
      const c = this.freeCell(0);
      if (c) { this.bonus = { x: c.x, y: c.y, left: BONUS_MS }; this.events.push({ t: 'bonusSpawn' }); }
    }
    this.food = this.freeCell(0);
    if (!this.food) return this.finish('win');
    if (this.mode.goalLen && this.snake.length >= this.mode.goalLen) return this.finish('goal');
    if (this.mode.extras) this.spawnExtras();
  }

  spawnExtras() {
    if (!this.item && this.apples % POWER_EVERY === 0) {
      const c = this.freeCell(0);
      if (c) this.item = { x: c.x, y: c.y, type: POWERS[Math.floor(this.rng() * POWERS.length)], left: POWER_MS };
    }
    if (!this.mouse && this.apples % MOUSE_EVERY === 0) {
      const c = this.freeCell(3);
      if (c) { this.mouse = { x: c.x, y: c.y, left: MOUSE_MS }; this.events.push({ t: 'mouseSpawn' }); }
    }
    if (this.hazards.length < HAZARD_MAX && this.rng() < HAZARD_CHANCE) {
      const c = this.freeCell(3);
      if (c) this.hazards.push({ x: c.x, y: c.y, kind: this.rng() < 0.5 ? 'poison' : 'trap', left: HAZARD_MS });
    }
  }

  shrink(n) {     // lose up to n tail segments, never going under 3
    const target = Math.max(3, this.snake.length - n);
    const lost = this.snake.length - target;
    this.snake.length = target;
    this.pendingGrow = 0;
    return lost;
  }

  onBonus(x, y) {
    this.score += BONUS_POINTS;
    this.pendingGrow += 2;
    this.bonusesEaten++;
    this.bonus = null;
    this.events.push({ t: 'bonus', x, y, pts: BONUS_POINTS });
  }

  onItem(x, y) {
    const type = this.item.type;
    this.item = null;
    this.powersTaken++;
    if (type === 'slow') this.eff.slow = SLOW_MS;
    else if (type === 'ghost') this.eff.ghost = GHOST_MS;
    else if (type === 'magnet') this.eff.magnet = MAGNET_MS;
    else if (type === 'shrink') { this.shrink(SHRINK_BY); this.score += 20; }
    this.events.push({ t: 'power', type, x, y });
  }

  onMouse(x, y) {
    this.mouse = null;
    this.miceCaught++;
    this.score += MOUSE_POINTS;
    this.pendingGrow += 1;
    this.events.push({ t: 'mouse', x, y, pts: MOUSE_POINTS });
  }

  onHazard(h) {
    this.hazards = this.hazards.filter((o) => o !== h);
    this.poisoned++;
    this.combo = 0; this.comboLeft = 0;
    if (h.kind === 'poison') {
      this.shrink(POISON_SHRINK);
      this.score = Math.max(0, this.score - POISON_PENALTY);
      this.events.push({ t: 'poison', x: h.x, y: h.y });
    } else {
      this.eff.rev = TRAP_MS;
      this.events.push({ t: 'trap', x: h.x, y: h.y });
    }
  }

  // ---- Chaos: food that runs, a mouse that wanders ----
  neighbours(c) {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy })).filter((n) => this.isFree(n.x, n.y));
  }
  moveThings() {
    const head = this.snake[0];
    const dist = (c) => Math.abs(c.x - head.x) + Math.abs(c.y - head.y);
    const f = this.food;
    if (f) {
      let want = 0;
      if (this.eff.magnet > 0) { if (this.stepCount % 2 === 0) want = 1; }                       // magnet: pulled towards you
      else if (this.stepCount % 3 === 0 && dist(f) <= 4) want = -1;                              // otherwise: shies away
      if (want) {
        const better = this.neighbours(f).filter((n) => (want > 0 ? dist(n) < dist(f) : dist(n) > dist(f)));
        if (better.length) { const n = better[Math.floor(this.rng() * better.length)]; f.x = n.x; f.y = n.y; }
      }
    }
    const m = this.mouse;
    if (m && this.stepCount % 2 === 0) {
      const opts = this.neighbours(m);
      if (opts.length) {
        const far = opts.filter((n) => dist(n) >= dist(m));
        const pool = far.length && this.rng() < 0.6 ? far : opts;
        const n = pool[Math.floor(this.rng() * pool.length)]; m.x = n.x; m.y = n.y;
      }
    }
  }

  // ---- danger warning: what is lethal in the next two cells? ----
  danger() {
    if (!this.alive) return null;
    const d = this.queue.length ? this.queue[0] : this.dir;
    const v = DIRS[d], head = this.snake[0], n = this.snake.length;
    for (let k = 1; k <= 2; k++) {
      let x = head.x + v.x * k, y = head.y + v.y * k;
      const level = k === 1 ? 2 : 1;
      if (this.mode.wrap) { x = (x + COLS) % COLS; y = (y + ROWS) % ROWS; }
      else if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return { level, x, y, out: true };   // the wall itself
      if (this.hasRock(x, y)) return { level, x, y };
      if (!this.ghost && !this.mode.zen) {
        // by the time we get k cells ahead, the last k segments have moved on
        if (this.snake.slice(0, Math.max(0, n - k)).some((s, i) => i > 0 && s.x === x && s.y === y)) return { level, x, y };
      }
    }
    return null;
  }

  // ---- history for the "last moments" replay ----
  snap() {
    const cp = (c) => (c ? Object.assign({}, c) : null);
    return {
      snake: this.snake.map(cp), dir: this.dir, food: cp(this.food), rocks: this.rocks.map(cp), bonus: cp(this.bonus),
      item: cp(this.item), mouse: cp(this.mouse), hazards: this.hazards.map(cp), ghost: this.eff.ghost > 0, fatal: null,
    };
  }
  record() {
    this.history.push(this.snap());
    if (this.history.length > HISTORY_FRAMES) this.history.shift();
  }

  finish(reason, cell) {
    if (cell) { this.fatal = cell; const f = this.snap(); f.fatal = cell; this.history.push(f); if (this.history.length > HISTORY_FRAMES) this.history.shift(); }
    this.alive = false;
    this.over = reason;
    this.events.push({ t: 'end', reason });
  }

  applesPerMin() { return this.elapsed > 0 ? this.apples / (this.elapsed / 60000) : 0; }
}
