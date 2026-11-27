// Gobble Dash — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there.
// Screens: title, play, paused, caught (over) and escaped (won).
//
// ?seed=N fixes the spawn pattern. ?shot=start|play|chase|escape (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_DIST_KEY, BEST_KEY, BUTTONS, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_WIN } from './world.js';
import {
  ACTION_CONFIRM, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART,
  ACTION_SLIDE, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest(key) {
  try {
    return Number.parseFloat(window.localStorage.getItem(key) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function inButton(click, button) {
  if (click === null) return false;
  const x = (click.x / click.w) * 1280;
  const y = (click.y / click.h) * 720;
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, scene.bestDist, false, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let showHowto = false;
  let best = readBest(BEST_KEY);
  let bestDist = readBest(BEST_DIST_KEY);
  let accumulator = 0;
  let last = performance.now();
  let muted = false;
  // Jump/slide edges captured once per frame, consumed by the next step.
  let pressed = { jump: false, slide: false };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    pressed = { jump: false, slide: false };
    screen = SCREEN_PLAY;
    showHowto = false;
    audio.unlock();
    audio.gobble();
    announce('Run! The farmer is behind you. Reach 1000 m to escape.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WON : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(BEST_KEY, best);
    }
    if (world.state.distance > bestDist) {
      bestDist = world.state.distance;
      saveBest(BEST_DIST_KEY, bestDist);
    }
    announce(won
      ? `Escaped! Score ${world.state.score}. Best ${best}.`
      : `Caught. Score ${world.state.score}. Best ${best}.`);
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { move: 0, jump: false, slide: false }, true);
      return;
    }
    const wasGrounded = world.state.player.onGround;
    const events = world.step(STEP, { move: input.direction(), jump: pressed.jump, slide: pressed.slide }, false);
    pressed = { jump: false, slide: false };
    if (events & EVENT_WIN) { audio.fanfare(); endGame(true); }
    else if (events & EVENT_OVER) { audio.hit(); endGame(false); }
    else if (events & EVENT_HIT) {
      audio.hit(); audio.shout();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    } else if (events & EVENT_PICKUP) audio.pickup();
    if (wasGrounded && !world.state.player.onGround) audio.jump();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      if (click !== null) {
        if (inButton(click, BUTTONS.start)) { audio.click(); startGame(); }
        else if (inButton(click, BUTTONS.howto)) { audio.click(); showHowto = !showHowto; }
      } else if (actions & (ACTION_CONFIRM | ACTION_JUMP)) startGame();
    } else if (screen === SCREEN_OVER || screen === SCREEN_WON) {
      if (actions & (ACTION_CONFIRM | ACTION_JUMP | ACTION_RESTART) || click !== null) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (actions & ACTION_RESTART) startGame();
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_JUMP)) { screen = SCREEN_PLAY; announce('Playing.'); }
      else if (actions & ACTION_RESTART) startGame();
    }
    if (actions & ACTION_JUMP) pressed.jump = true;
    if (actions & ACTION_SLIDE) pressed.slide = true;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, bestDist, showHowto, muted);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click Start to run from the farmer.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
