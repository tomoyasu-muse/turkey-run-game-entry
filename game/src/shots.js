// The screenshot scenes behind ?shot=start|play|chase|escape. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (jump the next fence, hay bale or oven,
// sidestep falling and thrown knives, chase the nearest corn), so the frame
// is what a short game really looks like and the same seed always gives the
// same frame. The chase scene's pilot is careless until one life is left,
// so the farmer is right on the turkey's tail; the escape scene's pilot
// plays well all the way to 1000 m.
import { FIELD, STEP } from './config.js';
import {
  EVENT_OVER, EVENT_WIN, KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE_FALL,
  KIND_KNIFE_THROW, KIND_OVEN, KIND_SEED,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';

/**
 * One autopilot decision. `skill` is 'good' (jump, dodge, collect) or
 * 'careless' (stand still and take the hits). Returns {move, jump, slide}
 * with jump/slide as edge flags for this step.
 */
export function autopilotInput(state, skill) {
  if (skill === 'careless') return { move: 0, jump: false, slide: false };
  const player = state.player;
  const centre = player.x + player.width / 2;
  let jump = false;
  let slide = false;
  let move = 0;

  // Knives first: one decision, from the nearest threat only — never let a
  // falling knife and a thrown knife pull the turkey opposite ways.
  let knifeMove = 0;
  let knifeClose = false;
  let fallingThreat = false;
  let nearestKnife = null;
  let nearestKnifeDist = Infinity;
  let nearestKnifeX = 0;
  for (const e of state.entities) {
    if (!e.active) continue;
    if (e.kind === KIND_KNIFE_FALL) {
      // Dodge the column where the knife will LAND, not where it is now:
      // it falls while the world scrolls left, so it lands far left of its
      // current position. But once it has fallen to the turkey's height,
      // its current column is what matters.
      const kx = e.x + e.width / 2;
      let dist;
      let useX = kx;
      if (e.y > player.y - 100) {
        dist = Math.abs(kx - centre);
      } else {
        const fallTime = Math.max(0, (FIELD.groundY - e.y) / Math.max(1, e.vy));
        const landX = e.x + (e.vx - state.speed) * fallTime + e.width / 2;
        dist = Math.abs(landX - centre);
        useX = landX;
      }
      if (e.y < player.y + 110 && dist < 100 && dist < nearestKnifeDist) {
        nearestKnife = e; nearestKnifeDist = dist; nearestKnifeX = useX;
      }
    } else if (e.kind === KIND_KNIFE_THROW) {
      const kx = e.x + e.width / 2;
      const ky = e.y + e.height / 2;
      if (kx > player.x - 40 && kx < player.x + 220 && ky > player.y + 10 && ky < FIELD.groundY - 10
        && Math.abs(kx - centre) < nearestKnifeDist) {
        nearestKnife = e; nearestKnifeDist = Math.abs(kx - centre); nearestKnifeX = kx;
      }
    }
  }
  if (nearestKnife !== null) {
    knifeMove = nearestKnifeX > centre ? -1 : 1;
    knifeClose = nearestKnifeDist < 90;
    fallingThreat = nearestKnife.kind === KIND_KNIFE_FALL && nearestKnife.y > player.y - 300;
    // Pinned at the left edge, stepping further left is impossible: hold
    // still and let the knife pass instead of jumping into it.
    if (player.x <= 130 && knifeMove === -1) knifeMove = 0;
  }
  if (knifeMove !== 0) {
    move = knifeMove;
    if (nearestKnife.kind === KIND_KNIFE_THROW && player.onGround && knifeClose) slide = true;
  }

  // Nearest ground obstacle ahead — but never jump up into a falling knife.
  let obstacle = null;
  for (const e of state.entities) {
    if (!e.active) continue;
    if (e.kind !== KIND_FENCE && e.kind !== KIND_HAY && e.kind !== KIND_OVEN) continue;
    if (e.x + e.width < player.x - 20 || e.x > player.x + 420) continue;
    if (obstacle === null || e.x < obstacle.x) obstacle = e;
  }
  // Jump late enough that the jump still has height left when the obstacle
  // finishes passing under the turkey; the trigger scales with the width.
  if (obstacle !== null && player.onGround && !fallingThreat
    && obstacle.x - (player.x + player.width) < 40 + obstacle.width * 0.55) jump = true;

  // Chase the nearest pickup when nothing urgent is happening — but stay
  // near the home position, where obstacles arrive with time to react.
  if (move === 0 && !jump && player.x < 480) {
    let pickup = null;
    for (const e of state.entities) {
      if (!e.active) continue;
      if (e.kind !== KIND_CORN && e.kind !== KIND_SEED) continue;
      if (e.x < player.x - 40 || e.x > player.x + 420) continue;
      if (pickup === null || e.x < pickup.x) pickup = e;
    }
    if (pickup !== null) {
      const target = pickup.x + pickup.width / 2;
      if (target > centre + 10) move = 1;
      else if (target < centre - 10) move = -1;
    }
  }
  if (move === 0 && !jump) {
    if (player.x > 360) move = -1;
    else if (player.x < 260) move = 1;
  }
  // Do not steer mid-air except to dodge a knife: a steady jump clears.
  if (!player.onGround && knifeMove === 0) move = 0;
  return { move, jump, slide };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { move: 0, jump: false, slide: false }, true);
    return { screen: SCREEN_TITLE, best: 1240, bestDist: 612 };
  }
  if (name === 'play') {
    for (let i = 0; i < 26 / STEP; i += 1) {
      const events = world.step(STEP, autopilotInput(world.state, 'good'), false);
      if (events & (EVENT_OVER | EVENT_WIN)) break;
    }
    return { screen: SCREEN_PLAY, best: 1240, bestDist: 612 };
  }
  if (name === 'chase') {
    // Careless until one life is left, then three seconds of good play.
    for (let i = 0; i < 90 / STEP; i += 1) {
      const events = world.step(STEP, autopilotInput(world.state, 'careless'), false);
      if (world.state.lives <= 1 || (events & EVENT_OVER)) break;
    }
    if (world.state.lives > 0) {
      for (let i = 0; i < 3 / STEP; i += 1) {
        world.step(STEP, autopilotInput(world.state, 'good'), false);
        if (world.state.lives <= 0) break;
      }
    }
    return { screen: world.state.lives <= 0 ? SCREEN_OVER : SCREEN_PLAY, best: 1240, bestDist: 612 };
  }
  if (name === 'escape') {
    for (let i = 0; i < 240 / STEP; i += 1) {
      const events = world.step(STEP, autopilotInput(world.state, 'good'), false);
      if (events & EVENT_WIN) return { screen: SCREEN_WON, best: world.state.score, bestDist: world.state.distance };
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_PLAY, best: 1240, bestDist: 612 };
  }
  for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { move: 0, jump: false, slide: false }, true);
  return { screen: SCREEN_TITLE, best: 1240, bestDist: 612 };
}
