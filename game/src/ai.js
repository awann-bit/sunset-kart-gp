// Rival drivers: follow the racing line, brake for curvature, pick a lane,
// dodge peels when they notice them, and use items like they mean it.
import { pointAt, ROAD_HALF } from './track.js';
import { angleDiff } from './karts.js';
import { useItem } from './items.js';

export function aiInput(kart, world, player, dt, events) {
  // wander between lanes so the pack spreads instead of forming a train
  kart.laneTimer -= dt;
  if (kart.laneTimer <= 0) {
    kart.laneTimer = 2.5 + Math.random() * 4;
    kart.lane = (Math.random() * 2 - 1) * (ROAD_HALF - 62);
  }
  // look further ahead the faster we go
  const look = 190 + kart.speed * 0.55;
  let target = pointAt(kart.progress + look, kart.lane);

  // steer around a peel sitting on our line
  for (const peel of world.peels) {
    const dx = peel.x - kart.x, dy = peel.y - kart.y;
    const ahead = dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle);
    const side = -dx * Math.sin(kart.angle) + dy * Math.cos(kart.angle);
    if (ahead > 40 && ahead < 260 && Math.abs(side) < 70) {
      target = pointAt(kart.progress + look, kart.lane + (side > 0 ? -120 : 120));
      break;
    }
  }

  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = angleDiff(want, kart.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.6));

  // corner speed from curvature ahead, scaled by driver skill
  const aheadCurve = pointAt(kart.progress + 320, 0).curve;
  let targetSpeed = 560 * kart.skill * (1 - Math.min(0.52, aheadCurve * 1.15));
  // rubber-banding keeps the race honest but winnable
  const gap = kart.progress - player.progress;
  if (gap > 1400) targetSpeed *= 0.94;
  if (gap < -1400) targetSpeed *= 1.045;
  if (kart.boost > 0) targetSpeed = 800;

  const throttle = kart.speed < targetSpeed ? 1 : (kart.speed > targetSpeed + 90 ? -0.55 : 0.25);
  const drift = Math.abs(diff) > 0.62 && kart.speed > 380;

  // item brain: fire when it can plausibly connect
  if (kart.item && !kart.finished) {
    kart.aiItemTimer -= dt;
    const item = kart.item;
    let fire = kart.aiItemTimer <= 0;
    if (item === 'coconut') {
      fire = world.karts.some(o => o !== kart &&
        o.progress > kart.progress && o.progress - kart.progress < 950 &&
        Math.abs(o.lat - kart.lat) < 130);
    }
    if (item === 'banana') fire = kart.aiItemTimer <= -2;
    if (fire) {
      const tag = useItem(kart, world);
      kart.aiItemTimer = 4 + Math.random() * 5;
      if (tag) events.push({ type: tag, kart });
    }
  }
  return { throttle, steer, drift };
}
