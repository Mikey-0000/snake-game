// state.js: shared app state, safe saving (localStorage can be blocked), and the all-time totals.
// Needs: constants.js, util.js, game.js.
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* private mode: just don't save */ } },
};

const g = new Game();          // the one board
let modeId = 'classic';
let themeId = 'neon';
let started = false;           // false until the first arrow key of a run
let paused = false;
let overShown = false;
let acc = 0;                   // time collected towards the next game step
let shattered = false;         // the snake has broken apart (death animation / after it)
let dying = false;             // the death animation is playing; game over appears when it ends
let hitStop = 0;               // ms of freeze after a big combo
let replay = null;             // the "last moments" replay while it plays
let overSaved = false;         // this run's score has been saved (or declined)

// ---- all-time totals ----
const TOTALS_KEY = 'snake-totals';
let totals = (() => {
  try { const t = JSON.parse(store.get(TOTALS_KEY) || '{}'); return { games: +t.games || 0, apples: +t.apples || 0, longest: +t.longest || 0 }; }
  catch (e) { return { games: 0, apples: 0, longest: 0 }; }
})();
function addRunToTotals() {
  totals.games++;
  totals.apples += g.apples;
  totals.longest = Math.max(totals.longest, g.snake.length);
  store.set(TOTALS_KEY, JSON.stringify(totals));
}
