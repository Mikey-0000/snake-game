// skins.js: the look of each theme on the canvas. A skin is more than colours: it changes the board pattern, the snake's shape,
// the food, the rocks and the little animations behind the board (twinkling stars, bubbles, drifting clouds).
// A theme picks its skin with `--skin: name;` in css/themes.css. A theme with no skin uses the plain neon-block drawing in render.js.
// Skin hooks (all optional):  grid(c)  backdrop(t)  food(p, colour, t, kind)  rock(x, y)  snake(snake, colourAt, t)  head(headCell, dir, t)
//                             tile (corner radius of power-up tiles)  eyes ('round' or square)
// Needs: render.js (ctx, pal, BW, BH, roundRect), effects.js (cellCentre, reduceMotion), util.js (mulberry32).
const SKINS = {};
const TAU = Math.PI * 2;

// ---- small helpers (accept '#rrggbb' or 'rgb(r,g,b)') ----
function rgbOf(c) {
  if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  return c.match(/[\d.]+/g).slice(0, 3).map(Number);
}
const toward = (c, target, amt) => { const A = rgbOf(c), B = rgbOf(target); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * amt)).join(',') + ')'; };
const lighter = (c, amt) => toward(c, '#ffffff', amt);
const darker = (c, amt) => toward(c, '#2a1f3a', amt);
const withAlpha = (c, a) => { const r = rgbOf(c); return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + a + ')'; };
const dot = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };
const motionTime = (t) => (reduceMotion ? 0 : t);
const fillBoard = (c) => { c.fillStyle = pal.board; c.fillRect(0, 0, BW, BH); };
function vGradient(c, top, bottom) { const gr = c.createLinearGradient(0, 0, 0, BH); gr.addColorStop(0, top); gr.addColorStop(1, bottom); c.fillStyle = gr; c.fillRect(0, 0, BW, BH); }
function cellGridLines(c, colour, alpha) {
  c.save(); c.strokeStyle = colour; c.globalAlpha = alpha; c.lineWidth = 1; c.beginPath();
  for (let x = 0; x <= COLS; x++) { c.moveTo(x * CELL + 0.5, 0); c.lineTo(x * CELL + 0.5, BH); }
  for (let y = 0; y <= ROWS; y++) { c.moveTo(0, y * CELL + 0.5); c.lineTo(BW, y * CELL + 0.5); }
  c.stroke(); c.restore();
}
function sparkle(x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, a = rot + (i * Math.PI) / 4; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}
function roundEyes() {
  const h = view.snake[0], v = DIRS[view.dir], cx = h.x * CELL + CELL / 2, cy = h.y * CELL + CELL / 2;
  [-1, 1].forEach((s) => {
    const ex = cx + v.x * 4 - v.y * 4.8 * s, ey = cy + v.y * 4 + v.x * 4.8 * s;
    ctx.fillStyle = '#fff'; dot(ex, ey, 3); ctx.fill();
    ctx.fillStyle = pal.eye; dot(ex + v.x * 1.1, ey + v.y * 1.1, 1.6); ctx.fill();
  });
}
// two feelers on the head, pointing the way the snake is going
function feelers(h, dir, colour, t, knob) {
  const v = DIRS[dir], cx = h.x * CELL + CELL / 2, cy = h.y * CELL + CELL / 2, sway = Math.sin(motionTime(t) / 260) * 1.2;
  ctx.save(); ctx.strokeStyle = colour; ctx.fillStyle = colour; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  [-1, 1].forEach((s) => {
    const bx = cx + v.x * 8 - v.y * 4 * s, by = cy + v.y * 8 + v.x * 4 * s;
    const tx = cx + v.x * 15 - v.y * 8 * s + sway, ty = cy + v.y * 15 + v.x * 8 * s + sway;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    if (knob) { dot(tx, ty, 2); ctx.fill(); }
  });
  ctx.restore();
}

