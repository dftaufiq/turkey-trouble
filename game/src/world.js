// The game itself: phases, scoring, pickups, the gate, lives and the win.
// Pure logic — no DOM, no canvas — so the debug harness can run it in Node
// (render.js and audio.js are the only files that touch the browser).

import { LEVELS } from './levels.js';
import { FARMER, GOLDEN_PER_LEVEL, LIVES, SCORE, STEP, TURKEY } from './config.js';
import { clamp, mulberry32 } from './random.js';
import { createTurkey, stepTurkey, turkeyInHay } from './turkey.js';
import { createFarmer, stepFarmer, farmerCatches } from './farmer.js';
import { createHazards, stepHazards, hazardTouchingTurkey, hotRectTouchingTurkey } from './hazards.js';

export function createWorld(seed = 7, levelIndex = 0) {
  const rng = mulberry32(seed);
  const level = LEVELS[levelIndex];
  const world = {
    seed,
    levelIndex,
    level,
    rng,
    phase: 'title', // title | playing | paused | levelclear | escaped | gameover
    score: 0,
    lives: LIVES,
    time: 0,
    levelTime: 0,
    goldenGot: 0,
    cornGot: 0,
    feathersGot: 0,
    spottedThisLevel: false,
    best: 0,
    banner: null, // {text, sub, t} — big centre banner, counts down
    bannerT: 0,
    shake: 0,
    events: [], // event strings collected this step (render/audio consume them)
    floaters: [], // {x, y, text, t, color} — floating score popups
    turkey: createTurkey(level.playerStart),
    farmers: level.farmers.map(createFarmer),
    hazards: createHazards(level, rng),
    pickups: {
      corn: level.corn.map((c) => ({ ...c, taken: false })),
      feathers: level.feathers.map((c) => ({ ...c, taken: false })),
      golden: level.golden.map((c) => ({ ...c, taken: false })),
    },
    noises: [], // [{x, y, radius, t}] — sound pulses farmers hear
    gobblePulse: 0, // seconds left of the visible gobble ring
    gateOpen: false,
  };
  return world;
}

/** Begin a run from the title screen. */
export function startRun(world) {
  world.phase = 'playing';
  world.score = 0;
  world.lives = LIVES;
  world.time = 0;
  showBanner(world, world.level.name, world.level.sub, 2.4);
}

export function showBanner(world, text, sub, seconds = 2) {
  world.banner = { text, sub: sub ?? '', t: seconds };
  world.bannerT = seconds;
}

function loadLevel(world, index) {
  const rng = mulberry32(world.seed + index * 101);
  const level = LEVELS[index];
  world.levelIndex = index;
  world.level = level;
  world.rng = rng;
  world.levelTime = 0;
  world.goldenGot = 0;
  world.spottedThisLevel = false;
  world.gateOpen = false;
  world.turkey = createTurkey(level.playerStart);
  world.farmers = level.farmers.map(createFarmer);
  world.hazards = createHazards(level, rng);
  world.pickups = {
    corn: level.corn.map((c) => ({ ...c, taken: false })),
    feathers: level.feathers.map((c) => ({ ...c, taken: false })),
    golden: level.golden.map((c) => ({ ...c, taken: false })),
  };
  world.noises = [];
  showBanner(world, level.name, level.sub, 2.4);
}

function addFloater(world, x, y, text, color = '#fff6e6') {
  world.floaters.push({ x, y, text, t: 1.1, color });
  if (world.floaters.length > 24) world.floaters.shift();
}

function loseLife(world, reason, knockX, knockY) {
  if (world.turkey.invuln > 0 || world.phase !== 'playing') return;
  world.lives -= 1;
  world.events.push(reason === 'caught' ? 'caught' : 'hurt');
  world.shake = 0.45;
  if (world.lives <= 0) {
    world.phase = 'gameover';
    world.events.push('gameover');
    return;
  }
  if (reason === 'caught') {
    // drag the turkey back to the start of the level, farmer resets
    world.turkey.x = world.level.playerStart.x;
    world.turkey.y = world.level.playerStart.y;
    world.turkey.vx = 0;
    world.turkey.vy = 0;
    world.turkey.invuln = TURKEY.invulnAfterCaught;
    for (const f of world.farmers) {
      f.x = f.waypoints[0][0];
      f.y = f.waypoints[0][1];
      f.wpIndex = 1;
      f.state = 'patrol';
      f.detect = 0;
      f.lastSeen = null;
    }
  } else {
    // hazard hit: shove the turkey away from the danger, brief mercy
    world.turkey.x = clamp(world.turkey.x + knockX, 32, 1248);
    world.turkey.y = clamp(world.turkey.y + knockY, 96, 608);
    world.turkey.invuln = TURKEY.invulnAfterHit;
  }
}

/**
 * One fixed step. `input` is {up,down,left,right,sneak,gobble} plus the
 * phase keys the caller handles (start/pause/restart live in main.js).
 * Returns the event strings of this step.
 */
