// render.js: draws the board on the canvas. Reads colours from the current theme (css/themes.css).
// It draws `view`: normally the live game `g`, or a saved frame while the "last moments" replay runs.
// Needs: constants.js, util.js, effects.js, state.js (g, shattered). Called every frame by main.js.
const canvas = $('board');
const ctx = canvas.getContext('2d');
const BW = COLS * CELL, BH = ROWS * CELL;
const gridLayer = document.createElement('canvas');   // the grid is drawn once per theme, not every frame
let pal = null;
let view = g;
let dangerNow = null;                                 // set by main.js each frame
const setView = (v) => { view = v; };
const uiFont = () => (pal && pal.font) || 'Consolas, monospace';   // the theme's font, for text drawn on the board

const POWER_STYLE = {
  slow: { colour: '#4da3ff', letter: 'S' },
  ghost: { colour: '#b8b0f5', letter: 'G' },
  magnet: { colour: '#ff5a5a', letter: 'M' },
  shrink: { colour: '#b46bff', letter: '-' },
};

function fitCanvas() {
  const dpr = Math.min(3, (window.devicePixelRatio || 1) * (window.pageScale || 1));   // sharp even when the page is scaled up
  canvas.width = BW * dpr; canvas.height = BH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  gridLayer.width = BW * dpr; gridLayer.height = BH * dpr;
  buildGrid(dpr);
}

function readPalette() {
  const cs = getComputedStyle(document.body);
  const v = (n) => cs.getPropertyValue(n).trim();
  pal = { board: v('--board'), grid: v('--grid'), a: v('--snake-a'), b: v('--snake-b'), food: v('--food'), bonus: v('--bonus'), rock: v('--rock'), eye: v('--eye'), accent: v('--accent'), ink: v('--ink'), skin: v('--skin'), font: v('--font'), fontDisplay: v('--font-display') };
  fitCanvas();
}

function buildGrid(dpr) {
  const c = gridLayer.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sk = skin();
  if (sk && sk.grid) { sk.grid(c); return; }
  c.fillStyle = pal.board; c.fillRect(0, 0, BW, BH);
  c.strokeStyle = pal.grid; c.lineWidth = 1;
  c.beginPath();
  for (let x = 0; x <= COLS; x++) { c.moveTo(x * CELL + 0.5, 0); c.lineTo(x * CELL + 0.5, BH); }
  for (let y = 0; y <= ROWS; y++) { c.moveTo(0, y * CELL + 0.5); c.lineTo(BW, y * CELL + 0.5); }
  c.stroke();
}

const skin = () => (pal && pal.skin && !pal.ink ? SKINS[pal.skin] : null);   // the current theme's skin (js/skins.js), if it has one
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}
function inkPen() { ctx.strokeStyle = pal.ink; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }

