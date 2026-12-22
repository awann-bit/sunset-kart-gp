// Sunset Bay circuit: a closed Catmull-Rom loop sampled into a racing line.
// Every other module asks this file where the road is; nobody re-derives it.

export const ROAD_HALF = 155;          // half the asphalt width, world units
export const SAMPLES = 720;            // racing-line samples around the loop

const CONTROL = [
  [0, -760], [520, -820], [980, -560], [1160, -80], [880, 300],
  [1010, 720], [560, 980], [60, 830], [-430, 1010], [-950, 760],
  [-880, 230], [-1180, -260], [-760, -680], [-330, -600],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Build the sampled centreline once: position, tangent, normal, arc length.
export const LINE = (() => {
  const pts = [];
  const n = CONTROL.length;
  const per = Math.floor(SAMPLES / n);
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) pts.push(catmull(p0, p1, p2, p3, j / per));
  }
  const line = pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    let tx = nx - px, ty = ny - py;
    const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    return { x, y, tx, ty, nx: -ty, ny: tx, s: 0, curve: 0 };
  });
  let total = 0;
  for (let i = 0; i < line.length; i++) {
    const a = line[i], b = line[(i + 1) % line.length];
    a.seg = Math.hypot(b.x - a.x, b.y - a.y);
    a.s = total; total += a.seg;
  }
  for (let i = 0; i < line.length; i++) {
    const a = line[(i - 6 + line.length) % line.length];
    const b = line[(i + 6) % line.length];
    a.curve = Math.abs(Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx));
    if (a.curve > Math.PI) a.curve = 2 * Math.PI - a.curve;
  }
  line.total = total;
  return line;
})();

export const TRACK_LENGTH = LINE.total;

// Point at arc distance `s` (wraps), shifted sideways by `lat`.
export function pointAt(s, lat = 0) {
  const L = TRACK_LENGTH;
  let d = ((s % L) + L) % L;
  // binary search the sample whose arc length brackets d
  let lo = 0, hi = LINE.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (LINE[mid].s <= d) lo = mid; else hi = mid - 1;
  }
  const a = LINE[lo], b = LINE[(lo + 1) % LINE.length];
  const f = a.seg ? (d - a.s) / a.seg : 0;
  const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
  return {
    x: x + a.nx * lat, y: y + a.ny * lat,
    tx: a.tx, ty: a.ty, nx: a.nx, ny: a.ny,
    angle: Math.atan2(a.ty, a.tx), index: lo, curve: a.curve,
  };
}

// Nearest centreline sample to (x,y), searching a window around `hint`
// so a kart can never teleport its progress across the infield.
export function nearestOnTrack(x, y, hint) {
  const n = LINE.length;
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = ((hint + k) % n + n) % n;
    const dx = x - LINE[i].x, dy = y - LINE[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const p = LINE[best];
  const lat = (x - p.x) * p.nx + (y - p.y) * p.ny;
  return { index: best, s: p.s, lat, dist: Math.sqrt(bestD), angle: Math.atan2(p.ty, p.tx), curve: p.curve };
}

// Item-box rows and scenery anchors, as fractions of a lap.
export const ITEM_ROWS = [0.16, 0.38, 0.58, 0.82];
export const BOOST_PADS = [0.27, 0.68];
