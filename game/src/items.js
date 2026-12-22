// Item boxes, boost pads, banana peels and coconut shots.
// Items are the comeback engine: the further back you are, the better the roll.
import { pointAt, ITEM_ROWS, BOOST_PADS, TRACK_LENGTH } from './track.js';

export const ITEM_INFO = {
  boost:   { icon: '🚀', label: 'TURBO' },
  banana:  { icon: '🍌', label: 'PEEL' },
  coconut: { icon: '🥥', label: 'COCONUT' },
  shield:  { icon: '🫧', label: 'SHIELD' },
  star:    { icon: '⭐', label: 'STAR POWER' },
};

export function makePickups() {
  const boxes = [];
  for (const frac of ITEM_ROWS) {
    for (const lat of [-82, 0, 82]) {
      const p = pointAt(frac * TRACK_LENGTH, lat);
      boxes.push({ x: p.x, y: p.y, angle: p.angle, lat, active: true, timer: 0, spin: Math.random() * 6 });
    }
  }
  const pads = BOOST_PADS.map(frac => {
    const p = pointAt(frac * TRACK_LENGTH, 0);
    return { x: p.x, y: p.y, angle: p.angle };
  });
  return { boxes, pads, peels: [], shots: [] };
}

// position 1..8 -> item table. Leaders get defence, trailers get rockets.
export function rollItem(position) {
  const r = Math.random();
  if (position <= 2) return r < 0.45 ? 'banana' : r < 0.75 ? 'shield' : 'boost';
  if (position <= 5) return r < 0.35 ? 'boost' : r < 0.6 ? 'coconut' : r < 0.82 ? 'banana' : 'shield';
  return r < 0.4 ? 'boost' : r < 0.65 ? 'coconut' : r < 0.85 ? 'star' : 'shield';
}

// Fire the held item. Returns a short event tag for sound / banner use.
export function useItem(kart, world) {
  const item = kart.item;
  if (!item) return null;
  kart.item = null;
  if (item === 'boost') { kart.boost = Math.max(kart.boost, 1.6); return 'boost'; }
  if (item === 'star') { kart.boost = Math.max(kart.boost, 3.2); kart.shield = Math.max(kart.shield, 3.2); return 'star'; }
  if (item === 'shield') { kart.shield = Math.max(kart.shield, 6); return 'shield'; }
  if (item === 'banana') {
    world.peels.push({
      x: kart.x - Math.cos(kart.angle) * 52,
      y: kart.y - Math.sin(kart.angle) * 52,
      owner: kart, age: 0,
    });
    return 'banana';
  }
  if (item === 'coconut') {
    world.shots.push({
      x: kart.x + Math.cos(kart.angle) * 52,
      y: kart.y + Math.sin(kart.angle) * 52,
      angle: kart.angle, speed: 980, owner: kart, age: 0,
    });
    return 'coconut';
  }
  return null;
}

function hitKart(kart, events) {
  if (kart.shield > 0) { kart.shield = 0; events.push({ type: 'blocked', kart }); return; }
  if (kart.spin <= 0) { kart.spin = 1.15; kart.boost = 0; events.push({ type: 'spin', kart }); }
}

// Advance pickups / hazards one step; returns events for audio + banners.
export function stepItems(world, karts, dt, positionOf) {
  const events = [];
  for (const box of world.boxes) {
    box.spin += dt * 2.4;
    if (!box.active) {
      box.timer -= dt;
      if (box.timer <= 0) box.active = true;
      continue;
    }
    for (const k of karts) {
      if (k.item || k.itemRoll > 0 || k.finished) continue;
      if (Math.hypot(k.x - box.x, k.y - box.y) < 52) {
        box.active = false; box.timer = 5;
        k.itemRoll = 0.9;
        k.pendingItem = rollItem(positionOf(k));
        events.push({ type: 'pickup', kart: k });
        break;
      }
    }
  }
  for (const k of karts) {
    if (k.itemRoll > 0) {
      k.itemRoll -= dt;
      if (k.itemRoll <= 0) { k.item = k.pendingItem; k.pendingItem = null; }
    }
    for (const pad of world.pads) {
      if (Math.hypot(k.x - pad.x, k.y - pad.y) < 95 && k.boost < 0.9) {
        k.boost = 0.9;
        events.push({ type: 'pad', kart: k });
      }
    }
  }
  for (let i = world.peels.length - 1; i >= 0; i--) {
    const peel = world.peels[i];
    peel.age += dt;
    if (peel.age > 45) { world.peels.splice(i, 1); continue; }
    for (const k of karts) {
      if (k === peel.owner && peel.age < 1.2) continue;
      if (Math.hypot(k.x - peel.x, k.y - peel.y) < 40) {
        hitKart(k, events);
        world.peels.splice(i, 1);
        break;
      }
    }
  }
  for (let i = world.shots.length - 1; i >= 0; i--) {
    const shot = world.shots[i];
    shot.age += dt;
    // gentle homing toward the nearest kart ahead of the shooter
    let target = null, best = 900;
    for (const k of karts) {
      if (k === shot.owner) continue;
      const d = Math.hypot(k.x - shot.x, k.y - shot.y);
      if (d < best) { best = d; target = k; }
    }
    if (target && best < 700) {
      const want = Math.atan2(target.y - shot.y, target.x - shot.x);
      let diff = want - shot.angle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      shot.angle += Math.max(-1.9 * dt, Math.min(1.9 * dt, diff));
    }
    shot.x += Math.cos(shot.angle) * shot.speed * dt;
    shot.y += Math.sin(shot.angle) * shot.speed * dt;
    let dead = shot.age > 3.2;
    for (const k of karts) {
      if (k === shot.owner && shot.age < 0.35) continue;
      if (Math.hypot(k.x - shot.x, k.y - shot.y) < 44) {
        hitKart(k, events);
        dead = true;
        break;
      }
    }
    if (dead) world.shots.splice(i, 1);
  }
  return events;
}