// ============ CANDY: gumdrop snake, cherries, wrapped sweets, polka dots ============
SKINS.candy = {
  eyes: 'round', tile: 10,
  grid(c) {
    fillBoard(c);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if ((x + y) % 2 === 0) { c.globalAlpha = 0.5; c.fillStyle = pal.grid; c.fillRect(x * CELL, y * CELL, CELL, CELL); c.globalAlpha = 1; }
      else { c.fillStyle = pal.grid; c.beginPath(); c.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, 2.3, 0, TAU); c.fill(); }
    }
    const r = mulberry32(11), cols = [pal.a, pal.b, pal.bonus, pal.food];
    c.lineCap = 'round'; c.lineWidth = 3;
    for (let i = 0; i < 30; i++) {            // sprinkles
      const x = r() * BW, y = r() * BH, a = r() * Math.PI;
      c.strokeStyle = withAlpha(cols[i % 4], 0.4);
      c.beginPath(); c.moveTo(x - Math.cos(a) * 4, y - Math.sin(a) * 4); c.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); c.stroke();
    }
  },
  food(p, col, t, kind) {
    const k = 1 + 0.07 * Math.sin(t / 160);
    ctx.save(); ctx.translate(p.x, p.y + 1); ctx.scale(k, k);
    ctx.strokeStyle = '#6fa35f'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.quadraticCurveTo(2, -11, 7, -12); ctx.stroke();
    ctx.fillStyle = '#9ad884'; ctx.beginPath(); ctx.ellipse(8, -11, 4.2, 2.3, -0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = col; dot(0, 0, 7.5); ctx.fill();
    ctx.strokeStyle = darker(col, 0.28); ctx.lineWidth = 1.2; ctx.stroke();
    if (kind !== 'poison') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; dot(-2.6, -2.6, 2); ctx.fill(); }
    ctx.restore();
  },
  rock(x, y) {                                // a wrapped sweet
    const cx = x + CELL / 2, cy = y + CELL / 2;
    ctx.fillStyle = pal.rock;
    [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(cx + s * 6, cy); ctx.lineTo(cx + s * 11.5, cy - 5.5); ctx.lineTo(cx + s * 11.5, cy + 5.5); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = darker(pal.rock, 0.16); ctx.beginPath(); ctx.ellipse(cx, cy, 7.5, 6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 3, cy - 3.5); ctx.lineTo(cx + 1, cy + 3.5); ctx.moveTo(cx + 1, cy - 4); ctx.lineTo(cx + 4.5, cy + 2); ctx.stroke();
  },
  snake(snake, colAt) {
    for (let i = snake.length - 1; i >= 0; i--) {
      const p = cellCentre(snake[i]), col = colAt(i), r = i === 0 ? 11 : 9.6;
      ctx.fillStyle = col; dot(p.x, p.y, r); ctx.fill();
      ctx.strokeStyle = darker(col, 0.24); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(p.x - 3.2, p.y - 4.2, 3.6, 2.1, -0.5, 0, TAU); ctx.fill();
    }
  },
};

// ============ MEADOW: picnic-blanket grass, caterpillar, strawberries, pebbles ============
SKINS.meadow = {
  eyes: 'round', tile: 7,
  grid(c) {
    fillBoard(c);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2 === 0) { c.fillStyle = pal.grid; c.fillRect(x * CELL, y * CELL, CELL, CELL); }
    const r = mulberry32(23);
    c.strokeStyle = withAlpha(darker(pal.grid, 0.3), 0.55); c.lineWidth = 1.5; c.lineCap = 'round';
    for (let i = 0; i < 46; i++) {            // little tufts of grass
      const x = r() * BW, y = 6 + r() * (BH - 6);
      c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 4, y - 5); c.moveTo(x, y); c.lineTo(x, y - 7); c.moveTo(x + 3, y); c.lineTo(x + 4, y - 5); c.stroke();
    }
  },
  food(p, col, t, kind) {                     // strawberry
    const k = 1 + 0.07 * Math.sin(t / 160);
    ctx.save(); ctx.translate(p.x, p.y + 1); ctx.scale(k, k);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-7.5, -3); ctx.quadraticCurveTo(-7.5, 8, 0, 9); ctx.quadraticCurveTo(7.5, 8, 7.5, -3); ctx.quadraticCurveTo(0, -8, -7.5, -3); ctx.fill();
    ctx.strokeStyle = darker(col, 0.25); ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#7fc27a';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * 2.8, -6.5 + Math.abs(i) * 0.8, 2.2, 1.4, i * 0.5, 0, TAU); ctx.fill(); }
    if (kind !== 'poison') { ctx.fillStyle = 'rgba(255,255,255,0.7)'; [[-3, 1], [2, 0], [0, 4], [-1, 6.5]].forEach(([sx, sy]) => { dot(sx + 1, sy, 0.9); ctx.fill(); }); }
    ctx.restore();
  },
  rock(x, y) {                                // a pebble
    const cx = x + CELL / 2, cy = y + CELL / 2 + 1;
    ctx.fillStyle = darker(pal.rock, 0.22); ctx.beginPath(); ctx.ellipse(cx, cy + 1.5, 9.5, 7.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.rock; ctx.beginPath(); ctx.ellipse(cx, cy, 9.5, 7.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(cx - 3, cy - 3, 3.5, 2, -0.5, 0, TAU); ctx.fill();
  },
  snake(snake, colAt) {                       // caterpillar
    for (let i = snake.length - 1; i >= 0; i--) {
      const p = cellCentre(snake[i]), col = colAt(i), r = i === 0 ? 11 : 9.4;
      ctx.fillStyle = col; dot(p.x, p.y, r); ctx.fill();
      ctx.strokeStyle = darker(col, 0.25); ctx.lineWidth = 1.4; ctx.stroke();
      if (i > 0) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(p.x - 2, p.y - 3.5, 4.2, 2, -0.3, 0, TAU); ctx.fill(); }
    }
  },
  head(h, dir, t) { feelers(h, dir, '#5a7a52', t, true); },
};

