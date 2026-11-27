// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Metres of freedom: reach this distance and the turkey escapes. */
export const ESCAPE_DISTANCE = 1000;
/** Pixels of scroll per metre of distance. */
export const PX_PER_METRE = 22;

export const PLAYER = {
  x: 300,
  minX: 110,
  maxX: 940,
  width: 96,
  height: 108,
  runSpeed: 300,
  moveSpeed: 420,
  jumpVel: 1100,
  gravity: 2300,
  slideTime: 0.55,
  invulnerable: 2.0,
};

export const LIVES = 3;

/** The farmer's gap behind the turkey, in pixels. Hits shrink it; pickups grow it. */
export const FARMER = {
  gapStart: 230,
  gapMax: 330,
  gapMin: 0,
  catchGap: 46,
  hitLoss: 78,
  pickupGain: 9,
  regen: 7,
  decay: 5,
};

export const OBSTACLE = {
  spawnInterval: 1.35,
  intervalScale: 0.92,
  minInterval: 0.55,
  knifeInterval: 3.4,
  knifeIntervalScale: 0.92,
  minKnifeInterval: 1.8,
};

export const PICKUP = {
  cornPoints: 10,
  seedPoints: 25,
  featherPoints: 50,
  interval: 1.15,
  intervalJitter: 0.7,
};

export const LEVEL = { metresPerLevel: 200, max: 6 };

export const POOL_SIZE = 96;

export const PALETTE = {
  backdrop: '#2b1608',
  skyTop: ['#ff9d45', '#ff8a3d', '#e86a8a'],
  skyMid: ['#ffc46b', '#ffb25e', '#f2a35e'],
  skyLow: ['#ffe3a1', '#ffd98a', '#e8c98a'],
  sun: '#fff3c4',
  groundTop: ['#7a9a3f', '#c9a13b', '#3f6b2f'],
  ground: ['#5d7a2e', '#a67c2e', '#2e5230'],
  dirt: ['#8a5a2b', '#7a4a22', '#4a3520'],
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d20',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f32', '#7a2d8a'],
  head: '#e8dcc8',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerHat: '#e8c85a',
  farmerShirt: '#c94f32',
  farmerOveralls: '#3b5a8a',
  farmerSkin: '#e8b88a',
  knife: '#dfe6ee',
  knifeEdge: '#ffffff',
  handle: '#5a3a1e',
  oven: '#3a3f4a',
  ovenGlow: '#ff7a1a',
  corn: '#f2c94c',
  seed: '#b5762e',
  feather: '#ffd94c',
  panel: 'rgba(32, 18, 8, 0.88)',
  panelEdge: '#e8a33c',
  text: '#fff6e0',
  muted: '#e8cfa0',
  danger: '#e5534b',
  safe: '#7ac74f',
  hudBg: 'rgba(32, 18, 8, 0.82)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Title-screen button rectangles, in logical playfield coordinates. */
export const BUTTONS = {
  start: { x: 440, y: 560, w: 400, h: 74 },
  howto: { x: 440, y: 646, w: 400, h: 56 },
};

export const BEST_KEY = 'gobble-dash.best';
export const BEST_DIST_KEY = 'gobble-dash.best-dist';
