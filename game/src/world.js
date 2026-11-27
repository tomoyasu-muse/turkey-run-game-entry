// Gobble Dash rules and state, with no drawing and no browser in it:
// the turkey, the chasing farmer, obstacles, pickups and particles.
// step() advances one fixed step and returns what happened as bit flags,
// so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, LIVES, LEVEL, OBSTACLE, PICKUP,
  PLAYER, POOL_SIZE, PX_PER_METRE,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_OVEN = 2;
export const KIND_MUD = 3;
export const KIND_KNIFE_FALL = 4;
export const KIND_KNIFE_THROW = 5;
export const KIND_CORN = 6;
export const KIND_SEED = 7;
export const KIND_FEATHER = 8;

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_LEVEL = 16;

/** Zone index from distance: 0 farmyard, 1 cornfield, 2 forest. */
export function zoneOf(distance) {
  if (distance < 333) return 0;
  if (distance < 666) return 1;
  return 2;
}

export const ZONE_NAMES = ['FARMYARD', 'CORNFIELD', 'FOREST'];

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, vy: 0,
    width: PLAYER.width, height: PLAYER.height,
    onGround: true, sliding: 0, invulnerable: 0, runPhase: 0,
  };
  const farmer = { gap: FARMER.gapStart, runPhase: 0 };
  const entities = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    entities.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, vx: 0, vy: 0, spin: 0 });
  }
  const particles = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#ffffff' });
  }
  const state = {
    player, farmer, entities, particles,
    score: 0, bonus: 0, lives: LIVES, level: 1, zone: 0,
    elapsed: 0, distance: 0, scroll: 0, speed: PLAYER.runSpeed,
    boost: 0, slow: false,
    obstacleTimer: 1.2, knifeTimer: 3.0, pickupTimer: 0.9,
    dustTimer: 0, won: false, over: false, lastHit: null,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0; player.onGround = true; player.sliding = 0;
    player.invulnerable = 0; player.runPhase = 0;
    farmer.gap = FARMER.gapStart; farmer.runPhase = 0;
    for (const e of entities) e.active = false;
    for (const p of particles) p.active = false;
    state.score = 0; state.bonus = 0; state.lives = LIVES; state.level = 1; state.zone = 0;
    state.elapsed = 0; state.distance = 0; state.scroll = 0;
    state.speed = PLAYER.runSpeed; state.boost = 0; state.slow = false;
    state.obstacleTimer = 1.2; state.knifeTimer = 3.0; state.pickupTimer = 0.9;
    state.dustTimer = 0; state.won = false; state.over = false; state.lastHit = null;
  }

  function freeEntity() {
    for (let index = 0; index < entities.length; index += 1) {
      if (!entities[index].active) return entities[index];
    }
    return null;
  }

  function freeParticle() {
    for (let index = 0; index < particles.length; index += 1) {
      if (!particles[index].active) return particles[index];
    }
    return null;
  }

  function burst(x, y, color, count, spread, up) {
    for (let index = 0; index < count; index += 1) {
      const p = freeParticle();
      if (p === null) return;
      p.active = true; p.x = x; p.y = y;
      p.vx = (random() - 0.5) * spread; p.vy = -random() * up;
      p.maxLife = 0.5 + random() * 0.5; p.life = p.maxLife;
      p.size = 3 + random() * 5; p.color = color;
    }
  }

  function spawnX() {
    return FIELD.width + 60 + random() * 240;
  }

  function spawnObstacle() {
    const e = freeEntity();
    if (e === null) return;
    const roll = random();
    const zone = state.zone;
    let kind = KIND_FENCE;
    if (roll < 0.3) kind = KIND_FENCE;
    else if (roll < 0.55) kind = KIND_HAY;
    else if (roll < 0.72) kind = KIND_OVEN;
    else if (zone === 0) kind = roll < 0.86 ? KIND_FENCE : KIND_HAY;
    else kind = KIND_MUD;
    e.active = true; e.kind = kind; e.vx = 0; e.vy = 0; e.spin = 0;
    e.x = spawnX();
    if (kind === KIND_FENCE) { e.width = 44; e.height = 74; }
    else if (kind === KIND_HAY) { e.width = 76; e.height = 58; }
    else if (kind === KIND_OVEN) { e.width = 96; e.height = 84; }
    else { e.width = 120; e.height = 16; }
    e.y = FIELD.groundY - e.height;
  }

  function spawnKnifeFall() {
    const e = freeEntity();
    if (e === null) return;
    e.active = true; e.kind = KIND_KNIFE_FALL;
    e.width = 26; e.height = 58;
    e.x = Math.min(FIELD.width - 40, Math.max(player.x + 180, player.x + 180 + random() * 420));
    e.y = -e.height;
    e.vx = (random() - 0.5) * 40;
    e.vy = 430 + state.level * 30 + random() * 70;
    e.spin = 0;
  }

  function spawnKnifeThrow() {
    const e = freeEntity();
    if (e === null) return;
    e.active = true; e.kind = KIND_KNIFE_THROW;
    e.width = 44; e.height = 14;
    e.x = player.x - farmer.gap + 40;
    e.y = FIELD.groundY - 150;
    e.vx = 380 + state.level * 20;
    e.vy = -260 - random() * 120;
    e.spin = 0;
  }

  function spawnPickup() {
    const e = freeEntity();
    if (e === null) return;
    const roll = random();
    e.active = true;
    e.vx = 0; e.vy = 0; e.spin = 0;
    e.x = spawnX();
    if (roll < 0.55) {
      e.kind = KIND_CORN; e.width = 30; e.height = 30;
      e.y = FIELD.groundY - 34;
    } else if (roll < 0.88) {
      e.kind = KIND_SEED; e.width = 26; e.height = 26;
      e.y = FIELD.groundY - 190 - random() * 60;
    } else {
      e.kind = KIND_FEATHER; e.width = 34; e.height = 34;
      e.y = FIELD.groundY - 260 - random() * 60;
    }
  }

  function playerBox() {
    if (player.sliding > 0) {
      return { x: player.x + 14, y: FIELD.groundY - 56, width: 72, height: 56 };
    }
    return { x: player.x + 18, y: player.y + 12, width: 62, height: player.height - 18 };
  }

  function hitPlayer(events) {
    if (player.invulnerable > 0) return events;
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    farmer.gap = Math.max(FARMER.catchGap + 60, farmer.gap - FARMER.hitLoss);
    burst(player.x + 48, player.y + 40, '#ffffff', 14, 320, 260);
    burst(player.x + 48, player.y + 40, '#a0522d', 10, 260, 220);
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.lives = 0;
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `input` is {move:-1|0|1, jump:bool (edge), slide:bool (edge)}.
   * With `harmless` set (the title screen's backdrop) the turkey runs on its
   * own, things scroll past, and nothing can hurt it or score.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    const level = Math.min(LEVEL.max, 1 + Math.floor(state.distance / LEVEL.metresPerLevel));
    if (level !== state.level) {
      state.level = level;
      events |= EVENT_LEVEL;
    }
    state.zone = zoneOf(state.distance);

    const baseSpeed = PLAYER.runSpeed + (state.level - 1) * 20;
    if (state.boost > 0) state.boost = Math.max(0, state.boost - dt);
    let speed = baseSpeed + (state.boost > 0 ? 110 : 0);
    if (harmless) speed = 170;

    // Player movement.
    if (harmless) {
      // Title backdrop: run in place, hop over anything close. Parked left
      // of the title panel so the turkey and farmer stay visible.
      player.x = 200;
      let near = false;
      for (const e of entities) {
        if (e.active && (e.kind === KIND_FENCE || e.kind === KIND_HAY || e.kind === KIND_OVEN)
          && e.x - player.x < 190 && e.x > player.x) near = true;
      }
      if (near && player.onGround) { player.vy = -PLAYER.jumpVel; player.onGround = false; }
    } else {
      player.x = Math.min(PLAYER.maxX, Math.max(PLAYER.minX, player.x + input.move * PLAYER.moveSpeed * dt));
      if (input.jump && player.onGround) { player.vy = -PLAYER.jumpVel; player.onGround = false; }
      if (input.slide && player.onGround && player.sliding <= 0) player.sliding = PLAYER.slideTime;
    }
    if (player.sliding > 0) player.sliding = Math.max(0, player.sliding - dt);
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - PLAYER.height) {
        player.y = FIELD.groundY - PLAYER.height;
        player.vy = 0; player.onGround = true;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.runPhase += dt * (speed / 28);

    // World scroll and distance.
    state.slow = false;
    const pbox = playerBox();
    for (const e of entities) {
      if (e.active && e.kind === KIND_MUD && overlaps(pbox, e)) state.slow = true;
    }
    if (state.slow) speed *= 0.55;
    state.speed = speed;
    state.scroll += speed * dt;
    state.distance = state.scroll / PX_PER_METRE;
    if (!harmless) state.score = Math.floor(state.distance) + state.bonus;

    // The farmer: gains when the turkey dawdles, falls back when it feasts.
    if (!harmless) {
      farmer.gap += (FARMER.regen - FARMER.decay * (state.level - 1) * 0.7) * dt;
      if (state.slow) farmer.gap -= 34 * dt;
      if (state.boost > 0) farmer.gap += 26 * dt;
      farmer.gap = Math.min(FARMER.gapMax, Math.max(FARMER.gapMin, farmer.gap));
    }
    farmer.runPhase += dt * (speed / 26);

    // Dust puffs while running on the ground.
    state.dustTimer -= dt;
    if (state.dustTimer <= 0 && player.onGround && !harmless) {
      state.dustTimer = 0.12;
      const p = freeParticle();
      if (p !== null) {
        p.active = true; p.x = player.x + 8; p.y = FIELD.groundY - 4;
        p.vx = -60 - random() * 60; p.vy = -30 - random() * 40;
        p.maxLife = 0.5; p.life = 0.5; p.size = 5 + random() * 4; p.color = '#c9a86a';
      }
    }

    // Spawning. Ground obstacles keep a minimum gap so a jump over one
    // never lands the turkey on the next one.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      let crowded = false;
      for (const e of entities) {
        if (e.active && (e.kind === KIND_FENCE || e.kind === KIND_HAY || e.kind === KIND_OVEN)
          && e.x > FIELD.width - 430) crowded = true;
      }
      if (crowded) state.obstacleTimer = 0.25;
      else {
        spawnObstacle();
        const interval = Math.max(OBSTACLE.minInterval,
          OBSTACLE.spawnInterval * OBSTACLE.intervalScale ** (state.level - 1));
        state.obstacleTimer += interval + random() * 0.35;
      }
    }
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      if (random() < 0.55) spawnKnifeFall();
      else spawnKnifeThrow();
      const interval = Math.max(OBSTACLE.minKnifeInterval,
        OBSTACLE.knifeInterval * OBSTACLE.knifeIntervalScale ** (state.level - 1));
      state.knifeTimer += interval + random() * 0.6;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer += PICKUP.interval + random() * PICKUP.intervalJitter;
    }

    // Entities move and collide.
    for (let index = 0; index < entities.length; index += 1) {
      const e = entities[index];
      if (!e.active) continue;
      e.x -= speed * dt;
      if (e.kind === KIND_KNIFE_THROW) {
        e.x += e.vx * dt;
        e.vy += 1100 * dt;
        e.y += e.vy * dt;
        e.spin += dt * 14;
      } else if (e.kind === KIND_KNIFE_FALL) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.spin += dt * 9;
      }
      if (e.x + e.width < -80 || e.y > FIELD.groundY + 40) { e.active = false; continue; }
      if (harmless || state.over || state.won) continue;
      if (e.kind === KIND_MUD) continue;
      // Forgiving hitbox: obstacles and knives bite a few pixels inside
      // their drawn shape; pickups stay generous.
      const box = (e.kind === KIND_CORN || e.kind === KIND_SEED || e.kind === KIND_FEATHER)
        ? { x: e.x, y: e.y, width: e.width, height: e.height }
        : { x: e.x + 5, y: e.y + 5, width: e.width - 10, height: e.height - 6 };
      if (!overlaps(pbox, box)) continue;
      if (e.kind === KIND_CORN || e.kind === KIND_SEED || e.kind === KIND_FEATHER) {
        e.active = false;
        const points = e.kind === KIND_CORN ? PICKUP.cornPoints
          : e.kind === KIND_SEED ? PICKUP.seedPoints : PICKUP.featherPoints;
        state.bonus += points;
        farmer.gap = Math.min(FARMER.gapMax, farmer.gap + FARMER.pickupGain);
        if (e.kind === KIND_FEATHER) state.boost = 3;
        burst(e.x + e.width / 2, e.y + e.height / 2,
          e.kind === KIND_FEATHER ? '#ffd94c' : '#f2c94c', 8, 200, 200);
        events |= EVENT_PICKUP;
      } else if (player.invulnerable === 0) {
        e.active = false;
        state.lastHit = e.kind;
        events = hitPlayer(events);
        if (events & EVENT_OVER) break;
      }
    }

    // The farmer grabs the turkey when the gap closes.
    if (!harmless && !state.over && !state.won && farmer.gap <= FARMER.catchGap) {
      farmer.gap = 210;
      state.lastHit = 'farmer';
      events = hitPlayer(events);
    }

    // Particles.
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
    }

    // Escape!
    if (!harmless && !state.won && !state.over && state.distance >= ESCAPE_DISTANCE) {
      state.won = true;
      events |= EVENT_WIN;
    }
    return events;
  }

  reset();
  return { state, reset, step, burst };
}