// ============ STARLIGHT: dusk sky, twinkling stars, comet snake, moons ============
const STARS = (() => { const r = mulberry32(5), a = []; for (let i = 0; i < 40; i++) a.push({ x: r() * BW, y: r() * BH, r: 0.8 + r() * 1.6, ph: r() * 6.28, big: i % 6 === 0 }); return a; })();
SKINS.starlight = {
  eyes: 'round', tile: 8,
  grid(c) {
    vGradient(c, '#7d72cf', '#b98ad8');
    cellGridLines(c, '#ffffff', 0.09);
    const m = document.createElement('canvas'); m.width = m.height = 64;      // a crescent moon in the corner
    const mc = m.getContext('2d');
    mc.fillStyle = 'rgba(255,244,190,0.6)'; mc.beginPath(); mc.arc(32, 32, 22, 0, TAU); mc.fill();
    mc.globalCompositeOperation = 'destination-out'; mc.beginPath(); mc.arc(41, 25, 19, 0, TAU); mc.fill();
    c.drawImage(m, BW - 76, 12, 64, 64);
  },
  backdrop(t) {
    const tt = motionTime(t);
    STARS.forEach((s) => {
      const a = 0.3 + 0.5 * Math.max(0, Math.sin(tt / 620 + s.ph));
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
      if (s.big) { sparkle(s.x, s.y, 3.6, 0); ctx.fill(); } else { dot(s.x, s.y, s.r); ctx.fill(); }
    });
    if (!reduceMotion) {                      // a shooting star now and then
      const k = Math.floor(tt / 8000), u = (tt % 8000) / 8000;
      if (u < 0.08) {
        const p = u / 0.08, sx = BW * 0.1 + ((k * 197) % (BW * 0.6)), x = sx + p * 170, y = 10 + p * 90;
        const gr = ctx.createLinearGradient(x - 60, y - 33, x, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,' + (1 - p).toFixed(2) + ')');
        ctx.strokeStyle = gr; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 60, y - 33); ctx.lineTo(x, y); ctx.stroke();
      }
    }
  },
  food(p, col, t, kind) {                     // a glowing star-orb
    const k = 1 + 0.08 * Math.sin(t / 160), gr = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 12 * k);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, col); gr.addColorStop(1, withAlpha(col, 0));
    ctx.fillStyle = gr; dot(p.x, p.y, 12 * k); ctx.fill();
    ctx.fillStyle = kind === 'poison' ? darker(col, 0.15) : '#ffffff'; sparkle(p.x, p.y, 8 * k, motionTime(t) / 700); ctx.fill();
  },
  rock(x, y) {                                // a small moon
    const cx = x + CELL / 2, cy = y + CELL / 2;
    ctx.fillStyle = pal.rock; dot(cx, cy, 9.5); ctx.fill();
    ctx.fillStyle = 'rgba(90,70,150,0.22)'; [[-3, -3, 2.6], [3.5, 1.5, 2], [-2, 4, 1.6]].forEach(([dx, dy, r]) => { dot(cx + dx, cy + dy, r); ctx.fill(); });
  },
  snake(snake, colAt) {                       // a comet: bright head, tail that thins and fades
    const n = snake.length;
    for (let i = n - 1; i >= 0; i--) {
      const p = cellCentre(snake[i]), f = n > 1 ? i / (n - 1) : 0, col = colAt(i), r = i === 0 ? 11.5 : 10 - 3.4 * f;
      ctx.save(); ctx.globalAlpha *= 1 - 0.3 * f;
      if (n < 120) { ctx.shadowColor = col; ctx.shadowBlur = i === 0 ? 14 : 8; }
      ctx.fillStyle = col; dot(p.x, p.y, r); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    }
  },
};

