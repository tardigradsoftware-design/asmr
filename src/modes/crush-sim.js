// Crush & Split: a hydraulic press slams into a glass. Every ball caught under it is
// crushed and bursts into 3 smaller balls. The count climbs 1, 3, 9 … into thousands
// until the glass is full. Verlet physics with a spatial grid; deterministic.

import { makeRand } from './common.js';

export const GLASS = { x0: 70, x1: 650, y0: 330, y1: 1000, corner: 70 };
export const PLATE = { half: 140, rest: 420, low: GLASS.y1 - 14 };
export const DT = 1 / 60;
export const floorY = (x) => GLASS.y1 - Math.min(40, Math.abs(x - 360) * 0.14);
const SUB = 2, G = 1500, CAP = 15000;
export const PRESS = { down: 0.32, hold: 0.06, up: 0.42 };

// Press start times: slow at first, then faster.
export function pressTimes(total = 60) {
  const out = [];
  let t = 1.2;
  while (t < total) { out.push(t); t += Math.max(0.95, 2.1 - out.length * 0.09); }
  return out;
}

// Plate bottom height at time t, and whether it is moving down.
export function plateAt(times, t) {
  let lo = 0, hi = times.length - 1, k = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (times[m] <= t) { k = m; lo = m + 1; } else hi = m - 1; }
  if (k < 0) return { y: PLATE.rest, k: -1, phase: 'idle' };
  const u = t - times[k], span = PLATE.low - PLATE.rest;
  if (u < PRESS.down) { const e = (u / PRESS.down) ** 2; return { y: PLATE.rest + span * e, k, phase: 'down' }; }
  if (u < PRESS.down + PRESS.hold) return { y: PLATE.low, k, phase: 'hold' };
  if (u < PRESS.down + PRESS.hold + PRESS.up) { const e = (u - PRESS.down - PRESS.hold) / PRESS.up; return { y: PLATE.low - span * (1 - (1 - e) ** 2), k, phase: 'up' }; }
  return { y: PLATE.rest, k, phase: 'idle' };
}

export function initState(seed) {
  return {
    t: 0, n: 1, rs: seed, lastPress: -1, done: false, crushes: 0,
    x: new Float64Array(CAP).fill(0), y: new Float64Array(CAP), px: new Float64Array(CAP), py: new Float64Array(CAP),
    r: new Float32Array(CAP), gen: new Uint8Array(CAP),
    init: true,
  };
}

function seedBall(st) {
  st.x[0] = 250; st.y[0] = 700; st.px[0] = 247; st.py[0] = 700; st.r[0] = 18; st.gen[0] = 0;
}

export function cloneState(st) {
  return { ...st, x: st.x.slice(), y: st.y.slice(), px: st.px.slice(), py: st.py.slice(), r: st.r.slice(), gen: st.gen.slice() };
}

