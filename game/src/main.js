// Sunset Bay GP — race state, input, laps, positions and the game loop.
// Eight karts, three laps, item boxes, boost pads: cross the line first.
import { makeGrid, driveKart, collideKarts, angleDiff } from './karts.js';
import { makePickups, stepItems, useItem } from './items.js';
import { aiInput } from './ai.js';
import { drawRace, drawResults } from './render.js';
import { pointAt, TRACK_LENGTH } from './track.js';
import { ensureAudio, engineSound, sfx, toggleMute } from './audio.js';

const TOTAL_LAPS = 3;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const keys = new Set();

let state;
function newRace() {
  const karts = makeGrid();
  const player = karts.find(k => k.player);
  state = {
    karts, player,
    world: makePickups(),
    order: [...karts],
    phase: 'countdown',           // countdown -> racing -> finished
    countdownAt: 3.999, lastCount: 4,
    time: 0, raceTime: 0, lap: 1, totalLaps: TOTAL_LAPS,
    lapStart: 0, bestLap: null, lastLap: null,
    banner: null, wrongWay: false, paused: false, zoom: 0.92,
  };
  state.world.karts = karts;
  sortOrder();
  return state;
}

function sortOrder() {
  state.order = [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}
const positionOf = k => state.order.indexOf(k) + 1;

function banner(text, seconds = 2.2) {
  state.banner = { text, until: state.time + seconds };
}

function playerInput() {
  const up = keys.has('arrowup') || keys.has('w');
  const down = keys.has('arrowdown') || keys.has('s');
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  return {
    throttle: up ? 1 : down ? -1 : 0,
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    drift: keys.has('shift') || keys.has('x'),
  };
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'pickup' && e.kart.player) sfx.pickup();
    if (e.type === 'pad' && e.kart.player) sfx.pad();
    if (e.type === 'boost' && e.kart.player) sfx.boost();
    if (e.type === 'star' && e.kart.player) { sfx.boost(); banner('⭐ STAR POWER!'); }
    if (e.type === 'coconut' && e.kart.player) sfx.coconut();
    if (e.type === 'banana' && e.kart.player) sfx.banana();
    if (e.type === 'spin') {
      if (e.kart.player) { sfx.spin(); banner('💫 YOU SPUN OUT!'); }
      else if (e.kart === state.order[0]) banner(`💫 ${e.kart.name} SPUN OUT!`);
    }
    if (e.type === 'blocked' && e.kart.player) { sfx.blocked(); banner('🫧 SHIELD SAVED YOU!'); }
  }
}

function step(dt) {
  state.time += dt;
  if (state.phase === 'countdown') {
    state.countdownAt -= dt;
    const shown = Math.ceil(state.countdownAt);
    if (shown !== state.lastCount && shown >= 0) {
      state.lastCount = shown;
      sfx.count(shown === 0);
    }
    if (state.countdownAt <= 0) {
      state.phase = 'racing';
      banner('🏁 GO GO GO!', 1.4);
    }
    return;
  }
  if (state.phase !== 'racing') return;
  state.raceTime += dt;

  const events = [];
  for (const k of state.karts) {
    if (k.finished) {
      // cruise the cool-down lap so the results backdrop stays alive
      driveKart(k, aiInput(k, state.world, state.player, dt, events), dt);
      continue;
    }
    const input = k.player ? playerInput() : aiInput(k, state.world, state.player, dt, events);
    driveKart(k, input, dt);
  }
  collideKarts(state.karts);
  events.push(...stepItems(state.world, state.karts, dt, positionOf));
  handleEvents(events);

  // laps + finish, from unwrapped progress along the centreline
  for (const k of state.karts) {
    const lapNow = Math.floor(k.progress / TRACK_LENGTH) + 1;
    if (k.player && lapNow > state.lap && lapNow <= TOTAL_LAPS) {
      const lapTime = state.raceTime - state.lapStart;
      state.lastLap = lapTime;
      if (state.bestLap == null || lapTime < state.bestLap) state.bestLap = lapTime;
      state.lapStart = state.raceTime;
      sfx.lap();
      banner(lapNow === TOTAL_LAPS ? '🔔 FINAL LAP!' : `LAP ${lapNow} — ${lapTime.toFixed(1)}s`);
    }
    if (k.player) state.lap = Math.max(1, Math.min(TOTAL_LAPS, lapNow));
    if (!k.finished && k.progress >= TOTAL_LAPS * TRACK_LENGTH) {
      k.finished = true;
      k.finishTime = state.raceTime;
      if (k.player) {
        const lapTime = state.raceTime - state.lapStart;
        if (state.bestLap == null || lapTime < state.bestLap) state.bestLap = lapTime;
      }
    }
  }
  sortOrder();
  if (state.player.finished) {
    state.phase = 'finished';
    sfx.fanfare();
  }

  const p = state.player;
  state.wrongWay = p.speed > 140 &&
    Math.abs(angleDiff(p.angle, p.trackAngle ?? p.angle)) > 2.2;
  engineSound(Math.min(1, p.speed / 620), p.boost > 0);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!frame.last) frame.last = now;
  let dt = Math.min(0.05, (now - frame.last) / 1000);
  frame.last = now;
  if (!state.paused && !state.shotMode) {
    // fixed substeps keep kart collisions stable at any refresh rate
    const steps = Math.max(1, Math.round(dt / (1 / 120)));
    for (let i = 0; i < steps; i++) step(dt / steps);
  }
  drawRace(ctx, {
    ...state,
    countdown: state.phase === 'countdown' ? Math.max(0, Math.ceil(state.countdownAt)) : null,
  }, W, H);
  if (state.phase === 'finished') drawResults(ctx, state, W, H);
  if (state.paused) {
    ctx.fillStyle = 'rgba(10,10,18,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⏸ PAUSED', W / 2, H / 2 - 30);
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('P resume · R restart · M mute', W / 2, H / 2 + 36);
  }
}

