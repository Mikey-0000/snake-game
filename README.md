# Snake

A browser Snake game with eight game modes, eight hand-skinned themes, power-ups, hazards, synthesised sound and music, a shatter death with a "last moments" replay, and a local leaderboard. Plain HTML, CSS and JavaScript: no build step, no dependencies, no server.

**Play it:** https://mikey-0000.github.io/snake-game/ (or clone the repo and double-click `index.html`).

Made by [Mikey-0000](https://github.com/Mikey-0000), the sole author and contributor.

## How it was made

It started as a pygame snake script and became a browser game, taking its structure and polish from my Tetris project without copying it. The main steps:

1. **Rebuilt for the browser** as many small files (rules, rendering, sound, themes and input each in their own file) instead of one big script.
2. **Chunky stepping, not smooth movement.** The snake moves in fixed grid steps, which feels more like classic Snake.
3. **Game modes:** Classic, Wrap, Maze, Ultra 2:00, Zen, Daily, Chaos and Sprint 30.
4. **Power-ups and hazards:** slow-mo, ghost, magnet and shrink power-ups; poison and trap apples; fleeing food and a golden mouse.
5. **Game feel:** combo screen effects with a short freeze, a danger warning before a crash, a block-by-block shatter death, and a slow-motion replay of your last moments.
6. **Sound:** all sound effects and the music loop are synthesised with the Web Audio API, and each theme has its own voice and music style.
7. **Themes:** I started with dark themes, switched to pastel ones, then gave each one a full "skin": its own snake, food, rocks, board pattern, animations, page styling and sound. Notebook (lined paper, pen-drawn) was kept from the first version.
8. **One shared layout:** every theme uses exactly the same layout and sizes, and the whole page scales to fit the window so nothing is cut off at any window size.
9. **One font:** after trying several font families, the whole game uses Press Start 2P, bundled in `fonts/` so it works offline.
10. **Phone support:** under 1020px wide the page switches to a compact touch layout: scrolling mode row, a score strip, the board, big on-screen arrows (or swipe on the board), tap to start, resume and restart, and a sideways layout for landscape. It never scrolls sideways, and the extra cards sit below the game.
11. **A watermark** with my GitHub name is drawn on the board.

Made by [Mikey-0000](https://github.com/Mikey-0000)

## What is in it

**Modes** (keys 1 to 8): **Classic** (walls kill), **Wrap** (walls wrap round), **Maze** (rocks appear as you grow), **Ultra 2:00** (best score in two minutes), **Zen** (no dying: a bite only costs you the tail), **Daily** (same apples for everyone today, fresh board each day), **Chaos** (everything below switched on), **Sprint 30** (reach length 30 as fast as you can; the fastest time wins).

**Play:** arrow keys or WASD. On a phone, swipe on the board or use the on-screen arrows; tap the board to start, resume or play again. Quick double-turns are buffered so tight corners work. A run starts on your first key press. P pauses (alt-tab pauses too), R restarts, M mutes, U toggles music, T changes theme, V watches your last moments after dying.

**Scoring:** 10 points per apple. Eat again within 3 seconds to build a combo up to x5. A golden star shows up every 5 apples for 7 seconds: +50 and two extra segments. The snake speeds up every 3 apples.

**Chaos mode:**
- **Power-ups** (every 4 apples, 9 s to grab): **S** slow-mo (half speed for 6 s), **G** ghost (pass through yourself for 5 s), **M** magnet (apples drift towards you for 7 s), **-** shrink (lose 4 segments, +20).
- **Poison apples** look almost like real ones but have two dark dots instead of a shine: -3 length, -20 points, combo lost. **Trap apples** have a thin turning dashed ring: your controls are flipped for 4 s.
- **Fleeing food:** the apple steps away when you get within 4 cells. **Golden mouse:** wanders about, +100 and a bit of growth.

**Feel:** a big combo (x3 and up) flashes the board, freezes the game for a moment, shows a banner and plays a louder sound. The wall, a rock or your own body two cells ahead pulses red (a red bar on the wall, a red cell otherwise). When you die the snake breaks apart block by block, then **Watch last moments (V)** replays your final seconds in slow motion and ends on the fatal cell. **Music (U)** is a soft synth loop that speeds up with the game.

**Extras:** 8 themes, each with its own look, snake, food, board and sound: Candy Shop, Meadow, Starlight, Pixel Peach, Lagoon, Honeycomb, Cloud Nine (all pastel) and Notebook (lined paper, pen-drawn), synthesised sound, particles and screen shake (Reduce motion turns them down), top 5 per mode, run stats, all-time totals.

## Run it
- **Online:** https://mikey-0000.github.io/snake-game/
- **Locally:** open `index.html`. Scores and settings are saved in your browser (localStorage), so they stay on your machine.

## Tests
`node tests/run.js` runs 39 tests of the rules in `game.js` (movement, modes, power-ups, hazards, seeded boards). No packages needed.

## Deployment
The site is static and is served by GitHub Pages straight from the `main` branch root. Pushing to `main` updates the live page.

## Fonts
Press Start 2P by CodeMan38, bundled as woff2 in `fonts/` under the SIL Open Font License (see `fonts/LICENSE-press-start-2p.txt`).

## Layout
```
index.html          page structure (loads the scripts below, in this order)
css/base.css        reset, buttons, floating background
css/themes.css      one block of colours per theme
css/fonts.css       the bundled font
css/layout.css      columns, cards, board, overlay, phone layout (loaded last)
js/constants.js     board size, modes, themes: data only
js/util.js          small helpers, seeded random numbers
js/game.js          class Game: all the rules for one board (no page access): modes, power-ups, hazards, danger, history
js/state.js         shared state, safe saving, all-time totals
js/sound.js         sound effects (Web Audio)
js/music.js         the synth loop (U)
js/leaderboard.js   top 5 per mode
js/effects.js       particles, floating text, shake, flash, banners, the shatter
js/render.js        draws the board (plain look)
js/skins.js         each theme's own look: snake, food, rocks, board pattern, animations
js/themes.js        theme buttons and switching
js/modes.js         mode buttons, starting a run, overlay screens
js/replay.js        the "last moments" replay
js/input.js         keyboard, swipe, on-screen arrows
js/main.js          the loop, side-panel numbers, wiring, startup
tests/run.js        node tests/run.js  (tests the rules in game.js)
```
Scripts are plain `<script>` tags, not ES modules, so the page works from disk.

## Change something
- **New theme:** add a block in `css/themes.css` and an entry in `THEMES` (`js/constants.js`). Set `--ink` to draw the board as pen outlines like Notebook.
- **New mode:** add an entry in `MODES` and `MODE_ORDER` (`js/constants.js`); rules that need new behaviour go in `js/game.js`.
- Then run `node tests/run.js`.

All randomness goes through the seeded generator in `game.js`, and the game moves in fixed steps, so a seed always gives the same board. Keep it that way if you ever add replays.
