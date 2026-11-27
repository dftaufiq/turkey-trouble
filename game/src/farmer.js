// The farmer: patrols his waypoints, and when he sees (or hears) the turkey
// he chases, corners and catches it. States: patrol -> suspicious -> chase
// -> search -> patrol. Pure logic — no DOM — so the debug harness can run it.

import { FARMER } from './config.js';
import { clamp, dist, segmentHitsRect } from './random.js';
import { moveCircle } from './turkey.js';

export function createFarmer(def) {
  return {
    x: def.x,
    y: def.y,
    name: def.name ?? null,
    radius: FARMER.radius,
    speed: def.speed,
    waypoints: def.waypoints,
    wpIndex: 1,
    facing: 0, // radians; the way the farmer looks
    state: 'patrol', // patrol | suspicious | chase | search
    detect: 0, // 0..1 detection meter
    lastSeen: null, // {x, y} where the turkey was last seen
    loseSight: 0,
    searchTimer: 0,
    suspiciousTarget: null,
    walkPhase: 0,
    spotted: false, // set true the first time a chase starts (ghost bonus)
  };
}

/** Can the farmer see the turkey? Walls and hay block sight. */
export function farmerSees(farmer, turkey, blockers) {
  const d = dist(farmer.x, farmer.y, turkey.x, turkey.y);
  if (d > FARMER.visionRange) return false;
  let angle = Math.atan2(turkey.y - farmer.y, turkey.x - farmer.x) - farmer.facing;
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  if (Math.abs(angle) > FARMER.visionHalfAngle && d > 46) return false;
  for (const r of blockers) {
    if (segmentHitsRect(farmer.x, farmer.y, turkey.x, turkey.y, r)) return false;
  }
  return true;
}

/**
 * One farmer step. `ctx` carries the turkey, blockers (walls+hay), solids
 * (walls+hay: the farmer walks AROUND hay), the noise list [{x,y,radius}],
 * and dt. Returns an event string ('spotted' when a chase starts) or null.
 */
export function stepFarmer(farmer, ctx, dt) {
  const { turkey, blockers, solids, noises } = ctx;
  const sees = !turkey.hidden && farmerSees(farmer, turkey, blockers);
  let event = null;

  // --- detection meter ---
  if (sees) {
    const rate = turkey.sneaking ? FARMER.detectSneakRate : FARMER.detectRunRate;
    farmer.detect = clamp(farmer.detect + rate * dt, 0, 1);
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    farmer.loseSight = 0;
  } else {
    farmer.detect = clamp(farmer.detect - FARMER.detectDecayRate * dt, 0, 1);
    if (farmer.state === 'chase') farmer.loseSight += dt;
  }

  // --- hearing: a noise inside its radius makes the farmer suspicious ---
  if (farmer.state === 'patrol' || farmer.state === 'search') {
    for (const n of noises) {
      if (dist(farmer.x, farmer.y, n.x, n.y) <= n.radius) {
        farmer.state = 'suspicious';
        farmer.suspiciousTarget = { x: n.x, y: n.y };
        break;
      }
    }
  }

  if (farmer.detect >= 1 && farmer.state !== 'chase') {
    farmer.state = 'chase';
    farmer.loseSight = 0;
    if (!farmer.spotted) {
      farmer.spotted = true;
      event = 'spotted';
    }
  }

  // --- movement by state ---
  let tx = null;
  let ty = null;
  let speed = farmer.speed;
  if (farmer.state === 'patrol') {
    const wp = farmer.waypoints[farmer.wpIndex];
    tx = wp[0];
    ty = wp[1];
    if (dist(farmer.x, farmer.y, tx, ty) < 10) {
      farmer.wpIndex = (farmer.wpIndex + 1) % farmer.waypoints.length;
    }
  } else if (farmer.state === 'suspicious') {
    const t = farmer.suspiciousTarget;
    if (t) {
      tx = t.x;
      ty = t.y;
      speed = farmer.speed * 1.15;
      if (dist(farmer.x, farmer.y, tx, ty) < 14) {
        farmer.state = 'search';
        farmer.searchTimer = FARMER.searchSeconds;
      }
    } else {
      farmer.state = 'patrol';
    }
  } else if (farmer.state === 'chase') {
    if (farmer.lastSeen) {
      tx = farmer.lastSeen.x;
      ty = farmer.lastSeen.y;
      speed = FARMER.chaseSpeed;
    }
    if (farmer.loseSight >= FARMER.loseSightSeconds) {
      farmer.state = 'search';
      farmer.searchTimer = FARMER.searchSeconds;
    }
  } else if (farmer.state === 'search') {
    farmer.searchTimer -= dt;
    // sweep: slowly turn on the spot at the last-seen point
    farmer.facing += dt * 1.4;
    if (farmer.searchTimer <= 0) {
      farmer.state = 'patrol';
      farmer.detect = 0;
    }
  }

  if (tx !== null && ty !== null) {
    const d = dist(farmer.x, farmer.y, tx, ty);
    if (d > 1) {
      const vx = ((tx - farmer.x) / d) * speed;
      const vy = ((ty - farmer.y) / d) * speed;
      moveCircle(farmer, vx * dt, 0, solids);
      moveCircle(farmer, 0, vy * dt, solids);
      farmer.facing = Math.atan2(vy, vx);
      farmer.walkPhase += dt * 9;
    }
  }
  return event;
}

/** Did the farmer catch the turkey this step? */
export function farmerCatches(farmer, turkey) {
  return (
    (farmer.state === 'chase' || farmer.state === 'suspicious') &&
    dist(farmer.x, farmer.y, turkey.x, turkey.y) <= FARMER.catchRadius + turkey.radius - 6 &&
    turkey.invuln <= 0
  );
}
