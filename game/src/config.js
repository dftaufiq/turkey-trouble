// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. HUD: top bar 0..64, bottom bar 656..720,
// playfield y 64..656.

export const FIELD = { width: 1280, height: 720, top: 64, bottom: 656 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const TURKEY = {
  radius: 16,
  runSpeed: 215,
  sneakSpeed: 118,
  accel: 2400,
  invulnAfterHit: 1.5,
  invulnAfterCaught: 2.0,
  gobbleCooldown: 4,
  gobbleNoiseRadius: 340,
};

export const FARMER = {
  radius: 18,
  patrolSpeed: 150,
  chaseSpeed: 196,
  searchSpeed: 130,
  visionRange: 255,
  visionHalfAngle: 0.66, // ~38 degrees
  detectRunRate: 1.05, // detection meter per second, turkey visible + running
  detectSneakRate: 0.42,
  detectDecayRate: 0.85,
  loseSightSeconds: 2.5, // chase -> search after this long without sight
  searchSeconds: 3.2,
  catchRadius: 26,
  noiseRunRadius: 120, // running is heard this far
};

export const LIVES = 3;
export const GOLDEN_PER_LEVEL = 3;

export const SCORE = {
  corn: 50,
  feather: 25,
  golden: 150,
  levelClear: 300,
  ghostBonus: 200, // finish a level without ever being spotted
};

export const PUMPKIN = { radius: 24, speed: 135 };
export const KNIFE = { pivotX: 640, pivotY: 278, arm: 135, swing: 1.02, period: 2.6, radius: 26 };

export const PALETTE = {
  // shared
  ink: '#241a12',
  text: '#fff6e6',
  muted: '#d8c9a8',
  gold: '#f2c94c',
  danger: '#e5534b',
  good: '#7ec850',
  hud: '#2b1d12',
  hudEdge: '#4a3220',
  // per level: [floorA, floorB, wall, wallTop, accent]
  farmyard: ['#84b053', '#7cab4d', '#8a5a2b', '#a9713a', '#e8862e'],
  barn: ['#a9804e', '#9c7444', '#6e4a26', '#8a5f33', '#e8b13c'],
  kitchen: ['#5e6b7a', '#556270', '#3d4450', '#4d5663', '#e5534b'],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-trouble.best';
