// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. Warm
// Thanksgiving sunset, three zones (farmyard, cornfield, forest), a big
// hand-drawn turkey and a chasing farmer, all Canvas 2D shapes — no images.
import { BUTTONS, FIELD, FONT, LIVES, PALETTE } from './config.js';
import {
  KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_HAY, KIND_KNIFE_FALL,
  KIND_KNIFE_THROW, KIND_MUD, KIND_OVEN, KIND_SEED, ZONE_NAMES, zoneOf,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WON = 'won';

const GROUND = FIELD.groundY;

function mulberry(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = size + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight || ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function ellipse(x, y, rx, ry) {
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function rr(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
    context.fill();
  }

  // ---- background -------------------------------------------------------
  function drawSky(state) {
    const zone = state.zone;
    const grad = context.createLinearGradient(0, 0, 0, GROUND);
    grad.addColorStop(0, PALETTE.skyTop[zone]);
    grad.addColorStop(0.55, PALETTE.skyMid[zone]);
    grad.addColorStop(1, PALETTE.skyLow[zone]);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, GROUND + 2);
    // Low sun with glow.
    const sunX = 1020; const sunY = 150;
    const glow = context.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 243, 196, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 210, 120, 0.45)');
    glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
    context.fillStyle = glow;
    context.fillRect(sunX - 200, sunY - 200, 400, 400);
    context.fillStyle = PALETTE.sun;
    context.beginPath(); context.arc(sunX, sunY, 52, 0, Math.PI * 2); context.fill();
    // Clouds, drifting with parallax.
    context.fillStyle = 'rgba(255, 240, 210, 0.85)';
    for (let i = 0; i < 6; i += 1) {
      const cx = (((i * 397 - state.scroll * 0.12) % 1500) + 1500) % 1500 - 110;
      const cy = 56 + (i % 3) * 62;
      ellipse(cx, cy, 62, 18); ellipse(cx + 44, cy + 6, 48, 15); ellipse(cx - 46, cy + 7, 42, 13);
    }
    // Birds.
    context.strokeStyle = 'rgba(60, 30, 10, 0.7)';
    context.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const bx = (((i * 311 + state.elapsed * 26) % 1400) + 1400) % 1400 - 60;
      const by = 90 + i * 38;
      const flap = Math.sin(state.elapsed * 6 + i * 2) * 5;
      context.beginPath();
      context.moveTo(bx - 12, by + flap); context.quadraticCurveTo(bx, by - 6, bx, by);
      context.quadraticCurveTo(bx, by - 6, bx + 12, by + flap);
      context.stroke();
    }
  }

  function drawFarmhouse(x, baseY, state) {
    // Red barn with white trim, a farmhouse, a silo — farmyard backdrop.
    context.fillStyle = '#8a2f24';
    context.fillRect(x, baseY - 150, 190, 150);
    context.fillStyle = '#6b2118';
    context.beginPath();
    context.moveTo(x - 12, baseY - 150); context.lineTo(x + 95, baseY - 205); context.lineTo(x + 202, baseY - 150);
    context.closePath(); context.fill();
    context.fillStyle = '#fff6e0';
    context.fillRect(x + 78, baseY - 84, 36, 84);
    context.fillRect(x + 22, baseY - 128, 34, 30);
    context.fillRect(x + 134, baseY - 128, 34, 30);
    context.strokeStyle = '#fff6e0'; context.lineWidth = 4;
    context.beginPath(); context.moveTo(x + 95, baseY - 150); context.lineTo(x + 95, baseY - 205); context.stroke();
    // Silo.
    context.fillStyle = '#b8c0c8';
    rr(x + 218, baseY - 190, 56, 190, 26);
    context.fillStyle = '#8a939c';
    context.beginPath(); context.arc(x + 246, baseY - 190, 28, Math.PI, 0); context.fill();
    // Farmhouse.
    context.fillStyle = '#f2e3c2';
    context.fillRect(x + 320, baseY - 110, 150, 110);
    context.fillStyle = '#7a3b22';
    context.beginPath();
    context.moveTo(x + 310, baseY - 110); context.lineTo(x + 395, baseY - 158); context.lineTo(x + 480, baseY - 110);
    context.closePath(); context.fill();
    context.fillStyle = '#3a2a18';
    context.fillRect(x + 382, baseY - 58, 26, 58);
    context.fillStyle = '#ffd94c';
    context.fillRect(x + 336, baseY - 92, 24, 24);
    context.fillRect(x + 430, baseY - 92, 24, 24);
    // Chimney smoke.
    context.fillStyle = 'rgba(255, 250, 235, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const sy = baseY - 170 - ((state.elapsed * 22 + i * 26) % 78);
      ellipse(x + 452 + Math.sin(state.elapsed + i) * 6, sy, 10 + i * 3, 8 + i * 2);
    }
  }

  function drawCornfield(state) {
    // Tall corn rows at the back, a scarecrow mid-field.
    for (let layer = 0; layer < 2; layer += 1) {
      const par = layer === 0 ? 0.3 : 0.55;
      const baseY = GROUND - 6 - layer * 26;
      for (let i = 0; i < 26; i += 1) {
        const sx = (((i * 97 - state.scroll * par) % 1400) + 1400) % 1400 - 60;
        const h = 120 + ((i * 37) % 70) - layer * 18;
        context.strokeStyle = layer === 0 ? '#5d7a2e' : '#7a9a3f';
        context.lineWidth = 5;
        context.beginPath(); context.moveTo(sx, baseY); context.lineTo(sx + 6, baseY - h); context.stroke();
        context.fillStyle = layer === 0 ? '#4a6b24' : '#8aab4a';
        context.beginPath(); context.moveTo(sx + 6, baseY - h + 26); context.lineTo(sx - 16, baseY - h + 62); context.lineTo(sx + 4, baseY - h + 44); context.closePath(); context.fill();
        context.beginPath(); context.moveTo(sx + 6, baseY - h + 30); context.lineTo(sx + 28, baseY - h + 66); context.lineTo(sx + 8, baseY - h + 48); context.closePath(); context.fill();
        if (i % 4 === 0) { context.fillStyle = '#f2c94c'; ellipse(sx + 10, baseY - h + 52, 5, 9); }
      }
    }
    // Scarecrow.
    const sc = (((2 * 397 - state.scroll * 0.45) % 1500) + 1500) % 1500 - 110;
    context.strokeStyle = '#5a3a1e'; context.lineWidth = 6;
    context.beginPath(); context.moveTo(sc, GROUND - 130); context.lineTo(sc, GROUND); context.stroke();
    context.beginPath(); context.moveTo(sc - 42, GROUND - 104); context.lineTo(sc + 42, GROUND - 104); context.stroke();
    context.fillStyle = '#3b5a8a';
    context.beginPath(); context.moveTo(sc - 42, GROUND - 104); context.lineTo(sc + 42, GROUND - 104); context.lineTo(sc + 30, GROUND - 52); context.lineTo(sc - 30, GROUND - 52); context.closePath(); context.fill();
    context.fillStyle = '#e8c85a';
    context.beginPath(); context.arc(sc, GROUND - 132, 16, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#c9a13b';
    context.beginPath(); context.moveTo(sc - 26, GROUND - 140); context.lineTo(sc + 26, GROUND - 140); context.lineTo(sc, GROUND - 158); context.closePath(); context.fill();
  }

  function drawForest(state) {
    // Pine layers, deep green, with drifting autumn leaves.
    for (let layer = 0; layer < 2; layer += 1) {
      const par = layer === 0 ? 0.25 : 0.5;
      for (let i = 0; i < 14; i += 1) {
        const tx = (((i * 173 - state.scroll * par) % 1500) + 1500) % 1500 - 80;
        const th = 190 + ((i * 53) % 90) - layer * 30;
        const tw = 64 - layer * 12;
        context.fillStyle = layer === 0 ? '#24402a' : '#2e5230';
        context.fillRect(tx - 5, GROUND - 30, 10, 30);
        context.beginPath();
        context.moveTo(tx - tw, GROUND - 24); context.lineTo(tx, GROUND - th); context.lineTo(tx + tw, GROUND - 24);
        context.closePath(); context.fill();
        context.beginPath();
        context.moveTo(tx - tw * 0.75, GROUND - th * 0.55); context.lineTo(tx, GROUND - th * 1.08); context.lineTo(tx + tw * 0.75, GROUND - th * 0.55);
        context.closePath(); context.fill();
      }
    }
    // Falling leaves, deterministic from elapsed time.
    const leafRand = mulberry(99);
    const leafX = []; const leafY = []; const leafS = [];
    for (let i = 0; i < 22; i += 1) { leafX.push(leafRand() * 1280); leafY.push(leafRand() * 560); leafS.push(26 + leafRand() * 30); }
    for (let i = 0; i < 22; i += 1) {
      const ly = (leafY[i] + state.elapsed * leafS[i]) % 580;
      const lx = (leafX[i] + Math.sin(state.elapsed * 1.4 + i) * 26 + 1280) % 1280;
      context.fillStyle = i % 3 === 0 ? '#e8a33c' : i % 3 === 1 ? '#c94f32' : '#d2691e';
      context.save();
      context.translate(lx, ly); context.rotate(state.elapsed * 0.8 + i);
      context.fillRect(-4, -3, 8, 6);
      context.restore();
    }
  }

  function drawGround(state) {
    const zone = state.zone;
    context.fillStyle = PALETTE.groundTop[zone];
    context.fillRect(0, GROUND, FIELD.width, 16);
    const grad = context.createLinearGradient(0, GROUND + 16, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.ground[zone]);
    grad.addColorStop(1, PALETTE.dirt[zone]);
    context.fillStyle = grad;
    context.fillRect(0, GROUND + 16, FIELD.width, FIELD.height - GROUND - 16);
    // Path stones and grass tufts, scrolling with the world.
    for (let i = 0; i < 40; i += 1) {
      const gx = (((i * 211 - state.scroll) % 1400) + 1400) % 1400 - 60;
      if (i % 3 === 0) {
        context.fillStyle = 'rgba(0,0,0,0.18)';
        ellipse(gx, GROUND + 52 + (i % 5) * 12, 14, 5);
      } else {
        context.strokeStyle = 'rgba(20,40,10,0.55)';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(gx, GROUND + 2); context.lineTo(gx - 4, GROUND - 10); context.moveTo(gx + 5, GROUND + 2); context.lineTo(gx + 8, GROUND - 9);
        context.stroke();
      }
    }
    // Fence posts along the field edge in the farmyard.
    if (zone === 0) {
      context.fillStyle = '#6b4a26';
      for (let i = 0; i < 9; i += 1) {
        const fx = (((i * 173 - state.scroll * 0.9) % 1400) + 1400) % 1400 - 60;
        context.fillRect(fx, GROUND - 34, 8, 34);
      }
      context.fillStyle = '#7a5230';
      context.fillRect(0, GROUND - 30, FIELD.width, 6);
      context.fillRect(0, GROUND - 16, FIELD.width, 5);
    }
  }

  // ---- characters -------------------------------------------------------
  function drawTurkey(player) {
    const cx = player.x + 48;
    const base = player.y + player.height;
    const phase = player.runPhase;
    const airborne = !player.onGround;
    const sliding = player.sliding > 0;
    const legSwing = airborne ? 0.5 : Math.sin(phase) * 0.9;
    const blink = player.invulnerable > 0 && Math.floor(player.invulnerable * 10) % 2 === 0;
    if (blink) return;
    context.save();
    context.translate(cx, base);
    if (sliding) context.scale(1.25, 0.62);
    // Tail fan behind (left), five feathers with eye spots.
    for (let i = -2; i <= 2; i += 1) {
      const ang = -Math.PI / 2 + i * 0.42;
      const len = 62 - Math.abs(i) * 7;
      const tx = Math.cos(ang) * len;
      const ty = Math.sin(ang) * len * 0.9 - 18;
      context.strokeStyle = PALETTE.tail[i + 2];
      context.lineWidth = 15;
      context.lineCap = 'round';
      context.beginPath(); context.moveTo(-6, -22); context.lineTo(tx, ty); context.stroke();
      context.fillStyle = '#2e5230';
      ellipse(tx, ty, 7, 9);
      context.fillStyle = '#e8a33c';
      ellipse(tx, ty, 3.5, 5);
    }
    // Legs.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 6;
    context.lineCap = 'round';
    const hipY = -16;
    context.beginPath();
    context.moveTo(-8, hipY); context.lineTo(-8 + legSwing * 22, -2); context.stroke();
    context.beginPath();
    context.moveTo(8, hipY); context.lineTo(8 - legSwing * 22, -2); context.stroke();
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    ellipse(0, -34, 42, 32);
    context.fillStyle = PALETTE.turkeyDark;
    ellipse(-6, -22, 30, 18);
    // Wing, raised when airborne.
    const wingLift = airborne ? -0.9 : Math.sin(phase * 2) * 0.12;
    context.save();
    context.translate(-4, -38); context.rotate(wingLift);
    context.fillStyle = '#6b3d20';
    ellipse(-6, 0, 26, 15);
    context.fillStyle = '#a0522d';
    ellipse(-8, -2, 20, 10);
    context.restore();
    // Neck and head (right, forward).
    context.fillStyle = PALETTE.turkeyBody;
    context.fillRect(26, -78, 14, 46);
    context.fillStyle = PALETTE.head;
    context.beginPath(); context.arc(34, -84, 15, 0, Math.PI * 2); context.fill();
    // Beak.
    context.fillStyle = PALETTE.beak;
    context.beginPath(); context.moveTo(46, -88); context.lineTo(62, -82); context.lineTo(46, -78); context.closePath(); context.fill();
    // Wattle.
    context.fillStyle = PALETTE.wattle;
    ellipse(40, -70, 5, 9);
    // Eye.
    context.fillStyle = '#1a1a1a';
    context.beginPath(); context.arc(38, -88, 3, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath(); context.arc(39, -89, 1.2, 0, Math.PI * 2); context.fill();
    // Snood.
    context.strokeStyle = PALETTE.wattle;
    context.lineWidth = 3;
    context.beginPath(); context.moveTo(34, -96); context.lineTo(38, -88); context.stroke();
    context.restore();
  }

  function drawFarmer(state) {
    const player = state.player;
    // The farmer's drawn gap is compressed so he stays in frame even when
    // the real gap is at its widest — the chase should always be visible.
    const fx = player.x - state.farmer.gap * 0.72 + 20;
    if (fx < -140) return;
    const base = GROUND;
    const phase = state.farmer.runPhase;
    const swing = Math.sin(phase) * 0.9;
    const urgent = state.farmer.gap < 110;
    context.save();
    context.translate(fx, base);
    // Legs (overalls).
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 11;
    context.lineCap = 'round';
    context.beginPath(); context.moveTo(-6, -52); context.lineTo(-6 + swing * 24, -2); context.stroke();
    context.beginPath(); context.moveTo(6, -52); context.lineTo(6 - swing * 24, -2); context.stroke();
    // Body: red shirt, blue overalls.
    context.fillStyle = PALETTE.farmerShirt;
    rr(-22, -104, 44, 56, 10);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(-20, -72, 40, 26);
    context.fillRect(-20, -72, 8, 26);
    context.fillRect(12, -72, 8, 26);
    // Arms: one pumping, one holding the pitchfork.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 9;
    context.beginPath(); context.moveTo(-18, -96); context.lineTo(-30 - swing * 10, -70); context.stroke();
    // Pitchfork.
    context.strokeStyle = '#8a939c';
    context.lineWidth = 4;
    context.save();
    context.translate(28, -60); context.rotate(0.5 + swing * 0.06);
    context.beginPath(); context.moveTo(0, 0); context.lineTo(0, -92); context.stroke();
    context.lineWidth = 3;
    for (const px of [-10, 0, 10]) {
      context.beginPath(); context.moveTo(px, -92); context.lineTo(px, -112); context.stroke();
    }
    context.restore();
    // Head and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath(); context.arc(2, -118, 16, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath(); context.arc(2, -128, 13, Math.PI, 0); context.fill();
    context.fillRect(-24, -132, 52, 6);
    // Angry eyes and moustache.
    context.strokeStyle = '#1a1a1a';
    context.lineWidth = 2.5;
    context.beginPath(); context.moveTo(8, -124); context.lineTo(16, -121); context.stroke();
    context.fillStyle = '#5a3a1e';
    context.fillRect(6, -110, 16, 4);
    if (urgent) {
      text('!', 34, -148, 34, '#ff5a3c', 'center', 'bold');
      context.fillStyle = '#7ac7e8';
      ellipse(-14, -140, 4, 6);
    }
    context.restore();
  }

  // ---- entities ---------------------------------------------------------
  function drawKnife(e) {
    context.save();
    context.translate(e.x + e.width / 2, e.y + e.height / 2);
    if (e.kind === KIND_KNIFE_THROW) context.rotate(e.spin);
    else context.rotate(Math.sin(e.spin) * 0.12);
    // Handle up, blade down for falling knives; thrown knives fly point-first.
    context.fillStyle = PALETTE.handle;
    rr(-5, -e.height / 2, 10, e.height * 0.34, 3);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-7, -e.height * 0.16);
    context.lineTo(7, -e.height * 0.16);
    context.lineTo(0, e.height / 2);
    context.closePath(); context.fill();
    context.strokeStyle = PALETTE.knifeEdge;
    context.lineWidth = 2;
    context.beginPath(); context.moveTo(0, e.height / 2); context.lineTo(-7, -e.height * 0.16); context.stroke();
    context.restore();
    // Glint.
    context.fillStyle = 'rgba(255,255,255,0.85)';
    ellipse(e.x + e.width * 0.3, e.y + e.height * 0.55, 2.5, 2.5);
  }

  function drawEntity(e, state) {
    if (!e.active) return;
    if (e.kind === KIND_FENCE) {
      context.fillStyle = '#6b4a26';
      context.fillRect(e.x, e.y, 8, e.height);
      context.fillRect(e.x + e.width - 8, e.y, 8, e.height);
      context.fillStyle = '#8a5f33';
      context.fillRect(e.x - 4, e.y + 12, e.width + 8, 9);
      context.fillRect(e.x - 4, e.y + 38, e.width + 8, 9);
    } else if (e.kind === KIND_HAY) {
      context.fillStyle = '#d9a83c';
      context.beginPath(); context.arc(e.x + e.width / 2, e.y + e.height / 2, e.height / 2, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#a67c2e';
      context.lineWidth = 3;
      context.beginPath(); context.arc(e.x + e.width / 2, e.y + e.height / 2, e.height / 2 - 7, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.arc(e.x + e.width / 2, e.y + e.height / 2, e.height / 2 - 15, 0, Math.PI * 2); context.stroke();
    } else if (e.kind === KIND_OVEN) {
      // The dreaded oven: black iron, glowing door, chimney, fire light.
      const glow = context.createRadialGradient(e.x + e.width / 2, e.y + e.height / 2, 8, e.x + e.width / 2, e.y + e.height / 2, 110);
      glow.addColorStop(0, 'rgba(255, 122, 26, 0.5)');
      glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
      context.fillStyle = glow;
      context.fillRect(e.x - 60, e.y - 60, e.width + 120, e.height + 120);
      context.fillStyle = PALETTE.oven;
      rr(e.x, e.y, e.width, e.height, 8);
      context.fillStyle = '#22252c';
      context.fillRect(e.x + 8, e.y - 26, 16, 30);
      context.fillStyle = PALETTE.ovenGlow;
      rr(e.x + 18, e.y + 30, e.width - 36, 34, 6);
      context.fillStyle = '#ffd94c';
      const flick = Math.sin(state.elapsed * 11 + e.x) * 4;
      ellipse(e.x + e.width / 2, e.y + 47, 12 + flick, 8);
      context.fillStyle = '#fff6e0';
      context.fillRect(e.x + 10, e.y + 8, e.width - 20, 5);
      context.fillStyle = '#c9ced6';
      context.beginPath(); context.arc(e.x + e.width / 2, e.y + 14, 4, 0, Math.PI * 2); context.fill();
      text('OVEN', e.x + e.width / 2, e.y - 34, 15, '#ffd94c', 'center', 'bold');
    } else if (e.kind === KIND_MUD) {
      context.fillStyle = '#5a3a1e';
      ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, e.height / 2 + 4);
      context.fillStyle = '#7a5230';
      ellipse(e.x + e.width / 2 - 12, e.y + e.height / 2, e.width / 4, 4);
      context.fillStyle = 'rgba(255,255,255,0.25)';
      ellipse(e.x + e.width / 2 + 18, e.y + e.height / 2 - 2, 16, 3);
      text('MUD', e.x + e.width / 2, e.y - 8, 13, '#e8cfa0', 'center', 'bold');
    } else if (e.kind === KIND_KNIFE_FALL || e.kind === KIND_KNIFE_THROW) {
      drawKnife(e);
    } else if (e.kind === KIND_CORN) {
      context.fillStyle = '#3f6b2f';
      context.beginPath(); context.moveTo(e.x + 4, e.y + 26); context.lineTo(e.x - 6, e.y + 44); context.lineTo(e.x + 10, e.y + 40); context.closePath(); context.fill();
      context.fillStyle = PALETTE.corn;
      ellipse(e.x + e.width / 2, e.y + e.height / 2, 9, 13);
      context.fillStyle = '#c9a13b';
      for (let i = -1; i <= 1; i += 1) context.fillRect(e.x + 12 + i * 5, e.y + 6, 2, 18);
    } else if (e.kind === KIND_SEED) {
      context.fillStyle = PALETTE.seed;
      ellipse(e.x + 8, e.y + 16, 7, 10);
      ellipse(e.x + 18, e.y + 10, 7, 10);
      context.fillStyle = '#d9a05a';
      ellipse(e.x + 13, e.y + 20, 7, 10);
    } else if (e.kind === KIND_FEATHER) {
      const bob = Math.sin(state.elapsed * 4 + e.x) * 5;
      context.save();
      context.translate(e.x + e.width / 2, e.y + e.height / 2 + bob);
      context.rotate(-0.5);
      const fg = context.createRadialGradient(0, 0, 2, 0, 0, 26);
      fg.addColorStop(0, 'rgba(255, 217, 76, 0.9)');
      fg.addColorStop(1, 'rgba(255, 217, 76, 0)');
      context.fillStyle = fg;
      context.fillRect(-26, -26, 52, 52);
      context.fillStyle = PALETTE.feather;
      ellipse(0, 0, 8, 16);
      context.strokeStyle = '#b5762e';
      context.lineWidth = 2;
      context.beginPath(); context.moveTo(0, -18); context.lineTo(0, 16); context.stroke();
      context.restore();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  // ---- HUD ---------------------------------------------------------------
  function drawHeart(x, y, filled) {
    context.fillStyle = filled ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
    context.beginPath();
    context.moveTo(x, y + 8);
    context.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 6);
    context.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
    context.fill();
  }

  function drawHud(state, best) {
    context.fillStyle = PALETTE.hudBg;
    rr(12, 10, 1256, 64, 12);
    context.textBaseline = 'top';
    text('SCORE ' + state.score, 28, 22, 26, PALETTE.text, 'left', 'bold');
    text('BEST ' + Math.max(best, state.score), 28, 50, 14, PALETTE.muted, 'left');
    // Distance + progress bar.
    const dist = Math.floor(state.distance);
    text('DISTANCE  ' + dist + ' m / 1000 m', 330, 22, 22, PALETTE.text, 'left', 'bold');
    context.fillStyle = 'rgba(255,255,255,0.25)';
    rr(330, 52, 300, 10, 5);
    context.fillStyle = '#ffd94c';
    rr(330, 52, Math.max(6, 300 * Math.min(1, state.distance / 1000)), 10, 5);
    text(ZONE_NAMES[state.zone] + '  ·  LEVEL ' + state.level, 660, 22, 22, PALETTE.text, 'left', 'bold');
    text(state.boost > 0 ? 'FEATHER RUSH!' : 'ESCAPE THE FARM!', 660, 50, 14, state.boost > 0 ? '#ffd94c' : PALETTE.muted, 'left');
    // Lives.
    text('LIVES', 1000, 22, 20, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < LIVES; i += 1) drawHeart(1018 + i * 30, 54, i < state.lives);
    // Farmer danger bar.
    const danger = 1 - state.farmer.gap / 330;
    text('FARMER', 1120, 22, 20, danger > 0.75 ? '#ff8a7a' : PALETTE.text, 'left', 'bold');
    context.fillStyle = 'rgba(255,255,255,0.25)';
    rr(1120, 50, 130, 12, 6);
    context.fillStyle = danger > 0.75 ? PALETTE.danger : danger > 0.45 ? '#ff9d45' : PALETTE.safe;
    rr(1120, 50, Math.max(6, 130 * danger), 12, 6);
    context.textBaseline = 'alphabetic';
  }

  // ---- panels ------------------------------------------------------------
  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    rr(x, y, width, height, 16);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x + 2, y + 2, width - 4, height - 4);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 46, accent || PALETTE.text, 'center', 'bold');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 132 + i * 36, 21, PALETTE.muted, 'center');
    }
    if (prompt) text(prompt, FIELD.width / 2, y + height - 34, 22, '#ffd94c', 'center', 'bold');
  }

  function drawTitle(state, best, bestDist, showHowto) {
    drawPanel('GOBBLE DASH', [
      'Thanksgiving morning. The oven is hot, the knife is out —',
      'and YOU are the turkey. Run 1000 m to the forest and freedom!',
      'Best score ' + best + '   ·   Best distance ' + Math.floor(bestDist) + ' m',
      '← → move   ·   Space jump   ·   ↓ slide   ·   P pause',
    ], '', '#ffd94c');
    // Buttons, below the panel, with opaque fills so the field behind
    // them never shows through the text.
    const start = BUTTONS.start;
    const howto = BUTTONS.howto;
    context.fillStyle = '#c94f32';
    rr(start.x, start.y, start.w, start.h, 14);
    context.strokeStyle = '#ffd94c'; context.lineWidth = 3;
    context.strokeRect(start.x + 2, start.y + 2, start.w - 4, start.h - 4);
    text('▶  START THE ESCAPE', FIELD.width / 2, start.y + 48, 30, '#fff6e0', 'center', 'bold');
    context.fillStyle = '#4a2c14';
    rr(howto.x, howto.y, howto.w, howto.h, 12);
    context.strokeStyle = '#e8cfa0'; context.lineWidth = 2;
    context.strokeRect(howto.x + 2, howto.y + 2, howto.w - 4, howto.h - 4);
    text('HOW TO PLAY', FIELD.width / 2, howto.y + 37, 22, PALETTE.text, 'center', 'bold');
    if (showHowto) {
      drawPanel('HOW TO PLAY', [
        'Jump fences, hay bales and the glowing oven.',
        'Slide under nothing — slide to duck thrown knives.',
        'Mud slows you down and lets the farmer close in.',
        'Corn +10 · Pumpkin seeds +25 · Golden feather +50 & speed!',
        '3 hits and the farmer grabs you. Reach 1000 m to escape.',
      ], 'Click START or press Space', '#ffd94c');
    }
  }

  /** Paint one frame: background, field, characters, HUD or a panel. */
  function draw(state, screen, best, bestDist, showHowto, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    if (state.zone === 0) drawFarmhouse(((-state.scroll * 0.35) % 1600 + 1600) % 1600 - 700, GROUND, state);
    else if (state.zone === 1) drawCornfield(state);
    else drawForest(state);
    drawGround(state);
    for (const e of state.entities) drawEntity(e, state);
    drawFarmer(state);
    drawTurkey(state.player);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best, bestDist, showHowto);
      return;
    }
    drawHud(state, best);
    if (muted) text('MUTED', FIELD.width - 28, FIELD.height - 18, 16, PALETTE.muted, 'right');
    text('Space jump · S slide · P pause', 28, FIELD.height - 18, 15, 'rgba(255,246,224,0.75)', 'left');
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits. The oven stays hot.'], 'Press P to keep running', '#ffd94c');
    } else if (screen === SCREEN_OVER) {
      drawPanel('CAUGHT!', [
        'The farmer grabs you by the tail feathers…',
        'Score ' + state.score + '   ·   Distance ' + Math.floor(state.distance) + ' m',
        'Best score ' + Math.max(best, state.score) + '   ·   Best distance ' + Math.floor(Math.max(bestDist, state.distance)) + ' m',
        'Thanksgiving dinner it is. Unless you run again.',
      ], 'Press Space or click to run again', '#ff8a7a');
    } else if (screen === SCREEN_WON) {
      drawPanel('ESCAPED!', [
        '1000 m! You burst through the pines as the farmer gives up.',
        'Score ' + state.score + '   ·   Distance ' + Math.floor(state.distance) + ' m',
        'Best score ' + Math.max(best, state.score) + '   ·   Best distance ' + Math.floor(Math.max(bestDist, state.distance)) + ' m',
        'Free at last — happy Thanksgiving, turkey!',
      ], 'Press Space or click to run again', '#7ac74f');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
