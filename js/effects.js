// effects.js: particles, floating "+10" text and screen shake. Only looks, never changes the game.
// Needs: constants.js. Positions are in board pixels (cell * CELL).
const fx = { parts: [], floats: [], shake: 0, flash: 0, flashColour: '#ffffff', banner: null, debris: [], debrisT: 0 };
let reduceMotion = false;

const cellCentre = (c) => ({ x: c.x * CELL + CELL / 2, y: c.y * CELL + CELL / 2 });

function fxBurst(cell, colour, n, speed) {
  const p = cellCentre(cell);
  if (reduceMotion) n = Math.ceil(n / 5);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random() * 0.6) * (speed || 4);
    fx.parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 26 + Math.random() * 22, max: 48, colour, size: 2 + Math.random() * 3 });
  }
}

function fxFloat(cell, text, colour) {
  const p = cellCentre(cell);
  fx.floats.push({ x: p.x, y: p.y, text, colour, life: 44 });
}

function fxShake(amount) { if (!reduceMotion) fx.shake = Math.max(fx.shake, amount); }

function fxUpdate(dtMs) {
  const k = Math.min(3, dtMs / 16.67);       // 1 = one 60 fps frame
  fx.parts = fx.parts.filter((p) => {
    p.x += p.vx * k; p.y += p.vy * k;
    p.vx *= Math.pow(0.95, k); p.vy *= Math.pow(0.95, k);
    p.life -= k;
    return p.life > 0;
  });
  fx.floats = fx.floats.filter((f) => { f.y -= 0.8 * k; f.life -= k; return f.life > 0; });
  fx.shake = Math.max(0, fx.shake - 0.9 * k);
  fx.flash = Math.max(0, fx.flash - 0.045 * k);
  if (fx.banner && (fx.banner.life -= k) <= 0) fx.banner = null;
  fx.debrisT += dtMs;
  fx.debris.forEach((d) => {
    if (!d.born && fx.debrisT >= d.delay) {
      d.born = true;
      const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3.5;
      d.vx = Math.cos(a) * v; d.vy = Math.sin(a) * v - 0.6; d.vr = (Math.random() - 0.5) * 0.4;
      fxBurst(d.cell, d.colour, 4, 3.5);
    }
    if (d.born) { d.t += dtMs; d.x += d.vx * k; d.y += d.vy * k; d.vy += 0.07 * k; d.vx *= Math.pow(0.985, k); d.rot += d.vr * k; }
  });
}

function fxFlash(amount, colour) { if (!reduceMotion) { fx.flash = Math.max(fx.flash, amount); fx.flashColour = colour || '#ffffff'; } }
function fxBanner(text, colour) { fx.banner = { text, colour, life: 52 }; }

// Death: the snake breaks apart block by block, head first. Each block flies off once its turn comes.
function fxBreakSnake(snake, colourOf) {
  fx.debrisT = 0;
  fx.debris = snake.map((c, i) => ({
    x: c.x * CELL, y: c.y * CELL, vx: 0, vy: 0, rot: 0, vr: 0, born: false, t: 0,
    delay: i * (reduceMotion ? 8 : 38), colour: colourOf(i), cell: c,
  }));
}
function fxDebrisDone() { return fx.debris.every((d) => d.born && d.t > 650); }

function fxClear() { fx.parts.length = 0; fx.floats.length = 0; fx.shake = 0; fx.flash = 0; fx.banner = null; fx.debris = []; }

function fxDrawDebris(ctx) {
  fx.debris.forEach((d) => {
    const a = d.born ? Math.max(0, 1 - d.t / 650) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(d.x + CELL / 2, d.y + CELL / 2); ctx.rotate(d.rot);
    ctx.fillStyle = d.colour; ctx.fillRect(-(CELL - 4) / 2, -(CELL - 4) / 2, CELL - 4, CELL - 4);
    ctx.restore();
  });
}

function fxDraw(ctx) {
  fx.parts.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  });
  ctx.globalAlpha = 1;
  ctx.font = '17px ' + uiFont(true);
  ctx.textAlign = 'center';
  fx.floats.forEach((f) => {
    ctx.globalAlpha = Math.max(0, f.life / 44);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1;
  if (fx.banner) {
    const b = fx.banner, t = b.life / 52;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 2);
    ctx.font = Math.round(36 + (1 - t) * 10) + 'px ' + uiFont(true);
    ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.strokeText(b.text, BW / 2, BH / 2 - 40 - (1 - t) * 20);
    ctx.fillStyle = b.colour; ctx.fillText(b.text, BW / 2, BH / 2 - 40 - (1 - t) * 20);
    ctx.restore();
  }
  if (fx.flash > 0.01) { ctx.globalAlpha = Math.min(0.5, fx.flash * 0.45); ctx.fillStyle = fx.flashColour; ctx.fillRect(0, 0, BW, BH); ctx.globalAlpha = 1; }
}
