// replay.js: "Watch last moments": plays back the final seconds before you died, slowly, ending on the fatal cell.
// Needs: state.js, render.js (setView), modes.js (hideOverlay, presentOver). Any key skips it.
const REPLAY_FRAME_MS = 230;      // how long each saved step is shown
const REPLAY_HOLD_MS = 1800;      // how long the last frame (with the red X) stays

function startReplay() {
  if (replay || !g.over || !DEATHS.includes(g.over)) return;
  const frames = g.history.slice(-26);
  if (frames.length < 2) return;
  replay = { frames, i: 0, t: 0, hold: 0 };
  setView(frames[0]);
  hideOverlay();
  $('replayTag').classList.add('show');
}

function replayTick(dt) {
  const r = replay; if (!r) return;
  if (r.i < r.frames.length - 1) {
    r.t += dt;
    if (r.t >= REPLAY_FRAME_MS) { r.t = 0; r.i++; setView(r.frames[r.i]); }
  } else if ((r.hold += dt) > REPLAY_HOLD_MS) endReplay();
}

function endReplay(silent) {
  replay = null;
  setView(g);
  $('replayTag').classList.remove('show');
  if (!silent && g.over) presentOver();
}