export function stepWorld(world, input, dt = STEP) {
  world.events = [];
  if (world.phase !== 'playing') {
    // floaters and banners still age on the end screens
    for (const f of world.floaters) f.t -= dt;
    world.floaters = world.floaters.filter((f) => f.t > 0);
    if (world.banner) {
      world.banner.t -= dt;
      if (world.banner.t <= 0) world.banner = null;
    }
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
    return world.events;
  }

  world.time += dt;
  world.levelTime += dt;
  if (world.banner) {
    world.banner.t -= dt;
    if (world.banner.t <= 0) world.banner = null;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.gobblePulse > 0) world.gobblePulse -= dt;
  for (const f of world.floaters) f.t -= dt;
  world.floaters = world.floaters.filter((f) => f.t > 0);

  const level = world.level;
  const solids = [...level.walls, ...level.hay];
  const blockers = [...level.walls, ...level.hay];

  // --- the turkey ---
  const fired = stepTurkey(world.turkey, input, dt, level.walls);
  if (fired === 'gobble') {
    world.noises.push({ x: world.turkey.x, y: world.turkey.y, radius: TURKEY.gobbleNoiseRadius, t: 0.6 });
    world.gobblePulse = 0.6;
    world.events.push('gobble');
    addFloater(world, world.turkey.x, world.turkey.y - 30, 'GOBBLE!', '#f2c94c');
  }
  world.turkey.hidden = turkeyInHay(world.turkey, level.hay);
  // running is loud: a moving, non-sneaking turkey is heard nearby
  if (world.turkey.moving && !world.turkey.sneaking && !world.turkey.hidden) {
    world.noises.push({ x: world.turkey.x, y: world.turkey.y, radius: FARMER.noiseRunRadius, t: 0.12 });
  }

  // --- hazards ---
  stepHazards(world.hazards, dt);
  const touching = hazardTouchingTurkey(world.hazards, world.turkey);
  if (touching && world.turkey.invuln <= 0) {
    const kx = world.turkey.x < touching.x ? -70 : 70;
    loseLife(world, 'hurt', kx, touching.kind === 'knife' ? 60 : 0);
    if (world.phase !== 'playing') return world.events;
  }
  const hot = hotRectTouchingTurkey(level, world.turkey);
  if (hot && world.turkey.invuln <= 0) {
    const kx = world.turkey.x < hot.x + hot.w / 2 ? -70 : 70;
    loseLife(world, 'hurt', kx, 0);
    if (world.phase !== 'playing') return world.events;
  }

  // --- farmers ---
  for (const farmer of world.farmers) {
    const ev = stepFarmer(farmer, { turkey: world.turkey, blockers, solids, noises: world.noises, dt }, dt);
    if (ev === 'spotted') {
      world.spottedThisLevel = true;
      world.events.push('spotted');
      addFloater(world, farmer.x, farmer.y - 84, 'SPOTTED!', '#e5534b'); // above the '!' bubble (-40) and CHASING! label (-58), so it never overlaps them as it rises
    }
    if (farmerCatches(farmer, world.turkey)) {
      loseLife(world, 'caught', 0, 0);
      if (world.phase !== 'playing') return world.events;
      break;
    }
  }
  // noises live one step
  world.noises = world.noises.filter((n) => (n.t -= dt) > 0);

  // --- pickups ---
  const t = world.turkey;
  for (const c of world.pickups.corn) {
    if (!c.taken && Math.hypot(t.x - c.x, t.y - c.y) < t.radius + 14) {
      c.taken = true;
      world.cornGot += 1;
      world.score += SCORE.corn;
      world.events.push('pickup');
      addFloater(world, c.x, c.y - 18, `+${SCORE.corn}`, '#f2c94c');
    }
  }
  for (const f of world.pickups.feathers) {
    if (!f.taken && Math.hypot(t.x - f.x, t.y - f.y) < t.radius + 12) {
      f.taken = true;
      world.feathersGot += 1;
      world.score += SCORE.feather;
      world.events.push('pickup');
      addFloater(world, f.x, f.y - 18, `+${SCORE.feather}`, '#fff6e6');
    }
  }
  for (const g of world.pickups.golden) {
    if (!g.taken && Math.hypot(t.x - g.x, t.y - g.y) < t.radius + 16) {
      g.taken = true;
      world.goldenGot += 1;
      world.score += SCORE.golden;
      world.events.push('golden');
      addFloater(world, g.x, g.y - 20, `GOLDEN CORN +${SCORE.golden}`, '#f2c94c');
      if (world.goldenGot >= GOLDEN_PER_LEVEL) {
        world.gateOpen = true;
        world.events.push('gateopen');
        showBanner(world, 'GATE OPEN!', 'Run for the gate — go, go, go!', 1.8);
      }
    }
  }

  // --- the gate ---
  const gate = level.gate;
  if (
    world.gateOpen &&
    t.x + t.radius > gate.x && t.x - t.radius < gate.x + gate.w &&
    t.y + t.radius > gate.y && t.y - t.radius < gate.y + gate.h
  ) {
    world.score += SCORE.levelClear;
    if (!world.spottedThisLevel) {
      world.score += SCORE.ghostBonus;
      world.events.push('ghost');
    }
    world.events.push('levelclear');
    if (world.levelIndex + 1 >= LEVELS.length) {
      world.phase = 'escaped';
      world.events.push('escaped');
    } else {
      loadLevel(world, world.levelIndex + 1);
      world.phase = 'playing';
    }
  }

  return world.events;
}
