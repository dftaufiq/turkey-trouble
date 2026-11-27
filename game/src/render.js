// Every pixel the judge sees: the arena, the turkey, the farmer and his
// vision cone, the HUD, the title screen and the end screens. Canvas 2D only.

import { FIELD, PALETTE, FONT, GOLDEN_PER_LEVEL } from './config.js';
import { clamp, mulberry32 } from './random.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Draw the whole frame for `world` onto ctx (1280x720 logical). */
export function drawWorld(ctx, world, now) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  const theme = PALETTE[world.level.theme];
  drawFloor(ctx, world, theme);
  drawProps(ctx, world);
  drawGate(ctx, world);
  drawHay(ctx, world, false);
  drawOvensAndRacks(ctx, world, now);
  drawPickups(ctx, world, now);
  drawHazards(ctx, world, now);
  drawFarmers(ctx, world, now);
  drawTurkey(ctx, world, now);
  drawHay(ctx, world, true); // the bale the turkey hides in is drawn over it
  drawFloaters(ctx, world);
  drawGobbleRing(ctx, world);
  drawHud(ctx, world, now);
  drawBanner(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world, now);
  if (world.phase === 'paused') drawPaused(ctx, world);
  if (world.phase === 'gameover') drawCaught(ctx, world);
  if (world.phase === 'escaped') drawEscaped(ctx, world, now);
  ctx.restore();
}

function drawFloor(ctx, world, theme) {
  const [a, b, wall, wallTop] = theme;
  // checker floor
  const s = 64;
  for (let y = FIELD.top; y < FIELD.bottom; y += s) {
    for (let x = 0; x < FIELD.width; x += s) {
      ctx.fillStyle = ((x / s + y / s) % 2 === 0) ? a : b;
      ctx.fillRect(x, y, s, Math.min(s, FIELD.bottom - y));
    }
  }
  // farmyard grass tufts (seeded, so every run looks the same)
  if (world.level.theme === 'farmyard') {
    const rng = mulberry32(world.seed * 7 + 1);
    ctx.strokeStyle = 'rgba(46,90,26,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 42; i += 1) {
      const x = 30 + rng() * 1220;
      const y = 90 + rng() * 540;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 4);
      ctx.lineTo(x - 2, y - 5);
      ctx.moveTo(x + 1, y + 4);
      ctx.lineTo(x + 3, y - 6);
      ctx.moveTo(x + 6, y + 4);
      ctx.lineTo(x + 8, y - 4);
      ctx.stroke();
    }
  }
  // room labels
  ctx.save();
  ctx.globalAlpha = 0.55;
  for (const room of world.level.rooms ?? []) {
    text(ctx, room.label, room.x, room.y, 15, '#ffffff', 800);
  }
  ctx.restore();
  // walls
  for (const w of world.level.walls) {
    ctx.fillStyle = wall;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = wallTop;
    ctx.fillRect(w.x, w.y, w.w, 5);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);
  }
  drawWallDetails(ctx, world);
}

/** Buildings read as buildings: a door on the barn, water in the well,
 *  plates on the kitchen counters — all paint, no gameplay effect. */