function rnd(st) {
  st.rs = (st.rs + 0x6d2b79f5) | 0;
  let t = Math.imul(st.rs ^ (st.rs >>> 15), 1 | st.rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Keeps a ball inside the glass (straight walls, rounded bottom corners).
function wall(st, i) {
  const r = st.r[i], { x0, x1, y1, corner: c } = GLASS;
  let x = st.x[i], y = st.y[i];
  if (y > y1 - c) {
    const cx = x < x0 + c ? x0 + c : x > x1 - c ? x1 - c : x;
    if (cx !== x) {
      const dx = x - cx, dy = y - (y1 - c), d = Math.hypot(dx, dy), lim = c - r;
      if (d > lim) { x = cx + (dx / d) * lim; y = y1 - c + (dy / d) * lim; }
    }
  }
  if (x < x0 + r) x = x0 + r;
  if (x > x1 - r) x = x1 - r;
  if (y < GLASS.y0 + r) y = GLASS.y0 + r; // closed lid
  // The floor dips toward the middle, so balls keep rolling back under the press.
  const fy = floorY(x);
  if (y > fy - r) {
    // Push out along the floor's normal, so the slope turns gravity into rolling.
    const k = Math.abs(x - 360) * 0.14 < 40 ? 0.14 * Math.sign(x - 360) : 0;
    const pen = (y - (fy - r)) / (1 + k * k);
    x -= k * pen; y -= pen;
    st.px[i] += (x - st.px[i]) * 0.04; // a little floor friction
  }
  st.x[i] = x; st.y[i] = y;
}

export function step(st, times, events) {
  if (st.init) { seedBall(st); st.init = false; }
  st.t += DT;
  const plate = plateAt(times, st.t);
  const h = DT / SUB;
  const { x, y, px, py, r } = st;
  let maxR = 4;
  for (let i = 0; i < st.n; i++) if (r[i] > maxR) maxR = r[i];
  const cell = Math.ceil(maxR * 2) + 1, gw = Math.ceil(700 / cell) + 2, gh = Math.ceil(1100 / cell) + 2;
  const head = new Int32Array(gw * gh), next = new Int32Array(st.n);
  for (let sub = 0; sub < SUB; sub++) {
    for (let i = 0; i < st.n; i++) {
      const vx = (x[i] - px[i]) * 0.993, vy = (y[i] - py[i]) * 0.993;
      px[i] = x[i]; py[i] = y[i];
      x[i] += vx; y[i] += vy + G * h * h;
    }
    head.fill(-1);
    for (let i = 0; i < st.n; i++) {
      const cx = Math.min(gw - 1, Math.max(0, Math.floor(x[i] / cell))), cy = Math.min(gh - 1, Math.max(0, Math.floor(y[i] / cell)));
      const k = cy * gw + cx; next[i] = head[k]; head[k] = i;
    }
    for (let i = 0; i < st.n; i++) {
      const cx = Math.min(gw - 1, Math.max(0, Math.floor(x[i] / cell))), cy = Math.min(gh - 1, Math.max(0, Math.floor(y[i] / cell)));
      for (let oy = -1; oy <= 1; oy++) {
        const yy = cy + oy; if (yy < 0 || yy >= gh) continue;
        for (let ox = -1; ox <= 1; ox++) {
          const xx = cx + ox; if (xx < 0 || xx >= gw) continue;
          for (let j = head[yy * gw + xx]; j >= 0; j = next[j]) {
            if (j <= i) continue;
            const dx = x[j] - x[i], dy = y[j] - y[i], m = r[i] + r[j], d2 = dx * dx + dy * dy;
            if (d2 >= m * m || d2 === 0) continue;
            const d = Math.sqrt(d2), o = (m - d) * 0.5, nx = dx / d, ny = dy / d;
            x[i] -= nx * o; y[i] -= ny * o; x[j] += nx * o; y[j] += ny * o;
          }
        }
      }
    }
    // The plate is solid: balls under it are pushed down, at its edges pushed aside.
    const pb = plate.y;
    for (let i = 0; i < st.n; i++) {
      if (y[i] - r[i] < pb && y[i] + r[i] > pb - 60 && Math.abs(x[i] - 360) < PLATE.half + r[i]) {
        const inside = PLATE.half + r[i] - Math.abs(x[i] - 360);
        if (inside < r[i] * 0.9) x[i] += Math.sign(x[i] - 360 || 1) * inside;
        else y[i] = pb + r[i];
      }
      wall(st, i);
    }
  }
  // Crush at the bottom of each stroke.
  if (plate.phase === 'hold' && st.lastPress !== plate.k) {
    st.lastPress = plate.k;
    const crushed = [];
    for (let i = 0; i < st.n; i++) if (Math.abs(x[i] - 360) < PLATE.half && y[i] > PLATE.low - 3 * r[i] - 6) crushed.push(i);
    const before = st.n;
    let made = 0;
    for (const i of crushed) {
      const nr = Math.max(2.4, r[i] * 0.8), g = st.gen[i] + 1;
      for (let k = 0; k < 3; k++) {
        const j = k === 0 ? i : st.n < CAP ? st.n++ : -1;
        if (j < 0) break;
        const side = rnd(st) < 0.5 ? -1 : 1;
        const sx = 360 + side * (PLATE.half + nr + rnd(st) * 30), sy = GLASS.y1 - nr - rnd(st) * 50;
        const vx = side * (1.5 + rnd(st) * 3.5), vy = -(1 + rnd(st) * 3.5);
        x[j] = sx; y[j] = sy; px[j] = sx - vx; py[j] = sy - vy; r[j] = nr; st.gen[j] = g;
        made++;
      }
    }
    st.crushes++;
    events.push({ t: st.t, type: 'crush', n: crushed.length, add: st.n - before, total: st.n, k: plate.k });
    if (st.n >= CAP * 0.97) st.done = true;
  }
}

// Whole run. Snapshots every second (sim time) for seeking.
export function simulate(seed, maxT = 50) {
  const times = pressTimes(maxT + 5);
  const st = initState(seed);
  const events = [], snaps = [cloneState(st)];
  let nextSnap = 1;
  // Top of the pile: when balls reach near the plate rest line, the glass is full.
  while (!st.done && st.t < maxT) {
    step(st, times, events);
    if (st.t >= nextSnap) { snaps.push(cloneState(st)); nextSnap += 1; }
    if ((st.n > 2000 && st.lastPress >= 0 && plateAt(times, st.t).phase === 'idle')) {
      // Full when many resting balls sit up near the press.
      let high = 0;
      for (let i = 0; i < st.n; i++) if (st.y[i] < PLATE.rest + 90 && Math.abs(st.y[i] - st.py[i]) < 0.5) high++;
      if (high > 250) st.done = true;
    }
  }
  // Let the last burst settle a moment.
  for (let k = 0; k < 90; k++) { step(st, [], []); if (st.t >= nextSnap) { snaps.push(cloneState(st)); nextSnap += 1; } }
  const last = events[events.length - 1];
  return { events, snaps, times, endT: st.t, finalT: last ? last.t : st.t, total: st.n };
}
