// constants.js: board size, modes, themes, directions. Data only, no logic.
const VERSION = '1.1';
const AUTHOR = 'Mikey-0000', AUTHOR_URL = 'https://github.com/Mikey-0000';
const COLS = 30, ROWS = 20, CELL = 24;

const DIRS = { UP: { x: 0, y: -1 }, DOWN: { x: 0, y: 1 }, LEFT: { x: -1, y: 0 }, RIGHT: { x: 1, y: 0 } };
const OPP = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };

const COMBO_MS = 3000;     // eat again within this time to keep a combo going
const COMBO_MAX = 5;
const BONUS_MS = 7000;     // how long a golden star stays
const BONUS_EVERY = 5;     // a star appears every N apples
const BONUS_POINTS = 50;
const ROCK_EVERY = 3;      // Maze: a new rock every N apples
const START_ROCKS = 5;     // Maze: rocks at the start
const SPEEDUP_EVERY = 3;   // apples per speed step

// Chaos mode extras
const POWER_EVERY = 4;     // a power-up appears every N apples
const POWER_MS = 9000;     // how long it waits to be picked up
const MOUSE_EVERY = 7;     // a golden mouse every N apples
const MOUSE_MS = 10000, MOUSE_POINTS = 100;
const HAZARD_MS = 14000, HAZARD_MAX = 3, HAZARD_CHANCE = 0.7;
const POISON_SHRINK = 3, POISON_PENALTY = 20, TRAP_MS = 4000;
const SLOW_MS = 6000, GHOST_MS = 5000, MAGNET_MS = 7000, SHRINK_BY = 4;
const HISTORY_FRAMES = 40; // snapshots kept for the "last moments" replay
const POWERS = ['slow', 'ghost', 'magnet', 'shrink'];

// startTps / maxTps = game steps per second at the start / at top speed
const MODES = {
  classic: { name: 'Classic', desc: 'Walls and your own tail are deadly. Speed climbs as you eat.', startTps: 9, maxTps: 22 },
  wrap: { name: 'Wrap', desc: 'Leave one side, come out the other. Only your tail can stop you.', startTps: 9, maxTps: 22, wrap: true },
  maze: { name: 'Maze', desc: 'Rocks appear as you grow. Plan your route.', startTps: 8, maxTps: 20, rocks: true },
  ultra: { name: 'Ultra 2:00', desc: 'Score as much as you can in two minutes. Walls wrap.', startTps: 12, maxTps: 26, wrap: true, timeLimit: 120 },
  zen: { name: 'Zen', desc: 'No dying. Bite yourself and you just lose the tail.', startTps: 9, maxTps: 9, wrap: true, zen: true },
  daily: { name: 'Daily', desc: 'Same apples for everyone today. One board per day, beat your own score.', startTps: 9, maxTps: 22, daily: true },
  chaos: { name: 'Chaos', desc: 'Power-ups (S slow, G ghost, M magnet, - shrink), poison and trap apples that look almost real, fleeing apples and a golden mouse.', startTps: 9, maxTps: 20, extras: true },
  sprint: { name: 'Sprint 30', desc: 'Reach length 30 as fast as you can. Walls kill. Fastest time wins.', startTps: 14, maxTps: 14, goalLen: 30, lbTime: true },
};
const MODE_ORDER = ['classic', 'wrap', 'maze', 'ultra', 'zen', 'daily', 'chaos', 'sprint'];

// swatch = three colours shown on the theme button; the real colours live in css/themes.css
const THEMES = [
  { id: 'candy', name: 'Candy Shop', swatch: ['#ffdbe9', '#ff8fb8', '#ff4f70'] },
  { id: 'meadow', name: 'Meadow', swatch: ['#e3f4d6', '#5cbf58', '#ff5f6d'] },
  { id: 'starlight', name: 'Starlight', swatch: ['#9a8de0', '#fff2a8', '#8ff0dc'] },
  { id: 'pixel', name: 'Pixel Peach', swatch: ['#ffe0cb', '#ff9e7a', '#f04a4a'] },
  { id: 'lagoon', name: 'Lagoon', swatch: ['#b4e3f4', '#7fe9cf', '#ff9078'] },
  { id: 'honey', name: 'Honeycomb', swatch: ['#fff6d6', '#ffc83d', '#a8723e'] },
  { id: 'cloud', name: 'Cloud Nine', swatch: ['#c4dcff', '#ff9ec4', '#b49cff'] },
  { id: 'notebook', name: 'Notebook', swatch: ['#fdfbf0', '#3a4a78', '#e0505a'] },
];
