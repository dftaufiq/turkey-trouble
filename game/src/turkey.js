// The turkey: free movement, sneak, hide in hay, and the gobble lure.
// Pure logic — no DOM, no canvas — so the debug harness can run it in Node.

import { TURKEY, FIELD } from './config.js';
import { clamp, pointInRect } from './random.js';

export function createTurkey(start) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    radius: TURKEY.radius,
    facing: 1, // 1 = right, -1 = left
    moving: false,
    sneaking: false,
    hidden: false,
    gobbleCooldown: 0,
    invuln: 0,
    walkPhase: 0,
  };
}

/**
 * Move the turkey one step. `input` is {up,down,left,right,sneak,gobble}.
 * `solids` are rects that block movement (walls + hay for the farmer, walls
 * only for the turkey — the turkey slips INTO hay to hide).
 * Returns 'gobble' when a gobble lure is fired this step, else null.
 */
export function stepTurkey(turkey, input, dt, solids) {
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
  }
  turkey.sneaking = !!input.sneak && len > 0;
  const speed = turkey.sneaking ? TURKEY.sneakSpeed : TURKEY.runSpeed;
  const tx = dx * speed;
  const ty = dy * speed;
  const k = Math.min(1, (TURKEY.accel * dt) / Math.max(1, speed));
  turkey.vx += (tx - turkey.vx) * k;
  turkey.vy += (ty - turkey.vy) * k;
  turkey.moving = Math.hypot(turkey.vx, turkey.vy) > 12;
  if (turkey.moving) {
    turkey.walkPhase += dt * 10;
    if (Math.abs(turkey.vx) > 20) turkey.facing = turkey.vx > 0 ? 1 : -1;
  }

  moveCircle(turkey, turkey.vx * dt, 0, solids);
  moveCircle(turkey, 0, turkey.vy * dt, solids);
  turkey.x = clamp(turkey.x, FIELD.top === 0 ? 0 : 16 + turkey.radius, 1280 - 16 - turkey.radius);
  turkey.y = clamp(turkey.y, 64 + 16 + turkey.radius, 640 - 16 - turkey.radius);

  if (turkey.gobbleCooldown > 0) turkey.gobbleCooldown -= dt;
  if (turkey.invuln > 0) turkey.invuln -= dt;

  if (input.gobble && turkey.gobbleCooldown <= 0) {
    turkey.gobbleCooldown = TURKEY.gobbleCooldown;
    return 'gobble';
  }
  return null;
}

/** Circle-vs-rect slide: move on one axis, push back out of any solid. */
export function moveCircle(body, dx, dy, solids) {
  body.x += dx;
  body.y += dy;
  for (const r of solids) {
    const cx = clamp(body.x, r.x, r.x + r.w);
    const cy = clamp(body.y, r.y, r.y + r.h);
    const ddx = body.x - cx;
    const ddy = body.y - cy;
    const d2 = ddx * ddx + ddy * ddy;
    if (d2 < body.radius * body.radius) {
      if (d2 > 0.0001) {
        const d = Math.sqrt(d2);
        body.x = cx + (ddx / d) * body.radius;
        body.y = cy + (ddy / d) * body.radius;
      } else {
        // centre inside the rect: push out along the smallest penetration
        const left = body.x - r.x;
        const right = r.x + r.w - body.x;
        const top = body.y - r.y;
        const bottom = r.y + r.h - body.y;
        const m = Math.min(left, right, top, bottom);
        if (m === left) body.x = r.x - body.radius;
        else if (m === right) body.x = r.x + r.w + body.radius;
        else if (m === top) body.y = r.y - body.radius;
        else body.y = r.y + r.h + body.radius;
      }
    }
  }
}

/** Is the turkey inside a hay bale (hidden from the farmer's sight)? */
export function turkeyInHay(turkey, hay) {
  for (const h of hay) {
    if (pointInRect(turkey.x, turkey.y, h)) return true;
  }
  return false;
}