window.addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  ensureAudio();
  if (key === ' ' || key === 'e') {
    if (state.phase === 'racing' && state.player.item) {
      const tag = useItem(state.player, state.world);
      if (tag) handleEvents([{ type: tag, kart: state.player }]);
    }
    return;
  }
  if (key === 'p' || key === 'escape') state.paused = !state.paused;
  if (key === 'm') banner(toggleMute() ? '🔇 MUTED' : '🔊 SOUND ON', 1.2);
  if (key === 'r') { newRace(); return; }
  keys.add(key);
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => ensureAudio());

// --- screenshot staging (?shot=1..4): real race states, posed for the gallery
function place(kart, progress, lat, speed = 430) {
  const p = pointAt(progress, lat);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed;
  kart.vy = Math.sin(p.angle) * speed;
  kart.speed = speed;
  kart.hint = p.index; kart.s = ((progress % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  kart.lastS = kart.s; kart.progress = progress; kart.lat = lat;
  kart.trackAngle = p.angle;
}
function stageShot(n) {
  newRace();
  state.shotMode = true;
  state.time = 12.4;
  const p = state.player;
  const rivals = state.karts.filter(k => !k.player);
  if (n === 1) {
    state.phase = 'racing'; state.raceTime = 0; state.zoom = 0.78;
    // whole grid on show: player at the back, gantry ahead of the field
    state.karts.forEach(k => place(k, k.progress, k.lat, 0));
  } else if (n === 2) {
    state.phase = 'racing'; state.raceTime = 6.8; state.lap = 1;
    const base = TRACK_LENGTH * 0.155;
    place(p, base, -40); p.boost = 1.2; p.item = 'coconut';
    rivals.forEach((k, i) => place(k, base + 130 - i * 105, [-95, 55, -20, 95, -70, 30, 80][i]));
    banner('🚀 TURBO BOOST!', 99);
  } else if (n === 3) {
    state.phase = 'racing'; state.raceTime = 24.6; state.lap = 2;
    const base = TRACK_LENGTH * 1.565;
    place(p, base, 30); p.item = 'boost'; p.shield = 4; p.drift = 0.9;
    rivals.forEach((k, i) => place(k, base + 90 - i * 95, [80, -60, 10, -95, 65, -30, 45][i]));
    const peelAt = pointAt(base + 210, -15);
    state.world.peels.push({ x: peelAt.x, y: peelAt.y, owner: rivals[0], age: 3 });
    const shotAt = pointAt(base + 300, 55);
    state.world.shots.push({ x: shotAt.x, y: shotAt.y, angle: shotAt.angle, speed: 980, owner: p, age: 0.4 });
    banner('🔔 LAP 2 — COCONUT AWAY!', 99);
  } else {
    state.phase = 'finished'; state.raceTime = 46.9; state.lap = TOTAL_LAPS;
    state.bestLap = 14.6;
    const base = TOTAL_LAPS * TRACK_LENGTH + 260;
    place(p, base, 0, 380); p.boost = 0.8;
    rivals.forEach((k, i) => {
      place(k, base - 420 - i * 380, [-70, 60, -30, 85, -90, 20, 55][i], 400);
      if (i < 2) { k.finished = true; k.finishTime = 168.9 + i * 1.8; }
    });
    p.finished = true; p.finishTime = 46.9;
    // player crossed first on the road; keep the tower honest to the pose
    rivals.forEach(k => { k.finished = false; k.finishTime = null; });
  }
  sortOrder();
  if (n === 4) {
    // results board: player P1, rivals in road order behind
    state.order = [p, ...rivals];
    rivals.forEach((k, i) => { k.finishTime = 48.3 + i * 1.7; });
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(Math.max(1, Math.min(4, parseInt(shot, 10) || 1)));
else newRace();
requestAnimationFrame(frame);
