// themes.js: switching themes. The colours themselves are in css/themes.css (CSS variables).
// Needs: constants.js, state.js, util.js, render.js (readPalette).
const themeButtons = [];

function buildThemeButtons() {
  const row = $('themeRow');
  THEMES.forEach((t) => {
    const b = el('button', 'swatch');
    b.type = 'button'; b.dataset.theme = t.id; b.title = t.name; b.setAttribute('aria-label', 'Theme ' + t.name);
    b.style.background = 'linear-gradient(135deg,' + t.swatch[0] + ' 0 40%,' + t.swatch[1] + ' 40% 70%,' + t.swatch[2] + ' 70%)';
    b.addEventListener('click', () => { setTheme(t.id); b.blur(); });
    row.appendChild(b); themeButtons.push(b);
  });
}

function setTheme(id) {
  const t = THEMES.find((x) => x.id === id);
  if (!t) return;
  themeId = id;
  document.body.dataset.theme = id;
  themeButtons.forEach((b) => b.classList.toggle('active', b.dataset.theme === id));
  $('themeName').textContent = t.name;
  store.set('snake-theme', id);
  readPalette();
  if (document.fonts && pal.font) document.fonts.load('16px ' + pal.font).then(applyScale, () => {});   // the theme's font, then re-fit the page
  applyScale();
}

// Make the whole page bigger on a big screen: scale it so the layout (designed at 1280px wide) fills the window.
// The canvas is redrawn at the higher resolution so the board stays sharp.
function applyScale() {
  document.body.style.zoom = '';
  let z = 1;
  if (window.innerWidth >= 1020) {              // the layout is designed 1280px wide; scale it so the WHOLE page fits the window
    const h = $('app').offsetHeight;
    z = Math.max(0.6, Math.min(2, window.innerWidth / 1280, window.innerHeight / h)) - 0.005;
  }
  window.pageScale = z;
  document.body.style.zoom = z > 1.02 || z < 0.98 ? z.toFixed(3) : '';
  if (typeof pal !== 'undefined' && pal) fitCanvas();
}
window.addEventListener('resize', applyScale);

function cycleTheme() {
  const i = THEMES.findIndex((t) => t.id === themeId);
  setTheme(THEMES[(i + 1) % THEMES.length].id);
}
