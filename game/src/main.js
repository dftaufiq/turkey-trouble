// Boot: fixed-step loop, phase keys, menu clicks, best score, sound hooks.
// The world itself lives in world.js and never touches the DOM; this file is
// the only bridge between the browser and the simulation.

import { BEST_KEY, STEP } from './config.js';
import { createWorld, startRun, stepWorld, showBanner } from './world.js';
import { createInput, bindInput, clickedIn, endStepInput } from './input.js';
import { drawWorld } from './render.js';
import { playSound, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7);
const startLevel = Math.min(2, Math.max(0, Number(params.get('level') ?? 0)));

const input = createInput();
bindInput(input, canvas);

const world = createWorld(seed, startLevel);
try {
  world.best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  world.best = 0;
}

// Test hook: the screenshot harness and the play-test drive the real game
// through this object (state reads + synthetic key state), never by editing
// the simulation. It ships in the game because it is also how a reviewer
// can poke at the running game from the console.
window.__game = { world, input, seed };

const START_BUTTON = { x: 780, y: 350, w: 300, h: 56 };
const AGAIN_BUTTON = { x: 490, y: 420, w: 300, h: 56 };
const ESCAPED_BUTTON = { x: 490, y: 470, w: 300, h: 56 };

function saveBest() {
  if (world.score > world.best) {
    world.best = world.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(world.best));
    } catch {
      // private mode or no storage: best score is session-only
    }
  }
}

function handleEvents(events) {
  for (const e of events) {
    if (e === 'pickup') playSound('pickup');
    else if (e === 'golden') playSound('golden');
    else if (e === 'gobble') playSound('gobble');
    else if (e === 'spotted') playSound('spotted');
    else if (e === 'hurt') playSound('hurt');
    else if (e === 'caught') playSound('caught');
    else if (e === 'gateopen') playSound('gateopen');
    else if (e === 'levelclear') playSound('levelclear');
    else if (e === 'escaped') { playSound('escaped'); saveBest(); }
    else if (e === 'gameover') { playSound('gameover'); saveBest(); }
  }
}

function restart() {
  const fresh = createWorld(seed, 0);
  fresh.best = world.best;
  Object.assign(world, fresh);
  startRun(world);
}

function phaseKeys() {
  if (input.pressedKeys.has('KeyM')) toggleMute();
  if (input.pressedKeys.has('KeyR') && world.phase !== 'title') restart();

  if (world.phase === 'title') {
    if (
      input.pressedKeys.has('Space') ||
      input.pressedKeys.has('Enter') ||
      clickedIn(input, START_BUTTON)
    ) {
      unlockAudio();
      // the Space that starts the game must not also fire a gobble lure
      input.gobble = false;
      if (startLevel > 0) {
        // a ?level= start jumps straight into that level's run
        world.phase = 'playing';
        showBanner(world, world.level.name, world.level.sub, 2.4);
      } else {
        startRun(world);
      }
    }
  } else if (world.phase === 'playing') {
    if (input.pressedKeys.has('KeyP')) world.phase = 'paused';
  } else if (world.phase === 'paused') {
    if (input.pressedKeys.has('KeyP')) world.phase = 'playing';
  } else if (world.phase === 'gameover') {
    if (
      input.pressedKeys.has('Space') ||
      input.pressedKeys.has('Enter') ||
      clickedIn(input, AGAIN_BUTTON)
    ) {
      input.gobble = false;
      restart();
    }
  } else if (world.phase === 'escaped') {
    if (
      input.pressedKeys.has('Space') ||
      input.pressedKeys.has('Enter') ||
      clickedIn(input, ESCAPED_BUTTON)
    ) {
      input.gobble = false;
      restart();
    }
  }
}

let last = performance.now();
let accumulator = 0;

function frame(nowMs) {
  const now = nowMs / 1000;
  let elapsed = (nowMs - last) / 1000;
  last = nowMs;
  if (elapsed > 0.25) elapsed = 0.25;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    phaseKeys();
    const events = stepWorld(world, input, STEP);
    handleEvents(events);
    endStepInput(input);
    accumulator -= STEP;
  }
  drawWorld(ctx, world, now);
  // live region for screen readers (and for the play-test to read state)
  const status = document.getElementById('status');
  if (status) {
    const phase = world.phase;
    status.textContent =
      phase === 'playing'
        ? `Playing. Score ${world.score}, level ${world.levelIndex + 1}, golden ${world.goldenGot} of 3, lives ${world.lives}.`
        : phase === 'title'
          ? 'Title screen. Press Space to start.'
          : phase === 'paused'
            ? 'Paused.'
            : phase === 'gameover'
              ? `Caught. Score ${world.score}. Press R to play again.`
              : `Escaped. Score ${world.score}. Press R to play again.`;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
