// Level hazards: the rolling pumpkin (farmyard), the swinging carving knife
// (kitchen), the hot oven tiles (kitchen) and the pitchfork racks (barn).
// Pure logic — no DOM — so the debug harness can run them in Node.

import { PUMPKIN, KNIFE } from './config.js';
import { dist, pointInRect } from './random.js';

export function createHazards(level, rng) {
  const list = [];
  for (const h of level.hazards ?? []) {
    if (h.kind === 'pumpkin') {
      list.push({
        kind: 'pumpkin',
        y: h.y, minX: h.minX, maxX: h.maxX, speed: h.speed,
        x: h.minX + rng() * (h.maxX - h.minX),
        dir: rng() < 0.5 ? 1 : -1,
        radius: PUMPKIN.radius, spin: 0,
      });
    } else if (h.kind === 'knife') {
      list.push({
        kind: 'knife',
        pivotX: h.pivotX, pivotY: h.pivotY, arm: h.arm,
        swing: h.swing, period: h.period,
        t: rng() * h.period, radius: KNIFE.radius, x: h.pivotX, y: h.pivotY + h.arm,
      });
    }
  }
  return list;
}

/** Advance every hazard one step. */
export function stepHazards(hazards, dt) {
  for (const h of hazards) {
    if (h.kind === 'pumpkin') {
      h.x += h.dir * h.speed * dt;
      h.spin += (h.dir * h.speed * dt) / h.radius;
      if (h.x <= h.minX) { h.x = h.minX; h.dir = 1; }
      if (h.x >= h.maxX) { h.x = h.maxX; h.dir = -1; }
    } else if (h.kind === 'knife') {
      h.t += dt;
      const angle = Math.sin((h.t / h.period) * Math.PI * 2) * h.swing;
      h.x = h.pivotX + Math.sin(angle) * h.arm;
      h.y = h.pivotY + Math.cos(angle) * h.arm;
      h.angle = angle;
    }
  }
}

/**
 * Does any hazard touch the turkey? Returns the hazard, or null.
 * Oven tiles and pitchfork racks are checked by the caller (they are rects
 * on the level, not moving hazards).
 */
export function hazardTouchingTurkey(hazards, turkey) {
  for (const h of hazards) {
    if (dist(h.x, h.y, turkey.x, turkey.y) <= h.radius + turkey.radius - 4) return h;
  }
  return null;
}

/** Is the turkey standing on a hot oven tile or a pitchfork rack? */
export function hotRectTouchingTurkey(level, turkey) {
  for (const o of level.ovens ?? []) {
    if (pointInRect(turkey.x, turkey.y, o)) return { kind: 'oven', ...o };
  }
  for (const r of level.racks ?? []) {
    if (pointInRect(turkey.x, turkey.y, r)) return { kind: 'rack', ...r };
  }
  return null;
}
