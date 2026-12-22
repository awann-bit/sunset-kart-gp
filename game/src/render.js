// All drawing: sunset bay scenery, the circuit, karts, items and the HUD.
// The camera follows the player; the minimap and tower keep the race legible.
import { LINE, ROAD_HALF, pointAt } from './track.js';
import { ITEM_INFO } from './items.js';

const TAU = Math.PI * 2;

// deterministic pseudo-random scenery so the bay looks the same every lap
function seeded(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const TREES = Array.from({ length: 260 }, (_, i) => ({
  x: -2100 + seeded(i) * 4200, y: -1500 + seeded(i + 500) * 3100,
  r: 26 + seeded(i + 900) * 44, hue: seeded(i + 1300),
}));
const ROCKS = Array.from({ length: 70 }, (_, i) => ({
  x: -2000 + seeded(i + 2000) * 4000, y: -1400 + seeded(i + 2400) * 2900,
  r: 10 + seeded(i + 2800) * 26,
}));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokeLine(ctx, width, style, offset = 0, dash = null) {
  ctx.beginPath();
  LINE.forEach((p, i) => {
    const x = p.x + p.nx * offset, y = p.y + p.ny * offset;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawScenery(ctx, cam) {
  // grass with mowing bands
  ctx.fillStyle = '#57a64b';
  ctx.fillRect(cam.x - cam.w / 2, cam.y - cam.h / 2, cam.w, cam.h);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = -8; i < 9; i++) {
    if (i % 2) continue;
    ctx.fillRect(cam.x - cam.w / 2, i * 260, cam.w, 260);
  }
  // the bay: a sunset sea hugging the west and south edges
  const sea = ctx.createLinearGradient(-2200, 0, -1250, 0);
  sea.addColorStop(0, '#1b6ca8'); sea.addColorStop(1, '#39a7c9');
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(-2300, -1700); ctx.lineTo(-1420, -1700);
  for (let y = -1700; y <= 1700; y += 120) {
    ctx.lineTo(-1420 + Math.sin(y * 0.004) * 90, y);
  }
  ctx.lineTo(-2300, 1700); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 7;
  ctx.beginPath();
  for (let y = -1700; y <= 1700; y += 60) {
    const x = -1420 + Math.sin(y * 0.004) * 90;
    if (y === -1700) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,140,0.85)';
  for (let i = 0; i < 26; i++) {
    const y = -1500 + seeded(i + 3300) * 3000;
    ctx.fillRect(-2050 + seeded(i + 3600) * 480, y, 60 + seeded(i + 3900) * 110, 7);
  }
  for (const rock of ROCKS) {
    ctx.fillStyle = '#8d99a6';
    ctx.beginPath(); ctx.arc(rock.x, rock.y, rock.r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(rock.x - rock.r * 0.3, rock.y - rock.r * 0.3, rock.r * 0.45, 0, TAU); ctx.fill();
  }
  for (const tree of TREES) {
    // keep trees off the asphalt
    let nearRoad = false;
    for (let i = 0; i < LINE.length; i += 14) {
      const dx = tree.x - LINE[i].x, dy = tree.y - LINE[i].y;
      if (dx * dx + dy * dy < (ROAD_HALF + 85) ** 2) { nearRoad = true; break; }
    }
    if (nearRoad || tree.x < -1330) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(tree.x + 9, tree.y + 13, tree.r, tree.r * 0.72, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = tree.hue > 0.82 ? '#e8873a' : tree.hue > 0.6 ? '#2e7d46' : '#359457';
    ctx.beginPath(); ctx.arc(tree.x, tree.y, tree.r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(tree.x - tree.r * 0.32, tree.y - tree.r * 0.34, tree.r * 0.52, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath(); ctx.arc(tree.x, tree.y, 6, 0, TAU); ctx.fill();
  }
}

function drawTrack(ctx) {
  strokeLine(ctx, ROAD_HALF * 2 + 56, '#e8e3d8');            // pale apron
  strokeLine(ctx, ROAD_HALF * 2 + 30, '#d23b3b', 0, [64, 64]); // red/white curb base
  strokeLine(ctx, ROAD_HALF * 2 + 30, '#f5f5f5', 0, [0, 64, 64, 0]);
  strokeLine(ctx, ROAD_HALF * 2, '#3c414d');                  // asphalt
  strokeLine(ctx, ROAD_HALF * 2 - 26, '#454b59');
  strokeLine(ctx, 7, 'rgba(255,255,255,0.75)', -ROAD_HALF + 16);
  strokeLine(ctx, 7, 'rgba(255,255,255,0.75)', ROAD_HALF - 16);
  strokeLine(ctx, 9, 'rgba(255,214,90,0.9)', 0, [46, 58]);    // centre dashes

  // start / finish checker band + gantry
  const start = pointAt(0, 0);
  ctx.save();
  ctx.translate(start.x, start.y); ctx.rotate(start.angle);
  const cell = 26;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < Math.floor(ROAD_HALF * 2 / cell); i++) {
      ctx.fillStyle = (row + i) % 2 ? '#14161c' : '#ffffff';
      ctx.fillRect(-cell + row * cell, -ROAD_HALF + i * cell, cell, cell);
    }
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    const post = pointAt(0, side * (ROAD_HALF + 46));
    ctx.fillStyle = '#22262f';
    ctx.beginPath(); ctx.arc(post.x, post.y, 17, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath(); ctx.arc(post.x, post.y, 9, 0, TAU); ctx.fill();
  }
  const banner = pointAt(0, 0);
  ctx.save();
  ctx.translate(banner.x, banner.y); ctx.rotate(banner.angle + Math.PI / 2);
  ctx.fillStyle = 'rgba(20,22,30,0.88)';
  roundRect(ctx, -ROAD_HALF - 40, -118, (ROAD_HALF + 40) * 2, 46, 12); ctx.fill();
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ SUNSET BAY GP ★', 0, -94);
  ctx.restore();
}

function drawPickups(ctx, world, time) {
  for (const pad of world.pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    ctx.fillStyle = 'rgba(255,140,0,0.92)';
    roundRect(ctx, -62, -118, 124, 236, 20); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    for (const off of [-34, 22]) {
      ctx.beginPath();
      ctx.moveTo(off - 26, -64); ctx.lineTo(off + 30, 0); ctx.lineTo(off - 26, 64);
      ctx.lineTo(off - 26, 26); ctx.lineTo(off - 2, 0); ctx.lineTo(off - 26, -26);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const box of world.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(time * 3.4 + box.spin) * 6;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 30 - bob, 30, 10, 0, 0, TAU); ctx.fill();
    ctx.rotate(Math.sin(time * 2 + box.spin) * 0.16);
    const grad = ctx.createLinearGradient(-30, -30, 30, 30);
    grad.addColorStop(0, '#7ee8fa'); grad.addColorStop(0.5, '#c084fc'); grad.addColorStop(1, '#ff5d8f');
    ctx.fillStyle = grad;
    roundRect(ctx, -31, -31, 62, 62, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4;
    roundRect(ctx, -31, -31, 62, 62, 13); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 3);
    ctx.restore();
  }
  for (const peel of world.peels) {
    ctx.save();
    ctx.translate(peel.x, peel.y);
    ctx.font = '40px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🍌', 0, 0);
    ctx.restore();
  }
  for (const shot of world.shots) {
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(4, 12, 20, 8, 0, 0, TAU); ctx.fill();
    ctx.font = '44px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🥥', 0, 0);
    ctx.restore();
  }
}

function drawKart(ctx, k, time) {
  ctx.save();
  ctx.translate(k.x, k.y);
  // boost flames + drift smoke live under the kart
  if (k.boost > 0) {
    const flick = 26 + Math.sin(time * 42 + k.slot) * 12;
    ctx.save(); ctx.rotate(k.angle);
    for (const side of [-13, 13]) {
      const flame = ctx.createLinearGradient(-34, side, -34 - flick - 44, side);
      flame.addColorStop(0, '#fff7ae'); flame.addColorStop(0.45, '#ff9f1c'); flame.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-32, side - 9); ctx.lineTo(-38 - flick - 46, side); ctx.lineTo(-32, side + 9);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  if (k.drift > 0.25) {
    ctx.fillStyle = 'rgba(240,240,240,0.5)';
    for (let i = 0; i < 3; i++) {
      const bx = -Math.cos(k.angle) * (26 + i * 17) + Math.sin(time * 9 + i) * 7;
      const by = -Math.sin(k.angle) * (26 + i * 17) + Math.cos(time * 8 + i) * 7;
      ctx.beginPath(); ctx.arc(bx, by, 11 + i * 6, 0, TAU); ctx.fill();
    }
  }
  ctx.rotate(k.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(4, 8, 40, 27, 0, 0, TAU); ctx.fill();
  // wheels
  ctx.fillStyle = '#17191f';
  for (const [wx, wy] of [[24, -27], [24, 27], [-24, -29], [-24, 29]]) {
    ctx.save(); ctx.translate(wx, wy);
    if (wx > 0) ctx.rotate(k.steerVis * 0.42);
    roundRect(ctx, -13, -8, 26, 16, 6); ctx.fill();
    ctx.fillStyle = '#cfd6e4';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#17191f';
    ctx.restore();
  }
  // body shell with a racing stripe and nose
  ctx.fillStyle = k.body;
  roundRect(ctx, -38, -25, 78, 50, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3;
  roundRect(ctx, -38, -25, 78, 50, 17); ctx.stroke();
  ctx.fillStyle = k.trim;
  roundRect(ctx, -38, -8, 78, 16, 8); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(40, -16); ctx.lineTo(58, 0); ctx.lineTo(40, 16); ctx.closePath();
  ctx.fillStyle = k.trim; ctx.fill();
  // rear wing
  ctx.fillStyle = '#22262f';
  roundRect(ctx, -48, -30, 13, 60, 5); ctx.fill();
  ctx.fillStyle = k.body;
  roundRect(ctx, -48, -30, 13, 14, 5); ctx.fill();
  roundRect(ctx, -48, 16, 13, 14, 5); ctx.fill();
  // seat + driver helmet with visor
  ctx.fillStyle = '#2b2f3a';
  ctx.beginPath(); ctx.arc(-6, 0, 19, 0, TAU); ctx.fill();
  ctx.fillStyle = k.helmet;
  ctx.beginPath(); ctx.arc(-4, 0, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = k.trim;
  ctx.beginPath(); ctx.arc(-4, 0, 15, -0.7, 0.7); ctx.fill();
  ctx.fillStyle = '#14161c';
  roundRect(ctx, 4, -9, 9, 18, 4); ctx.fill();
  // little arms to the wheel
  ctx.strokeStyle = k.trim; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, -13); ctx.lineTo(18, -10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, 13); ctx.lineTo(18, 10); ctx.stroke();
  ctx.restore();

  if (k.shield > 0) {
    ctx.save(); ctx.translate(k.x, k.y);
    ctx.strokeStyle = 'rgba(126,232,250,0.9)'; ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(126,232,250,0.16)';
    ctx.beginPath(); ctx.arc(0, 0, 56 + Math.sin(time * 6) * 3, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (k.spin > 0) {
    ctx.save(); ctx.translate(k.x, k.y - 58);
    ctx.font = '30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('💫', Math.sin(time * 14) * 16, 0);
    ctx.restore();
  }
  // name plate
  ctx.save(); ctx.translate(k.x, k.y - 56);
  ctx.font = '800 19px system-ui, sans-serif';
  const w = ctx.measureText(k.name).width + 20;
  ctx.fillStyle = k.player ? 'rgba(255,207,63,0.95)' : 'rgba(16,18,26,0.72)';
  roundRect(ctx, -w / 2, -15, w, 28, 14); ctx.fill();
  ctx.fillStyle = k.player ? '#14161c' : '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(k.player ? '▼ YOU' : k.name, 0, 1);
  ctx.restore();
}

function fmtTime(sec) {
  if (sec == null) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function drawHud(ctx, state, W, H) {
  const { player, order, lap, totalLaps, raceTime, banner, countdown } = state;
  const pos = order.indexOf(player) + 1;
  ctx.textBaseline = 'middle';

  // position + lap, top left
  ctx.fillStyle = 'rgba(13,15,22,0.78)';
  roundRect(ctx, 22, 20, 252, 104, 18); ctx.fill();
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '900 58px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${pos}`, 42, 66);
  ctx.font = '900 25px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(['st', 'nd', 'rd'][pos - 1] || 'th', 42 + ctx.measureText(`${pos}`).width + 4, 84);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(lap, totalLaps)}/${totalLaps}`, 128, 50);
  ctx.font = '700 21px system-ui, sans-serif'; ctx.fillStyle = '#b9c4d8';
  ctx.fillText(fmtTime(raceTime), 128, 86);

  // standings tower, top right
  ctx.fillStyle = 'rgba(13,15,22,0.72)';
  roundRect(ctx, W - 232, 20, 210, 30 + order.length * 31, 16); ctx.fill();
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🏁 STANDINGS', W - 214, 42);
  order.forEach((k, i) => {
    const y = 74 + i * 31;
    if (k.player) {
      ctx.fillStyle = 'rgba(255,207,63,0.92)';
      roundRect(ctx, W - 222, y - 14, 190, 28, 9); ctx.fill();
    }
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.arc(W - 198, y, 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = k.player ? '#14161c' : '#ffffff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${k.name}${k.finished ? ' ✓' : ''}`, W - 182, y + 1);
  });

  // item slot, bottom left
  ctx.fillStyle = 'rgba(13,15,22,0.8)';
  roundRect(ctx, 22, H - 132, 110, 110, 20); ctx.fill();
  ctx.strokeStyle = player.item ? '#ffcf3f' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  roundRect(ctx, 22, H - 132, 110, 110, 20); ctx.stroke();
  ctx.textAlign = 'center';
  if (player.itemRoll > 0) {
    const icons = Object.values(ITEM_INFO);
    const icon = icons[Math.floor(state.time * 14) % icons.length].icon;
    ctx.font = '54px system-ui, sans-serif';
    ctx.fillText(icon, 77, H - 80);
  } else if (player.item) {
    ctx.font = '56px system-ui, sans-serif';
    ctx.fillText(ITEM_INFO[player.item].icon, 77, H - 88);
    ctx.fillStyle = '#ffcf3f';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(ITEM_INFO[player.item].label, 77, H - 40);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText('?', 77, H - 78);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('SPACE = USE', 77, H - 8 - 2);

  // speedometer, bottom right
  const kmh = Math.round(player.speed * 0.32);
  ctx.fillStyle = 'rgba(13,15,22,0.78)';
  roundRect(ctx, W - 196, H - 112, 174, 90, 18); ctx.fill();
  ctx.fillStyle = player.boost > 0 ? '#ff9f1c' : '#ffffff';
  ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`${kmh}`, W - 92, H - 66);
  ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#b9c4d8';
  ctx.fillText('km/h', W - 38, H - 50);
  if (player.boost > 0) {
    ctx.fillStyle = '#ff9f1c'; ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText('🔥 TURBO', W - 38, H - 96);
  }

  // minimap, bottom centre-right
  const mx = W - 430, my = H - 238, mw = 210, mh = 210;
  ctx.fillStyle = 'rgba(13,15,22,0.66)';
  roundRect(ctx, mx, my, mw, mh, 16); ctx.fill();
  const sx = v => mx + 18 + ((v + 1350) / 2700) * (mw - 36);
  const sy = v => my + 16 + ((v + 1050) / 2150) * (mh - 32);
  ctx.beginPath();
  LINE.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y)); });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = '#3c414d'; ctx.lineWidth = 4; ctx.stroke();
  for (const k of order) {
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.player ? 8 : 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = k.player ? '#ffffff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2.5; ctx.stroke();
  }

  if (state.wrongWay) {
    ctx.fillStyle = 'rgba(210,40,40,0.92)';
    roundRect(ctx, W / 2 - 170, 92, 340, 58, 16); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚠ WRONG WAY!', W / 2, 122);
  }
  if (banner && banner.until > state.time) {
    ctx.fillStyle = 'rgba(13,15,22,0.82)';
    const w = Math.max(360, banner.text.length * 25);
    roundRect(ctx, W / 2 - w / 2, 168, w, 66, 18); ctx.fill();
    ctx.fillStyle = '#ffcf3f';
    ctx.font = '900 38px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(banner.text, W / 2, 202);
  }
  if (countdown != null) {
    ctx.fillStyle = 'rgba(10,10,16,0.35)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = countdown === 0 ? '#7ee081' : '#ffcf3f';
    ctx.font = '900 190px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 14;
    const label = countdown === 0 ? 'GO!' : `${countdown}`;
    ctx.strokeText(label, W / 2, H / 2 - 40);
    ctx.fillText(label, W / 2, H / 2 - 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('8 karts · 3 laps · items on — finish FIRST!', W / 2, H / 2 + 84);
  }
}

export function drawRace(ctx, state, W, H) {
  const player = state.player;
  const zoom = state.zoom || 0.92;
  const cam = { x: player.x, y: player.y, w: W / zoom, h: H / zoom };
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  // look a little ahead of the kart
  ctx.translate(-player.x - Math.cos(player.angle) * 90, -player.y - Math.sin(player.angle) * 90);
  drawScenery(ctx, cam);
  drawTrack(ctx);
  drawPickups(ctx, state.world, state.time);
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, state.time);
  ctx.restore();

  // warm sunset vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(255,150,60,0)');
  vig.addColorStop(1, 'rgba(90,30,60,0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  drawHud(ctx, state, W, H);
}

export function drawResults(ctx, state, W, H) {
  ctx.fillStyle = 'rgba(10,10,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  const pos = state.order.indexOf(state.player) + 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '90px system-ui, sans-serif';
  ctx.fillText(pos === 1 ? '🏆' : pos <= 3 ? '🏅' : '🏁', W / 2, 118);
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(pos === 1 ? 'YOU WIN THE SUNSET BAY GP!' : `FINISHED ${pos}${['st', 'nd', 'rd'][pos - 1] || 'th'} OF 8`, W / 2, 196);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillText(`Your time ${fmtTime(state.player.finishTime)} · best lap ${fmtTime(state.bestLap)}`, W / 2, 244);
  state.order.forEach((k, i) => {
    const y = 300 + i * 42;
    if (k.player) {
      ctx.fillStyle = 'rgba(255,207,63,0.92)';
      roundRect(ctx, W / 2 - 300, y - 19, 600, 38, 12); ctx.fill();
    }
    ctx.fillStyle = k.body;
    ctx.beginPath(); ctx.arc(W / 2 - 258, y, 12, 0, TAU); ctx.fill();
    ctx.fillStyle = k.player ? '#14161c' : '#ffffff';
    ctx.font = '800 25px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${k.name}`, W / 2 - 232, y + 1);
    ctx.textAlign = 'right';
    ctx.fillText(k.finishTime != null ? fmtTime(k.finishTime) : 'still racing…', W / 2 + 272, y + 1);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#b9c4d8';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText('Press R to race again', W / 2, H - 44);
}