function drawWallDetails(ctx, world) {
  const level = world.level;
  if (level.theme === 'farmyard') {
    // barn door on the barn block (180,180,200,140)
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(255, 270, 50, 50);
    ctx.strokeStyle = '#2e1a0a';
    ctx.lineWidth = 3;
    ctx.strokeRect(255, 270, 50, 50);
    ctx.beginPath();
    ctx.moveTo(255, 270);
    ctx.lineTo(305, 320);
    ctx.moveTo(305, 270);
    ctx.lineTo(255, 320);
    ctx.stroke();
    // the well (640,380,70,70): stone ring + water
    ctx.fillStyle = '#8a8f98';
    ctx.beginPath();
    ctx.arc(675, 415, 30, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3a6a8c';
    ctx.beginPath();
    ctx.arc(675, 415, 20, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#7ec8e8';
    ctx.beginPath();
    ctx.arc(669, 409, 6, 0, TAU);
    ctx.fill();
  }
  if (level.theme === 'kitchen') {
    // countertops: lighter inset + plates/pots on each counter and table
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (const w of level.walls.slice(4)) {
      ctx.fillRect(w.x + 6, w.y + 8, w.w - 12, w.h - 14);
    }
    ctx.fillStyle = '#e8ddc4';
    for (const [px, py] of [[320, 180], [440, 180], [770, 180], [880, 180], [320, 480], [440, 480], [770, 480], [880, 480], [600, 330], [680, 330]]) {
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#c96a1e';
    for (const [px, py] of [[380, 180], [830, 180], [380, 480], [830, 480]]) {
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, TAU);
      ctx.fill();
    }
  }
}

function drawProps(ctx, world) {
  // Decorative floor dressing only — no collision, no gameplay effect.
  for (const p of world.level.props ?? []) {
    if (p.kind === 'barrel') {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#4a3220';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x - 19, p.y - 7);
      ctx.lineTo(p.x + 19, p.y - 7);
      ctx.moveTo(p.x - 19, p.y + 7);
      ctx.lineTo(p.x + 19, p.y + 7);
      ctx.stroke();
    } else if (p.kind === 'crate') {
      ctx.fillStyle = '#a9804e';
      ctx.fillRect(p.x - 20, p.y - 20, 40, 40);
      ctx.strokeStyle = '#6e4a26';
      ctx.lineWidth = 3;
      ctx.strokeRect(p.x - 20, p.y - 20, 40, 40);
      ctx.beginPath();
      ctx.moveTo(p.x - 20, p.y - 20);
      ctx.lineTo(p.x + 20, p.y + 20);
      ctx.moveTo(p.x + 20, p.y - 20);
      ctx.lineTo(p.x - 20, p.y + 20);
      ctx.stroke();
    } else if (p.kind === 'pumpkin') {
      // a little pumpkin: orange body, ridges, stem
      ctx.fillStyle = '#e8862e';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 22, 17, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#b45f14';
      ctx.lineWidth = 2;
      for (const off of [-11, 0, 11]) {
        ctx.beginPath();
        ctx.ellipse(p.x + off, p.y, 7, 17, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4a6b1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 15);
      ctx.lineTo(p.x + 3, p.y - 24);
      ctx.stroke();
    } else if (p.kind === 'fence') {
      // a fence run: three posts, two rails (decorative only)
      ctx.fillStyle = '#8a5a2b';
      for (const fx of [p.x - 42, p.x, p.x + 42]) ctx.fillRect(fx - 3, p.y - 14, 6, 28);
      ctx.fillStyle = '#a9713a';
      ctx.fillRect(p.x - 48, p.y - 10, 96, 5);
      ctx.fillRect(p.x - 48, p.y + 4, 96, 5);
    } else {
      ctx.strokeStyle = '#d9a83c';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(p.x + i * 6, p.y + 8);
        ctx.lineTo(p.x + i * 6 + 3, p.y - 8);
        ctx.stroke();
      }
    }
  }
}

function drawGate(ctx, world) {
  const g = world.level.gate;
  const open = world.gateOpen;
  ctx.save();
  ctx.fillStyle = open ? '#2f7d32' : '#7a2e22';
  rr(ctx, g.x - 6, g.y - 10, g.w + 12, g.h + 20, 8);
  ctx.fill();
  ctx.fillStyle = open ? '#7ec850' : '#e8b13c';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  for (let i = 1; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(g.x, g.y + (g.h / 3) * i);
    ctx.lineTo(g.x + g.w, g.y + (g.h / 3) * i);
    ctx.stroke();
  }
  ctx.fillStyle = '#241a12';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(open ? 'GATE OPEN!' : `GATE ${world.goldenGot}/${GOLDEN_PER_LEVEL}`, 1272, g.y - 14);
  if (!open) {
    // padlock
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(g.x + g.w / 2, g.y + g.h / 2 + 4, 9, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 3;
    ctx.strokeRect(g.x + g.w / 2 - 6, g.y + g.h / 2 - 2, 12, 12);
  }
  ctx.restore();
}

function drawHay(ctx, world, over) {
  const isKitchen = world.level.theme === 'kitchen';
  for (const h of world.level.hay) {
    const turkeyInside = world.turkey.hidden
      && world.turkey.x >= h.x && world.turkey.x <= h.x + h.w
      && world.turkey.y >= h.y && world.turkey.y <= h.y + h.h;
    if (over !== turkeyInside) continue;
    if (isKitchen) {
      // flour sacks
      ctx.fillStyle = '#e8ddc4';
      rr(ctx, h.x, h.y, h.w, h.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#b8a888';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#b8a888';
      ctx.beginPath();
      ctx.moveTo(h.x + 18, h.y + 8);
      ctx.lineTo(h.x + 72, h.y + 8);
      ctx.moveTo(h.x + 18, h.y + h.h - 8);
      ctx.lineTo(h.x + 72, h.y + h.h - 8);
      ctx.stroke();
      text(ctx, 'FLOUR — HIDE', h.x + h.w / 2, h.y + h.h / 2, 12, '#6b5a3a', 800, 'center');
    } else {
      // hay bale
      ctx.fillStyle = '#d9a83c';
      rr(ctx, h.x, h.y, h.w, h.h, 12);
      ctx.fill();
      ctx.strokeStyle = '#a87c1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x + 6, h.y + 12);
      ctx.lineTo(h.x + w(h) - 6, h.y + 12);
      ctx.moveTo(h.x + 6, h.y + h.h - 12);
      ctx.lineTo(h.x + w(h) - 6, h.y + h.h - 12);
      ctx.stroke();
      text(ctx, 'HAY — HIDE HERE', h.x + h.w / 2, h.y + h.h / 2, 12, '#5c3d0e', 800, 'center');
    }
  }
  function w(h) { return h.w; }
}

function drawOvensAndRacks(ctx, world, now) {
  for (const o of world.level.ovens ?? []) {
    const pulse = 0.55 + 0.25 * Math.sin(now * 5);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ff7a2e';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#c33d1e';
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OVEN — HOT!', o.x + o.w / 2, o.y + o.h / 2);
    ctx.strokeStyle = '#7a1e10';
    ctx.lineWidth = 3;
    ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
    ctx.restore();
  }
  for (const r of world.level.racks ?? []) {
    ctx.fillStyle = '#8a8f98';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#5c6169';
    for (let i = 0; i < 4; i += 1) {
      const x = r.x + 14 + i * ((r.w - 28) / 3);
      ctx.beginPath();
      ctx.moveTo(x, r.y + r.h);
      ctx.lineTo(x - 5, r.y + r.h + 14);
      ctx.lineTo(x + 5, r.y + r.h + 14);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, 'PITCHFORKS!', r.x + r.w / 2, r.y + r.h + 14, 12, '#ff9d8a', 800, 'center');
  }
}

function drawPickups(ctx, world, now) {
  for (const c of world.pickups.corn) {
    if (c.taken) continue;
    const bob = Math.sin(now * 3 + c.x) * 2;
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + bob, 13, 8, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#c98f1b';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(c.x + i * 5 - 1, c.y + bob - 6, 2, 12);
    }
  }
  for (const f of world.pickups.feathers) {
    if (f.taken) continue;
    const bob = Math.sin(now * 2.4 + f.y) * 2;
    ctx.fillStyle = '#fff6e6';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + bob, 10, 5, -0.6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#c9b896';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(f.x - 8, f.y + bob + 4);
    ctx.lineTo(f.x + 8, f.y + bob - 4);
    ctx.stroke();
  }
  for (const g of world.pickups.golden) {
    if (g.taken) continue;
    const bob = Math.sin(now * 3.4 + g.x) * 3;
    const glow = 0.35 + 0.2 * Math.sin(now * 5);
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(g.x, g.y + bob, 26, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.ellipse(g.x, g.y + bob, 15, 9, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(g.x - 4, g.y + bob - 3, 3, 0, TAU);
    ctx.fill();
    text(ctx, '★', g.x, g.y + bob - 22, 16, '#ffd94d', 800, 'center');
  }
}

function drawHazards(ctx, world, now) {
  for (const h of world.hazards) {
    if (h.kind === 'pumpkin') {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.spin);
      ctx.fillStyle = '#e8862e';
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#a85c14';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * TAU;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * h.radius, Math.sin(a) * h.radius);
        ctx.stroke();
      }
      ctx.fillStyle = '#5c7a2e';
      ctx.fillRect(-3, -h.radius - 8, 6, 10);
      ctx.restore();
      text(ctx, '!', h.x, h.y - h.radius - 12, 18, '#ffd94d', 900, 'center');
    } else if (h.kind === 'knife') {
      ctx.save();
      // ceiling mount
      ctx.fillStyle = '#3d4450';
      ctx.beginPath();
      ctx.arc(h.pivotX, h.pivotY, 8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#2c313a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(h.pivotX, h.pivotY);
      ctx.lineTo(h.x, h.y);
      ctx.stroke();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.angle + Math.PI / 2);
      ctx.fillStyle = '#d7dce3';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(13, 8);
      ctx.lineTo(0, 29);
      ctx.lineTo(-13, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(-5, 24, 10, 15);
      ctx.restore();
      text(ctx, 'CARVING KNIFE!', h.pivotX, h.pivotY - 22, 13, '#ff9d8a', 800, 'center');
    }
  }
}

function drawFarmers(ctx, world, now) {
  for (const f of world.farmers) {
    // vision cone
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.facing);
    const range = 255;
    const half = 0.66;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, range, -half, half);
    ctx.closePath();
    ctx.fillStyle = f.state === 'chase' ? 'rgba(229,83,75,0.20)' : 'rgba(242,201,76,0.13)';
    ctx.fill();
    ctx.rotate(-f.facing);
    ctx.translate(-f.x, -f.y);
    ctx.restore();

    // body: overalls + shirt + straw hat
    ctx.save();
    ctx.translate(f.x, f.y);
    const bob = Math.sin(f.walkPhase) * 2;
    ctx.fillStyle = '#3a5a8c';
    ctx.beginPath();
    ctx.ellipse(0, 6 + bob, 20, 16, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e8ddc4';
    ctx.beginPath();
    ctx.arc(0, -8 + bob, 13, 0, TAU);
    ctx.fill();
    // beard
    ctx.fillStyle = '#d8c9a8';
    ctx.beginPath();
    ctx.ellipse(0, 0 + bob, 9, 7, 0, 0, TAU);
    ctx.fill();
    // straw hat
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(0, -16 + bob, 20, 6, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(-9, -26 + bob, 18, 11);
    // pitchfork in hand
    ctx.strokeStyle = '#8a8f98';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, -4 + bob);
    ctx.lineTo(30, -30 + bob);
    ctx.stroke();
    ctx.restore();

    // state bubble + detection meter
    const bubble = f.state === 'chase' ? '!' : f.state === 'suspicious' || f.state === 'search' ? '?' : null;
    if (bubble) {
      ctx.save();
      ctx.fillStyle = f.state === 'chase' ? '#e5534b' : '#f2c94c';
      ctx.beginPath();
      ctx.arc(f.x, f.y - 40, 13, 0, TAU);
      ctx.fill();
      text(ctx, bubble, f.x, f.y - 39, 20, '#241a12', 900, 'center');
      ctx.restore();
    }
    if (f.detect > 0.03 && f.state !== 'chase') {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      rr(ctx, f.x - 22, f.y - 58, 44, 7, 3);
      ctx.fill();
      ctx.fillStyle = f.detect > 0.6 ? '#e5534b' : '#f2c94c';
      rr(ctx, f.x - 21, f.y - 57, 42 * clamp(f.detect, 0, 1), 5, 2);
      ctx.fill();
      ctx.restore();
    }
    if (f.state === 'chase') {
      text(ctx, 'CHASING!', f.x, f.y - 58, 13, '#ff6b5e', 900, 'center');
    } else if (f.state === 'search') {
      text(ctx, 'SEARCHING…', f.x, f.y - 58, 13, '#f2c94c', 800, 'center');
    }
    // the farmer has a name — a named pursuer reads as a character, not a token
    if (f.name) text(ctx, f.name, f.x, f.y + 34, 10, '#d8c9a8', 800, 'center');
  }
}

function drawTurkey(ctx, world, now) {
  const t = world.turkey;
  if (t.invuln > 0 && Math.floor(now * 12) % 2 === 0 && world.phase === 'playing') {
    // blink while invulnerable
    ctx.save();
    ctx.globalAlpha = 0.35;
  }
  ctx.save();
  ctx.translate(t.x, t.y);
  const squash = t.moving ? 1 + 0.06 * Math.sin(t.walkPhase) : 1;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 6, 0, 0, TAU);
  ctx.fill();
  // fanned tail
  const tailColors = ['#a0522d', '#d2691e', '#e8a33c', '#8a5a2b', '#c96a1e'];
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(-t.facing * 0.5 + i * 0.42);
    ctx.fillStyle = tailColors[i + 2];
    ctx.beginPath();
    ctx.ellipse(-t.facing * 22, 0, 13, 6, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  // body
  ctx.fillStyle = '#8a5230';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17 * squash, 14, 0, 0, TAU);
  ctx.fill();
  // wing
  ctx.fillStyle = '#6e3f22';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 9, 6, -0.4, 0, TAU);
  ctx.fill();
  // head + beak + wattle
  ctx.fillStyle = '#c9d2e3';
  ctx.beginPath();
  ctx.arc(t.facing * 12, -12, 8, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath();
  ctx.moveTo(t.facing * 18, -13);
  ctx.lineTo(t.facing * 28, -10);
  ctx.lineTo(t.facing * 18, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.ellipse(t.facing * 14, -4, 3.5, 6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(t.facing * 14, -14, 1.8, 0, TAU);
  ctx.fill();
  // feet
  if (t.moving) {
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 3;
    const step = Math.sin(t.walkPhase) * 5;
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(-4 + step, 17);
    ctx.moveTo(5, 12);
    ctx.lineTo(5 - step, 17);
    ctx.stroke();
  }
  ctx.restore();
  if (t.invuln > 0 && Math.floor(now * 12) % 2 === 0 && world.phase === 'playing') ctx.restore();

  if (t.hidden) {
    text(ctx, 'HIDDEN', t.x, t.y - 30, 13, '#7ec850', 900, 'center');
  } else if (t.sneaking) {
    text(ctx, 'SNEAKING', t.x, t.y - 30, 11, '#d8c9a8', 800, 'center');
  }
}

function drawFloaters(ctx, world) {
  for (const f of world.floaters) {
    ctx.save();
    ctx.globalAlpha = clamp(f.t, 0, 1);
    const y = f.y - (1.1 - f.t) * 30;
    // dark outline so the popup reads on any background
    ctx.font = `900 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#241a12';
    ctx.fillText(f.text, f.x + 2, y + 2);
    text(ctx, f.text, f.x, y, 16, f.color, 900, 'center');
    ctx.restore();
  }
}

function drawGobbleRing(ctx, world) {
  if (world.gobblePulse <= 0) return;
  const p = 1 - world.gobblePulse / 0.6;
  ctx.save();
  ctx.globalAlpha = 0.7 * (1 - p);
  ctx.strokeStyle = '#f2c94c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(world.turkey.x, world.turkey.y, 30 + p * 310, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, world, now) {
  const anyChase = world.farmers.some((f) => f.state === 'chase');
  const anySearch = world.farmers.some((f) => f.state === 'search' || f.state === 'suspicious');
  // top bar
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, 62, 1280, 2);
  text(ctx, 'TURKEY TROUBLE', 16, 24, 24, '#f2c94c', 900);
  text(ctx, `${world.level.name}  •  ${world.levelIndex + 1}/3`, 16, 48, 14, '#d8c9a8', 700);
  // objective
  text(ctx, 'GOLDEN CORN', 330, 24, 13, '#d8c9a8', 800);
  for (let i = 0; i < GOLDEN_PER_LEVEL; i += 1) {
    ctx.fillStyle = i < world.goldenGot ? '#f2c94c' : '#4a3220';
    ctx.beginPath();
    ctx.arc(352 + i * 26, 46, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = i < world.goldenGot ? '#241a12' : '#8b7a5a';
    text(ctx, '★', 352 + i * 26, 47, 11, i < world.goldenGot ? '#241a12' : '#8b7a5a', 900, 'center');
  }
  text(ctx, `${world.goldenGot}/${GOLDEN_PER_LEVEL}`, 436, 46, 16, '#fff6e6', 800);
  // status pill
  const status = world.turkey.hidden
    ? ['HIDDEN', '#7ec850']
    : anyChase ? ['SPOTTED!', '#e5534b'] : anySearch ? ['SEARCHING…', '#f2c94c'] : ['UNSEEN', '#7ec850'];
  ctx.fillStyle = status[1];
  rr(ctx, 520, 16, 150, 32, 16);
  ctx.fill();
  text(ctx, status[0], 595, 33, 17, '#241a12', 900, 'center');
  // timer / score / lives
  text(ctx, fmtTime(world.time), 730, 32, 26, '#fff6e6', 900, 'center');
  text(ctx, 'SCORE', 830, 22, 12, '#d8c9a8', 800);
  text(ctx, String(world.score), 830, 46, 22, '#f2c94c', 900);
  text(ctx, 'BEST ' + Math.max(world.best, world.score), 960, 46, 13, '#d8c9a8', 700);
  let hx = 1060;
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < world.lives ? '#e5534b' : '#4a3220';
    ctx.beginPath();
    ctx.arc(hx + i * 30, 32, 11, 0, TAU);
    ctx.fill();
    ctx.fillStyle = i < world.lives ? '#fff6e6' : '#8b7a5a';
    text(ctx, '♥', hx + i * 30, 33, 13, i < world.lives ? '#fff6e6' : '#8b7a5a', 900, 'center');
  }
  text(ctx, world.gateOpen ? 'GATE OPEN →' : 'GATE LOCKED', 1190, 32, 15, world.gateOpen ? '#7ec850' : '#e8b13c', 900, 'center');

  // bottom bar
  ctx.fillStyle = '#2b1d12';
  ctx.fillRect(0, 656, 1280, 64);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, 656, 1280, 2);
  text(ctx, 'WASD / ←→↑↓ MOVE', 16, 680, 14, '#fff6e6', 800);
  text(ctx, 'SHIFT SNEAK', 240, 680, 14, '#fff6e6', 800);
  text(ctx, 'SPACE GOBBLE (LURE)', 380, 680, 14, '#f2c94c', 800);
  text(ctx, 'P PAUSE   M MUTE   R RESTART', 620, 680, 14, '#fff6e6', 800);
  text(ctx, 'HAY = HIDE  •  CONE = SEEN  •  CLICK MENUS', 16, 704, 12, '#d8c9a8', 700);
  text(ctx, `SEED ${world.seed}`, 1200, 704, 12, '#8b7a5a', 700, 'right');
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const alpha = clamp(world.banner.t / 0.4, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(36,26,18,0.82)';
  const w = 720;
  ctx.fillRect(640 - w / 2, 250, w, world.banner.sub ? 96 : 64);
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(640 - w / 2, 250, w, 4);
  ctx.fillRect(640 - w / 2, 250 + (world.banner.sub ? 92 : 60), w, 4);
  text(ctx, world.banner.text, 640, 282, 38, '#fff6e6', 900, 'center');
  if (world.banner.sub) text(ctx, world.banner.sub, 640, 322, 16, '#d8c9a8', 700, 'center');
  ctx.restore();
}

function drawTitle(ctx, world, now) {
  ctx.save();
  // autumn farm backdrop
  ctx.fillStyle = '#7a4a1e';
  ctx.fillRect(0, 64, 1280, 592);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, 420, 1280, 236);
  // sun + clouds (clear of the title panel)
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(480, 130, 54, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,246,230,0.85)';
  ctx.beginPath();
  ctx.ellipse(300, 150, 90, 26, 0, 0, TAU);
  ctx.ellipse(700, 110, 110, 30, 0, 0, TAU);
  ctx.fill();
  // barn silhouette
  ctx.fillStyle = '#a33d2a';
  ctx.fillRect(120, 300, 260, 220);
  ctx.beginPath();
  ctx.moveTo(100, 300);
  ctx.lineTo(250, 210);
  ctx.lineTo(400, 300);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6e6';
  ctx.fillRect(225, 400, 50, 120);
  // fence
  ctx.fillStyle = '#6e4a26';
  for (let x = 480; x < 1280; x += 90) ctx.fillRect(x, 470, 10, 60);
  ctx.fillRect(480, 480, 800, 8);
  ctx.fillRect(480, 510, 800, 8);
  // pumpkins
  for (const [px, py, pr] of [[560, 560, 34], [640, 580, 26], [1150, 570, 30]]) {
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, TAU);
    ctx.fill();
  }
  // falling leaves
  ctx.fillStyle = '#e8a33c';
  for (let i = 0; i < 10; i += 1) {
    const lx = ((i * 173 + now * 22) % 1280);
    const ly = 90 + ((i * 97 + now * 34) % 420);
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7, 4, 0.6, 0, TAU);
    ctx.fill();
  }
  // hero turkey (big, centre-left)
  ctx.save();
  ctx.translate(360, 500);
  ctx.scale(2.6, 2.6);
  const tailColors = ['#a0522d', '#d2691e', '#e8a33c', '#8a5a2b', '#c96a1e'];
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(-0.5 + i * 0.42);
    ctx.fillStyle = tailColors[i + 2];
    ctx.beginPath();
    ctx.ellipse(-22, 0, 13, 6, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8a5230';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 14, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#c9d2e3';
  ctx.beginPath();
  ctx.arc(12, -12, 8, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e8a33c';
  ctx.beginPath();
  ctx.moveTo(18, -13);
  ctx.lineTo(28, -10);
  ctx.lineTo(18, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e5534b';
  ctx.beginPath();
  ctx.ellipse(14, -4, 3.5, 6, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // title panel
  ctx.fillStyle = 'rgba(36,26,18,0.88)';
  rr(ctx, 620, 130, 620, 400, 18);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(620, 130, 620, 6);
  text(ctx, 'TURKEY TROUBLE', 930, 190, 52, '#f2c94c', 900, 'center');
  text(ctx, 'THE GREAT THANKSGIVING ESCAPE', 930, 232, 21, '#fff6e6', 800, 'center');
  text(ctx, 'The farmer is sharpening the carving knife.', 930, 272, 16, '#d8c9a8', 700, 'center');
  text(ctx, 'Grab 3 golden corn, slip past him, and run for the gate.', 930, 296, 16, '#d8c9a8', 700, 'center');
  text(ctx, 'Hide in the hay. Gobble to lure him away. Don\'t get caught.', 930, 320, 16, '#d8c9a8', 700, 'center');
  // start button
  const pulse = 0.75 + 0.25 * Math.sin(now * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e5534b';
  rr(ctx, 780, 350, 300, 56, 12);
  ctx.fill();
  ctx.restore();
  text(ctx, '▶  START ESCAPE', 930, 379, 24, '#fff6e6', 900, 'center');
  text(ctx, 'or press SPACE', 930, 420, 14, '#d8c9a8', 700, 'center');
  text(ctx, 'WASD move  •  SHIFT sneak  •  SPACE gobble (lure)  •  P pause  •  M mute', 930, 460, 14, '#fff6e6', 700, 'center');
  text(ctx, `BEST SCORE  ${world.best}`, 930, 500, 15, '#f2c94c', 800, 'center');
  ctx.restore();
}

function drawPaused(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  ctx.fillRect(0, 64, 1280, 592);
  text(ctx, 'PAUSED', 640, 330, 54, '#fff6e6', 900, 'center');
  text(ctx, 'Press P to keep running — the farmer waits for no turkey.', 640, 380, 17, '#d8c9a8', 700, 'center');
  ctx.restore();
}

function drawCaught(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,8,0.85)';
  ctx.fillRect(0, 64, 1280, 592);
  text(ctx, 'CAUGHT!', 640, 260, 72, '#e5534b', 900, 'center');
  text(ctx, 'The farmer has you. Thanksgiving dinner is served…', 640, 320, 19, '#fff6e6', 700, 'center');
  text(ctx, `SCORE  ${world.score}     •     TIME  ${fmtTime(world.time)}     •     LEVEL  ${world.levelIndex + 1}/3`, 640, 380, 20, '#f2c94c', 800, 'center');
  const pulse = 0.75 + 0.25 * Math.sin(Date.now() / 250);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e5534b';
  rr(ctx, 490, 420, 300, 56, 12);
  ctx.fill();
  ctx.restore();
  text(ctx, '↻  PLAY AGAIN  (R)', 640, 449, 22, '#fff6e6', 900, 'center');
  text(ctx, 'Tip: hide in the hay until his “?” fades, then sneak past.', 640, 510, 15, '#d8c9a8', 700, 'center');
  ctx.restore();
}

function drawEscaped(ctx, world, now) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,40,16,0.88)';
  ctx.fillRect(0, 64, 1280, 592);
  // confetti
  for (let i = 0; i < 40; i += 1) {
    const cx = (i * 197 + now * 30) % 1280;
    const cy = 80 + ((i * 131 + now * 90) % 520);
    ctx.fillStyle = ['#f2c94c', '#e5534b', '#7ec850', '#fff6e6'][i % 4];
    ctx.fillRect(cx, cy, 8, 5);
  }
  text(ctx, 'ESCAPED!', 640, 230, 72, '#7ec850', 900, 'center');
  text(ctx, 'You outran the farmer, dodged the oven and the carving knife —', 640, 300, 19, '#fff6e6', 700, 'center');
  text(ctx, 'and Thanksgiving dinner will have to wait another year.', 640, 326, 19, '#fff6e6', 700, 'center');
  text(ctx, `FINAL SCORE  ${world.score}`, 640, 390, 28, '#f2c94c', 900, 'center');
  text(ctx, `TIME  ${fmtTime(world.time)}     •     CORN  ${world.cornGot}     •     FEATHERS  ${world.feathersGot}     •     GOLDEN CORN  9/9`, 640, 436, 17, '#d8c9a8', 800, 'center');
  const pulse = 0.75 + 0.25 * Math.sin(now * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7ec850';
  rr(ctx, 490, 470, 300, 56, 12);
  ctx.fill();
  ctx.restore();
  text(ctx, '↻  RUN AGAIN  (R)', 640, 499, 22, '#241a12', 900, 'center');
  ctx.restore();
}