// ============ PIXEL PEACH: 8-bit blocks with dark outlines and hard shadows ============
const APPLE_BITS = ['...ss...', '..sggg..', '.rrrrrr.', 'rrlrrrrr', 'rrlrrrrr', 'rrrrrrdr', '.rrrrdd.', '..rrdd..'];
SKINS.pixel = {
  tile: 0,
  grid(c) {
    fillBoard(c);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) % 2 === 0) { c.fillStyle = pal.grid; c.fillRect(x * CELL, y * CELL, CELL, CELL); }
  },
  food(p, col, t, kind) {
    const px = 2, hop = Math.floor(t / 300) % 2 ? -2 : 0, ox = Math.round(p.x - 8), oy = Math.round(p.y - 8 + hop);
    const map = { r: col, d: darker(col, 0.3), l: kind === 'poison' ? col : '#ffffff', g: '#7fc97f', s: '#7a5a3a' };
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(ox + 2, oy + 17 - hop, 12, 2);
    APPLE_BITS.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { ctx.fillStyle = map[ch]; ctx.fillRect(ox + x * px, oy + y * px, px, px); } }));
  },
  rock(x, y) {
    const s = CELL - 4, X = x + 2, Y = y + 2;
    ctx.fillStyle = pal.rock; ctx.fillRect(X, Y, s, s);
    ctx.fillStyle = lighter(pal.rock, 0.5); ctx.fillRect(X, Y, s, 3); ctx.fillRect(X, Y, 3, s);
    ctx.fillStyle = darker(pal.rock, 0.3); ctx.fillRect(X, Y + s - 3, s, 3); ctx.fillRect(X + s - 3, Y, 3, s);
    ctx.strokeStyle = pal.eye; ctx.lineWidth = 2; ctx.strokeRect(X + 1, Y + 1, s - 2, s - 2);
  },
  snake(snake, colAt) {
    for (let i = snake.length - 1; i >= 0; i--) {
      const p = snake[i], col = colAt(i), size = i === 0 ? CELL - 2 : CELL - 4;
      const x = p.x * CELL + (CELL - size) / 2, y = p.y * CELL + (CELL - size) / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + 2, y + 2, size, size);
      ctx.fillStyle = col; ctx.fillRect(x, y, size, size);
      ctx.fillStyle = lighter(col, 0.55); ctx.fillRect(x + 2, y + 2, size - 6, 3); ctx.fillRect(x + 2, y + 2, 3, size - 6);
      ctx.strokeStyle = pal.eye; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
    }
  },
};