// ---- things on the board ----
function appleShape(c, colour, t, kind) {
  const p = cellCentre(c), pulse = 1 + 0.12 * Math.sin(t / 160);
  if (pal.ink) {                      // Notebook: a circle drawn in pen
    inkPen(); ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (kind === 'poison') { ctx.fillStyle = pal.ink; [-2.4, 2.4].forEach((dx) => { ctx.beginPath(); ctx.arc(p.x + dx, p.y - 1, 1.3, 0, Math.PI * 2); ctx.fill(); }); }
    if (kind === 'trap') { ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(p.x, p.y, 10.5, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    return;
  }
  const sk = skin();
  if (sk && sk.food) {                // themed food, then the same tells as everywhere else
    sk.food(p, colour, t, kind);
    const sq = pal.skin === 'pixel';
    if (kind === 'poison') { ctx.fillStyle = 'rgba(10,0,20,0.75)'; [-2.6, 2.6].forEach((dx) => { if (sq) ctx.fillRect(Math.round(p.x + dx) - 1, Math.round(p.y) - 2, 2, 2); else { ctx.beginPath(); ctx.arc(p.x + dx, p.y - 1, 1.5, 0, Math.PI * 2); ctx.fill(); } }); }
    if (kind === 'trap') {
      ctx.save(); ctx.strokeStyle = colour; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]); ctx.lineDashOffset = -t / 80;
      if (sq) ctx.strokeRect(p.x - 11, p.y - 11, 22, 22); else { ctx.beginPath(); ctx.arc(p.x, p.y, 11.5, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    return;
  }
  ctx.save();
  ctx.shadowColor = colour; ctx.shadowBlur = 16;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(p.x, p.y, 7.5 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (kind === 'poison') {            // the tell: two dark dots instead of a shine
    ctx.fillStyle = 'rgba(10,0,20,0.75)';
    [-2.6, 2.6].forEach((dx) => { ctx.beginPath(); ctx.arc(p.x + dx, p.y - 1, 1.5, 0, Math.PI * 2); ctx.fill(); });
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(p.x - 2.5, p.y - 2.5, 2, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'trap') {              // the tell: a thin turning dashed ring
    ctx.save(); ctx.strokeStyle = colour; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.3; ctx.setLineDash([2, 3]); ctx.lineDashOffset = -t / 80;
    ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

function drawFood(t) {
  if (view.food) appleShape(view.food, pal.food, t, 'food');
  (view.hazards || []).forEach((h) => {
    if (h.left < 2500 && Math.floor(h.left / 160) % 2) return;
    appleShape(h, h.kind === 'poison' ? mix(pal.food, '#60c060', 0.3) : pal.food, t, h.kind);
  });
}

function drawStar(c, colour, t, size) {
  const p = cellCentre(c);
  ctx.save();
  if (pal.ink) inkPen(); else { ctx.shadowColor = colour; ctx.shadowBlur = 18; }
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? size * 0.45 : size, a = t / 400 + (i * Math.PI) / 5;
    ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  if (pal.ink) ctx.stroke();
  ctx.restore();
}

function drawBonus(t) {
  const b = view.bonus; if (!b) return;
  if (b.left < 2000 && Math.floor(b.left / 150) % 2) return;   // blink when about to vanish
  drawStar(b, pal.bonus, t, 10);
}

function drawPower(t) {
  const it = view.item; if (!it) return;
  if (it.left < 2500 && Math.floor(it.left / 160) % 2) return;
  const st = POWER_STYLE[it.type], p = cellCentre(it), r = 9 + Math.sin(t / 220) * 0.8;
  ctx.save();
  if (pal.ink) inkPen(); else { ctx.shadowColor = st.colour; ctx.shadowBlur = 16; }
  ctx.fillStyle = st.colour;
  const sk = skin(); roundRect(p.x - r, p.y - r, r * 2, r * 2, sk && sk.tile !== undefined ? sk.tile : 5); ctx.fill();
  if (pal.ink) ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#10142a'; ctx.font = '16px ' + uiFont(true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(st.letter, p.x, p.y + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawMouse(t) {
  const m = view.mouse; if (!m) return;
  if (m.left < 2500 && Math.floor(m.left / 160) % 2) return;
  const p = cellCentre(m), gold = pal.ink ? pal.bonus : '#ffcf3a';
  ctx.save();
  if (pal.ink) inkPen(); else { ctx.shadowColor = gold; ctx.shadowBlur = 14; }
  ctx.fillStyle = gold;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill(); if (pal.ink) ctx.stroke();
  ctx.beginPath(); ctx.arc(p.x + 5, p.y - 3.5, 2.8, 0, Math.PI * 2); ctx.fill(); if (pal.ink) ctx.stroke();    // ear
  ctx.beginPath(); ctx.arc(p.x - 1, p.y - 4.5, 2.8, 0, Math.PI * 2); ctx.fill(); if (pal.ink) ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = pal.ink || gold; ctx.lineWidth = 1.6; ctx.lineCap = 'round';                        // tail
  ctx.beginPath(); ctx.moveTo(p.x - 8, p.y + 1); ctx.quadraticCurveTo(p.x - 12, p.y - 3 + Math.sin(t / 90) * 2, p.x - 11, p.y + 4); ctx.stroke();
  ctx.fillStyle = pal.ink || '#20140a'; ctx.beginPath(); ctx.arc(p.x + 6, p.y, 1.2, 0, Math.PI * 2); ctx.fill();
}

function drawRocks() {
  view.rocks.forEach((r) => {
    const x = r.x * CELL, y = r.y * CELL;
    if (pal.ink) {                    // Notebook: a scribbled-out square
      inkPen(); ctx.fillStyle = pal.rock;
      roundRect(x + 3, y + 3, CELL - 6, CELL - 6, 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + CELL - 6, y + CELL - 6); ctx.moveTo(x + CELL - 6, y + 6); ctx.lineTo(x + 6, y + CELL - 6); ctx.stroke();
      return;
    }
    const sk = skin();
    if (sk && sk.rock) { sk.rock(x, y); return; }
    ctx.fillStyle = pal.rock; roundRect(x + 2, y + 2, CELL - 4, CELL - 4, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(x + 4, y + 4, CELL - 12, 5, 2); ctx.fill();
  });
}

// The snake moves one whole cell per step (no sliding), like the classic game: chunky blocks with a small gap.
function drawSnake(t) {
  const snake = view.snake, n = snake.length, glowOn = n < 160 && !pal.ink, sk = skin();
  if (sk && sk.snake) {                                 // themed snake: the skin draws the body
    ctx.save();
    if (view.ghost) ctx.globalAlpha = 0.5;
    sk.snake(snake, (i) => mix(pal.a, pal.b, n > 1 ? i / (n - 1) : 0), t);
    ctx.restore();
    if (sk.head) sk.head(snake[0], view.dir, t);
    if (sk.eyes === 'round') roundEyes(); else drawSquareEyes();
    return;
  }
  ctx.save();
  if (view.ghost) ctx.globalAlpha = 0.5;               // ghost apple: see-through
  for (let i = n - 1; i >= 0; i--) {
    const p = snake[i], col = mix(pal.a, pal.b, n > 1 ? i / (n - 1) : 0);
    const size = i === 0 ? CELL - 2 : CELL - 4;
    const x = p.x * CELL + (CELL - size) / 2, y = p.y * CELL + (CELL - size) / 2;
    ctx.save();
    if (glowOn) { ctx.shadowColor = col; ctx.shadowBlur = i === 0 ? 10 : 5; }
    ctx.fillStyle = col;
    roundRect(x, y, size, size, pal.ink ? 3 : i === 0 ? 4 : 2);
    ctx.fill();
    ctx.restore();
    if (pal.ink) { inkPen(); roundRect(x, y, size, size, 3); ctx.stroke(); }
    else if (i > 0) {   // a lighter top edge gives each block a little depth
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + 2, y + 2, size - 4, 3);
    }
  }
  ctx.restore();
  drawSquareEyes();
}

function drawSquareEyes() {
  const snake = view.snake, h = snake[0], v = DIRS[view.dir], cx = h.x * CELL + CELL / 2, cy = h.y * CELL + CELL / 2;
  [-1, 1].forEach((s) => {
    const ex = cx + v.x * 4 - v.y * 4.5 * s, ey = cy + v.y * 4 + v.x * 4.5 * s;
    if (pal.ink) { ctx.fillStyle = pal.ink; ctx.beginPath(); ctx.arc(ex, ey, 2, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.fillStyle = '#fff'; ctx.fillRect(ex - 2.5, ey - 2.5, 5, 5);
    ctx.fillStyle = pal.eye; ctx.fillRect(ex - 1 + v.x * 1.2, ey - 1 + v.y * 1.2, 2.5, 2.5);
  });
}

// ---- warnings ----
// a red bar on the wall, three cells long, centred on where you would hit it
function edgeStrip(c, alpha) {
  const len = CELL * 3, th = 7;
  ctx.save(); ctx.fillStyle = '#ff2a3d'; ctx.globalAlpha = alpha;
  if (c.x < 0) ctx.fillRect(0, (c.y - 1) * CELL, th, len);
  else if (c.x >= COLS) ctx.fillRect(BW - th, (c.y - 1) * CELL, th, len);
  else if (c.y < 0) ctx.fillRect((c.x - 1) * CELL, 0, len, th);
  else ctx.fillRect((c.x - 1) * CELL, BH - th, len, th);
  ctx.restore();
}
const outside = (c) => c.x < 0 || c.x >= COLS || c.y < 0 || c.y >= ROWS;

function drawDanger(t) {
  if (!dangerNow || view !== g) return;
  const d = dangerNow, pulse = 0.5 + 0.5 * Math.sin(t / (d.level === 2 ? 70 : 130));
  const alpha = (d.level === 2 ? 0.55 : 0.3) + pulse * 0.4;
  if (d.out) { edgeStrip(d, alpha); return; }
  ctx.save();
  ctx.strokeStyle = '#ff2a3d'; ctx.lineWidth = 2; ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(255,42,61,0.22)';
  ctx.fillRect(d.x * CELL, d.y * CELL, CELL, CELL);
  ctx.strokeRect(d.x * CELL + 1, d.y * CELL + 1, CELL - 2, CELL - 2);
  ctx.restore();
}

function drawFatal(t) {
  const f = view.fatal; if (!f) return;
  const pulse = 0.6 + 0.4 * Math.sin(t / 110);
  if (outside(f)) { edgeStrip(f, 0.55 + pulse * 0.45); return; }
  const x = f.x * CELL, y = f.y * CELL;
  ctx.save();
  ctx.globalAlpha = pulse; ctx.fillStyle = 'rgba(255,42,61,0.35)'; ctx.fillRect(x, y, CELL, CELL);
  ctx.globalAlpha = 1; ctx.strokeStyle = '#ff2a3d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 5, y + 5); ctx.lineTo(x + CELL - 5, y + CELL - 5); ctx.moveTo(x + CELL - 5, y + 5); ctx.lineTo(x + 5, y + CELL - 5); ctx.stroke();
  ctx.restore();
}

// a small credit in the corner, so a screenshot carries it
function drawWatermark() {
  ctx.save();
  ctx.font = '12px ' + uiFont(); ctx.textAlign = 'right';
  ctx.globalAlpha = 0.42; ctx.fillStyle = pal.ink || pal.accent;
  ctx.fillText('github.com/' + AUTHOR, BW - 8, BH - 7);
  ctx.restore();
}

function render(t) {
  ctx.drawImage(gridLayer, 0, 0, BW, BH);
  const sk = skin();
  if (sk && sk.backdrop) sk.backdrop(t);
  drawRocks();
  drawFood(t);
  drawBonus(t);
  drawPower(t);
  drawMouse(t);
  if (view === g && shattered) fxDrawDebris(ctx); else drawSnake(t);
  drawDanger(t);
  drawFatal(t);
  fxDraw(ctx);
  drawWatermark();
  // shake: nudge the whole board element with CSS (cheap, and respects Reduce motion)
  const s = fx.shake;
  canvas.style.transform = s > 0.2 ? 'translate(' + ((Math.random() - 0.5) * s).toFixed(1) + 'px,' + ((Math.random() - 0.5) * s).toFixed(1) + 'px)' : '';
}
