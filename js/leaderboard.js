// leaderboard.js: top 5 per mode, kept in this browser. Daily has a fresh board each day.
// Needs: state.js, util.js.
const LB_SIZE = 5;
let bestScore = 0;   // best of the current mode, cached so the HUD doesn't re-read storage every frame
const lbKey = (id) => 'snake-lb-' + (id === 'daily' ? 'daily-' + todayKey() : id);

function lbGet(id) {
  try {
    const list = JSON.parse(store.get(lbKey(id)) || '[]');
    return Array.isArray(list) ? list.filter((r) => r && typeof r.score === 'number').slice(0, LB_SIZE) : [];
  } catch (e) { return []; }
}
const isTimeMode = (id) => !!MODES[id].lbTime;                // Sprint: the fastest time wins, so lower is better
const lbBest = (id) => (lbGet(id)[0] ? lbGet(id)[0].score : 0);
const lbFmt = (id, v) => (isTimeMode(id) ? fmtTimeMs(v) : String(v));
function lbQualifies(id, v) {
  if (v <= 0) return false;
  const list = lbGet(id);
  if (list.length < LB_SIZE) return true;
  const last = list[list.length - 1].score;
  return isTimeMode(id) ? v < last : v > last;
}
function lbAdd(id, name, v, len) {
  const list = lbGet(id);
  list.push({ name: String(name || 'Player').slice(0, 10), score: v, len });
  list.sort((a, b) => (isTimeMode(id) ? a.score - b.score : b.score - a.score));
  store.set(lbKey(id), JSON.stringify(list.slice(0, LB_SIZE)));
}

function renderLB() {
  bestScore = lbBest(modeId);
  $('lbMode').textContent = MODES[modeId].name;
  const ol = $('lb'); ol.textContent = '';
  const list = lbGet(modeId);
  if (!list.length) { ol.appendChild(el('li', 'empty', 'No scores yet')); return; }
  list.forEach((r, i) => {
    const li = el('li');
    li.appendChild(el('span', 'rk', String(i + 1)));
    li.appendChild(el('span', 'nm', r.name));
    li.appendChild(el('b', '', lbFmt(modeId, r.score)));
    ol.appendChild(li);
  });
}