// ============ LAGOON: shallow water, rising bubbles, bubble snake, little fish, shells ============
const BUBBLES = (() => { const r = mulberry32(9), a = []; for (let i = 0; i < 16; i++) a.push({ x: r() * BW, y: r() * BH, r: 2 + r() * 5, sp: 14 + r() * 22, ph: r() * 6.28 }); return a; })();
SKINS.lagoon = {
  eyes: 'round', tile: 9,
  grid(c) {
    vGradient(c, pal.board, pal.grid);
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1.6;
    for (let k = 0; k < 7; k++) {             // lazy waves
      const y0 = 30 + k * 62; c.beginPath();
      for (let x = 0; x <= BW; x += 6) { const y = y0 + Math.sin(x / 38 + k) * 5; if (x === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
    }
    cellGridLines(c, '#ffffff', 0.12);
  },
  backdrop(t) {
    const tt = motionTime(t) / 1000;
    BUBBLES.forEach((b) => {
      const y = ((b.y - tt * b.sp) % BH + BH) % BH, x = b.x + Math.sin(tt * 0.9 + b.ph) * 6;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; dot(x, y, b.r); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; dot(x - b.r * 0.35, y - b.r * 0.35, Math.max(0.7, b.r * 0.22)); ctx.fill();
    });
  },
  food(p, col, t, kind) {                     // a little fish
    const w = Math.sin(motionTime(t) / 110) * 3;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x - 12, p.y - 5 + w); ctx.lineTo(p.x - 12, p.y + 5 + w); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x + 1, p.y, 8.5, 6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = darker(col, 0.25); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(p.x + 1, p.y, 8.5, 6, 0, 0, TAU); ctx.stroke();
    if (kind !== 'poison') { ctx.fillStyle = '#fff'; dot(p.x + 5, p.y - 1.8, 1.9); ctx.fill(); ctx.fillStyle = '#2d4f66'; dot(p.x + 5.4, p.y - 1.8, 0.9); ctx.fill(); }
  },
  rock(x, y) {                                // a scallop shell
    const cx = x + CELL / 2, cy = y + CELL - 5;
    ctx.fillStyle = pal.rock; ctx.beginPath(); ctx.arc(cx, cy, 10, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = darker(pal.rock, 0.3); ctx.lineWidth = 1.2; ctx.beginPath();
    for (let i = 1; i < 5; i++) { const a = Math.PI + (i * Math.PI) / 5; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); }
    ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 10, Math.PI, TAU); ctx.closePath(); ctx.stroke();
  },
  snake(snake, colAt) {                       // a string of bubbles
    for (let i = snake.length - 1; i >= 0; i--) {
      const p = cellCentre(snake[i]), col = colAt(i), r = i === 0 ? 11 : 9.6;
      ctx.fillStyle = withAlpha(col, 0.95); dot(p.x, p.y, r); ctx.fill();
      ctx.strokeStyle = darker(col, 0.32); ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2; dot(p.x, p.y, r - 2.2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(p.x - 3.2, p.y - 3.8, 3, 1.8, -0.6, 0, TAU); ctx.fill();
    }
  },
};

// ============ HONEY: honeycomb board, a bee-striped snake with wings, flowers, wax cells ============
function hexPath(c, cx, cy, R) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } c.closePath(); }
SKINS.honey = {
  eyes: 'round', tile: 6,
  grid(c) {
    fillBoard(c);
    const R = 13, w = Math.sqrt(3) * R, r = mulberry32(31);
    c.lineWidth = 1.4;
    for (let row = -1; row * R * 1.5 < BH + R; row++) for (let col = -1; col * w < BW + w; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * R * 1.5;
      hexPath(c, cx, cy, R - 0.5);
      if (r() < 0.3) { c.fillStyle = withAlpha(pal.grid, 0.55); c.fill(); }
      c.strokeStyle = pal.grid; c.stroke();
    }
  },
  food(p, col, t, kind) {                     // a flower
    const rot = motionTime(t) / 1800;
    ctx.fillStyle = col;
    for (let i = 0; i < 5; i++) { const a = rot + (i * TAU) / 5; dot(p.x + Math.cos(a) * 5.2, p.y + Math.sin(a) * 5.2, 3.8); ctx.fill(); }
    ctx.strokeStyle = darker(col, 0.25); ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = rot + (i * TAU) / 5; dot(p.x + Math.cos(a) * 5.2, p.y + Math.sin(a) * 5.2, 3.8); ctx.stroke(); }
    ctx.fillStyle = kind === 'poison' ? darker('#ffd34e', 0.2) : '#ffd34e'; dot(p.x, p.y, 3.4); ctx.fill();
  },
  rock(x, y) {                                // a sealed wax cell
    const cx = x + CELL / 2, cy = y + CELL / 2;
    hexPath(ctx, cx, cy, 11); ctx.fillStyle = pal.rock; ctx.fill();
    ctx.strokeStyle = darker(pal.rock, 0.35); ctx.lineWidth = 1.6; ctx.stroke();
    hexPath(ctx, cx, cy, 6); ctx.fillStyle = withAlpha(darker(pal.rock, 0.35), 0.4); ctx.fill();
  },
  snake(snake, colAt, t) {                    // bee stripes, and wings on the first body segment
    const n = snake.length;
    for (let i = n - 1; i >= 0; i--) {
      const p = snake[i], col = Math.floor(i / 2) % 2 === 0 ? pal.a : pal.b, size = i === 0 ? CELL - 2 : CELL - 4;
      const x = p.x * CELL + (CELL - size) / 2, y = p.y * CELL + (CELL - size) / 2;
      ctx.fillStyle = col; roundRect(x, y, size, size, 8); ctx.fill();
      ctx.strokeStyle = darker(col, 0.28); ctx.lineWidth = 1.4; ctx.stroke();
    }
    if (n > 1) {
      const a = snake[1], b = snake[0], horiz = a.y === b.y, c = cellCentre(a), flap = 1 + 0.25 * Math.sin(motionTime(t) / 60);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.strokeStyle = 'rgba(120,100,60,0.4)'; ctx.lineWidth = 1;
      [-1, 1].forEach((s) => { ctx.beginPath(); if (horiz) ctx.ellipse(c.x, c.y + s * 11, 4.5, 6.5 * flap, 0, 0, TAU); else ctx.ellipse(c.x + s * 11, c.y, 6.5 * flap, 4.5, 0, 0, TAU); ctx.fill(); ctx.stroke(); });
    }
  },
  head(h, dir, t) { feelers(h, dir, '#6b4a1e', t, true); },
};

