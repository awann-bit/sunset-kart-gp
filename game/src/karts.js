// Kart roster and the arcade driving model shared by player and AI.
import { pointAt, nearestOnTrack, ROAD_HALF, TRACK_LENGTH } from './track.js';

export const RACERS = [
  { name: 'YOU',    body: '#ffcf3f', trim: '#e23b3b', helmet: '#fff3d6', skill: 1.0,  player: true },
  { name: 'RINA',   body: '#ff5d8f', trim: '#ffffff', helmet: '#ffe3ee', skill: 0.985 },
  { name: 'BIMO',   body: '#3fa7ff', trim: '#0b3d91', helmet: '#d9efff', skill: 0.975 },
  { name: 'SARI',   body: '#7ee081', trim: '#146b3a', helmet: '#eaffea', skill: 0.965 },
  { name: 'DEDI',   body: '#b388ff', trim: '#4a148c', helmet: '#f1e6ff', skill: 0.955 },
  { name: 'TITO',   body: '#ff9f43', trim: '#7a3b00', helmet: '#fff0dd', skill: 0.945 },
  { name: 'MAYA',   body: '#4dd0e1', trim: '#006064', helmet: '#e0fbff', skill: 0.935 },
  { name: 'GILANG', body: '#f2f2f2', trim: '#222222', helmet: '#ffffff', skill: 0.925 },
];

// Place the field on the starting grid, two abreast behind the line.
// The player starts last: eight karts to beat, not a parade.
export function makeGrid() {
  const order = [1, 2, 3, 4, 5, 6, 7, 0];
  return order.map((ri, slot) => {
    const row = Math.floor(slot / 2), col = slot % 2;
    const s = -70 - row * 95;
    const lat = col === 0 ? -72 : 72;
    const p = pointAt(s, lat);
    return {
      ...RACERS[ri], slot,
      x: p.x, y: p.y, angle: p.angle, vx: 0, vy: 0,
      speed: 0, steerVis: 0, drift: 0, boost: 0, spin: 0, shield: 0,
      item: null, itemRoll: 0, lane: lat, laneTimer: 2 + slot,
      hint: p.index, s: p.s ?? s, lastS: null, lat, progress: s, lap: 1, finished: false,
      finishTime: null, aiItemTimer: 3 + slot * 1.7, wobble: slot * 1.31,
    };
  });
}

export const TOP_SPEED = 560;      // world units / second on asphalt
export const BOOST_SPEED = 790;

// One physics step. `input` = { throttle:-1..1, steer:-1..1, drift:bool }.
export function driveKart(k, input, dt) {
  const near = nearestOnTrack(k.x, k.y, k.hint);
  k.hint = near.index; k.lat = near.lat; k.trackAngle = near.angle;
  // unwrap progress so laps accumulate instead of wrapping at the line
  let ds = near.s - (k.lastS ?? near.s);
  if (ds < -TRACK_LENGTH / 2) ds += TRACK_LENGTH;
  if (ds > TRACK_LENGTH / 2) ds -= TRACK_LENGTH;
  k.progress += ds; k.lastS = near.s; k.s = near.s;

  const offroad = Math.abs(near.lat) > ROAD_HALF;
  k.offroad = offroad;

  if (k.spin > 0) {
    k.spin -= dt;
    k.angle += dt * 11;
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
  } else {
    const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
    const fwd = k.vx * fx + k.vy * fy;
    const top = (k.boost > 0 ? BOOST_SPEED : TOP_SPEED) * (offroad && k.boost <= 0 ? 0.46 : 1);
    const accel = input.throttle > 0 ? 620 : input.throttle < 0 ? (fwd > 30 ? -900 : -380) : 0;
    k.vx += fx * accel * dt; k.vy += fy * accel * dt;
    // steering bites harder at speed, and drifting loosens the rear
    const grip = input.drift && Math.abs(fwd) > 240 ? 2.1 : 7.5;
    const turn = input.steer * (input.drift ? 2.55 : 2.05) *
      Math.min(1, Math.abs(fwd) / 260) * (fwd < 0 ? -1 : 1);
    k.angle += turn * dt;
    k.drift = input.drift && Math.abs(fwd) > 240 && input.steer !== 0
      ? Math.min(1, k.drift + dt * 3) : Math.max(0, k.drift - dt * 4);
    // split velocity into forward / sideways and bleed the sideways part
    const nfx = Math.cos(k.angle), nfy = Math.sin(k.angle);
    let vf = k.vx * nfx + k.vy * nfy;
    let vs = -k.vx * nfy + k.vy * nfx;
    vs *= Math.pow(0.5, grip * dt);
    if (vf > top) vf += (top - vf) * Math.min(1, dt * 2.4);
    if (vf < -190) vf = -190;
    k.vx = nfx * vf - nfy * vs;
    k.vy = nfy * vf + nfx * vs;
    k.steerVis += ((input.steer || 0) - k.steerVis) * Math.min(1, dt * 10);
  }
  if (k.boost > 0) k.boost -= dt;
  if (k.shield > 0) k.shield -= dt;
  // gentle drag + a soft wall far out on the grass so nobody gets lost
  const drag = Math.pow(k.offroad ? 0.55 : 0.86, dt);
  k.vx *= drag; k.vy *= drag;
  k.x += k.vx * dt; k.y += k.vy * dt;
  if (Math.abs(k.lat) > ROAD_HALF + 260) {
    const p = pointAt(k.s, Math.sign(k.lat) * (ROAD_HALF + 250));
    k.x = p.x; k.y = p.y;
  }
  k.speed = Math.hypot(k.vx, k.vy);
}

// Kart-to-kart bumps: push apart and trade a little momentum.
export function collideKarts(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = 58;
      if (d2 > min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), push = (min - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        a.vx += ux * rel * 0.55; a.vy += uy * rel * 0.55;
        b.vx -= ux * rel * 0.55; b.vy -= uy * rel * 0.55;
      }
    }
  }
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