// ============ CLOUD NINE: sky, drifting clouds, ribbon snake with a bow, balloons ============
const CLOUDS = [{ y: 70, s: 1.1, sp: 7, x: 40 }, { y: 210, s: 0.8, sp: 11, x: 300 }, { y: 330, s: 1.3, sp: 5, x: 520 }, { y: 150, s: 0.7, sp: 9, x: 650 }];
SKINS.cloud = {
  eyes: 'round', tile: 9,
  grid(c) { vGradient(c, pal.board, pal.grid); cellGridLines(c, '#ffffff', 0.4); },
  backdrop(t) {
    const tt = motionTime(t) / 1000;
    CLOUDS.forEach((cl) => {
      const x = (((cl.x + tt * cl.sp) % (BW + 180)) + BW + 180) % (BW + 180) - 90;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      [[0, 0, 22], [24, 6, 17], [-24, 7, 16], [8, -9, 16]].forEach(([dx, dy, r]) => { dot(x + dx * cl.s, cl.y + dy * cl.s, r * cl.s); ctx.fill(); });
    });
  },
  food(p, col, t, kind) {                     // a balloon on a string
    const bob = Math.sin(motionTime(t) / 400) * 1.2;
    ctx.strokeStyle = 'rgba(90,100,130,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y + 7 + bob); ctx.quadraticCurveTo(p.x + 3, p.y + 10, p.x - 1, p.y + 13); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(p.x, p.y - 1 + bob, 6.8, 8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 6.5 + bob); ctx.lineTo(p.x - 2, p.y + 9 + bob); ctx.lineTo(p.x + 2, p.y + 9 + bob); ctx.closePath(); ctx.fill();
    if (kind !== 'poison') { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(p.x - 2.3, p.y - 4 + bob, 1.8, 2.8, -0.4, 0, TAU); ctx.fill(); }
  },
  rock(x, y) {                                // a grey storm cloud
    const cx = x + CELL / 2, cy = y + CELL / 2 + 1;
    ctx.fillStyle = pal.rock;
    [[0, 0, 6.5], [-6, 2, 5], [6, 2, 5], [-2, -4, 5]].forEach(([dx, dy, r]) => { dot(cx + dx, cy + dy, r); ctx.fill(); });
    ctx.fillStyle = darker(pal.rock, 0.2); ctx.fillRect(cx - 9, cy + 4, 18, 2.4);
  },
  snake(snake, colAt) {                       // a ribbon, tied in a bow at the tail
    const n = snake.length;
    ctx.lineCap = 'round';
    for (let i = n - 1; i >= 0; i--) {
      const p = cellCentre(snake[i]), q = i < n - 1 ? snake[i + 1] : null, col = colAt(i);
      if (q && Math.abs(q.x - snake[i].x) + Math.abs(q.y - snake[i].y) === 1) {
        const c2 = cellCentre(q); ctx.strokeStyle = col; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(p.x - 2, p.y - 3); ctx.lineTo(c2.x - 2, c2.y - 3); ctx.stroke();
      }
      ctx.fillStyle = col; dot(p.x, p.y, i === 0 ? 10.5 : 7.8); ctx.fill();
      if (i === 0) { ctx.strokeStyle = darker(col, 0.2); ctx.lineWidth = 1.4; ctx.stroke(); }
    }
    if (n > 1) {                              // the bow: two small loops past the tail
      const t0 = cellCentre(snake[n - 1]), t1 = cellCentre(snake[n - 2]), dx = Math.sign(t0.x - t1.x), dy = Math.sign(t0.y - t1.y);
      const bx = t0.x + dx * 5, by = t0.y + dy * 5;
      ctx.fillStyle = darker(colAt(n - 1), 0.1);
      [-1, 1].forEach((s) => { ctx.beginPath(); ctx.ellipse(bx + dx * 3 - dy * 4.5 * s, by + dy * 3 + dx * 4.5 * s, 4.5, 3, Math.atan2(dy + dx * s, dx - dy * s), 0, TAU); ctx.fill(); });
    }
  },
};
