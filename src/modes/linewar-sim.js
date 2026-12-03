// Line War rules, no drawing. Teams bounce inside a ring. Each wall hit pins a fan of
// lines from the wall to the team's ball. A ball that crosses an enemy line cuts it.
// A team whose lines are all cut is out. The last team standing wins.
// Deterministic: same seed, same match. State can be copied for fast seeking.

export const ARENA = { cx: 360, cy: 610, R: 300 };
const DT = 1 / 60;

function rand(st) {
  st.rs = (st.rs + 0x6d2b79f5) | 0;
  let t = Math.imul(st.rs ^ (st.rs >>> 15), 1 | st.rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function initState(teamCount, seed, opts = {}) {
  const st = {
    t: 0, rs: (seed * 2654435761) | 0, done: false, winner: -1, endT: 0,
    speed: opts.speed || 330, grace: opts.grace ?? 10, fan: opts.fan || 40, maxLines: opts.maxLines || 500, r: opts.radius || 20,
    teams: [],
  };
  const { cx, cy, R } = ARENA;
  for (let i = 0; i < teamCount; i++) {
    const a = (i / teamCount) * Math.PI * 2 + rand(st) * 0.4;
    const d = R * 0.45;
    const dir = rand(st) * Math.PI * 2;
    st.teams.push({
      x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d,
      vx: Math.cos(dir), vy: Math.sin(dir),
      alive: true, had: true, lines: [], cuts: 0, outT: 0,
    });
    // Starting fan toward the nearest wall, so nobody starts with nothing to lose.
    const tm = st.teams[st.teams.length - 1];
    const n0 = opts.start || 70;
    for (let k = 0; k < n0; k++) tm.lines.push(a + (k / (n0 - 1) - 0.5) * 0.9);
  }
  return st;
}

export function cloneState(st) {
  return { ...st, teams: st.teams.map((tm) => ({ ...tm, lines: tm.lines.slice() })) };
}

// Squared distance from point P to segment AB, counting only the part of AB away from B.
function segDist2(px, py, ax, ay, bx, by, keep) {
  const dx = bx - ax, dy = by - ay;
  const L2 = dx * dx + dy * dy || 1;
  let u = ((px - ax) * dx + (py - ay) * dy) / L2;
  if (u > keep) return Infinity;
  if (u < 0) u = 0;
  const qx = ax + u * dx - px, qy = ay + u * dy - py;
  return qx * qx + qy * qy;
}

// Advances one fixed step. events: array that receives sound/visual events.
export function step(st, events) {
  const { cx, cy, R } = ARENA;
  const teams = st.teams;
  const sp = st.speed * (1 + st.t * 0.012);
  const r = st.r;
  st.t += DT;
  if (st.done) return;

  for (let i = 0; i < teams.length; i++) {
    const a = teams[i];
    if (!a.alive) continue;
    a.x += a.vx * sp * DT;
    a.y += a.vy * sp * DT;
    const dx = a.x - cx, dy = a.y - cy;
    const d = Math.hypot(dx, dy);
    if (d + r > R) {
      const nx = dx / d, ny = dy / d;
      a.x = cx + nx * (R - r);
      a.y = cy + ny * (R - r);
      const dot = a.vx * nx + a.vy * ny;
      a.vx -= 2 * dot * nx;
      a.vy -= 2 * dot * ny;
      // A small random turn keeps paths from repeating.
      const turn = (rand(st) - 0.5) * 0.5;
      const c = Math.cos(turn), s = Math.sin(turn);
      const vx = a.vx * c - a.vy * s, vy = a.vx * s + a.vy * c;
      const m = Math.hypot(vx, vy);
      a.vx = vx / m; a.vy = vy / m;
      if (a.vx * nx + a.vy * ny > -0.15) { a.vx -= nx * 0.6; a.vy -= ny * 0.6; const k = Math.hypot(a.vx, a.vy); a.vx /= k; a.vy /= k; }
      const hit = Math.atan2(ny, nx);
      const fanN = Math.max(3, Math.round(st.fan * (1 - Math.min(0.75, st.t / 120)) + rand(st) * 6));
      const width = 0.22 + rand(st) * 0.2;
      for (let k = 0; k < fanN; k++) a.lines.push(hit + (k / (fanN - 1) - 0.5) * width);
      if (a.lines.length > st.maxLines) a.lines.splice(0, a.lines.length - st.maxLines);
      a.had = true;
      events.push({ t: st.t, type: 'hit', team: i, n: fanN, x: a.x, y: a.y });
    }
  }

  // Ball to ball bounce.
  for (let i = 0; i < teams.length; i++) {
    const a = teams[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < teams.length; j++) {
      const b = teams[j];
      if (!b.alive) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 2 * r && d > 0) {
        const nx = dx / d, ny = dy / d;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) {
          a.vx -= rel * nx; a.vy -= rel * ny; b.vx += rel * nx; b.vy += rel * ny;
          for (const o of [a, b]) { const m = Math.hypot(o.vx, o.vy) || 1; o.vx /= m; o.vy /= m; }
          events.push({ t: st.t, type: 'clack', team: i, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        }
        const push = (2 * r - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      }
    }
  }

  // Cutting: a ball crossing an enemy line removes it.
  const cutR2 = (r * 0.95) ** 2;
  for (let i = 0; i < teams.length; i++) {
    const a = teams[i];
    if (!a.alive) continue;
    for (let j = 0; j < teams.length; j++) {
      if (j === i) continue;
      const b = teams[j];
      if (!b.alive || !b.lines.length) continue;
      const keep = 1 - (r * 2.2) / R;
      let removed = 0;
      for (let k = b.lines.length - 1; k >= 0; k--) {
        const ax = cx + Math.cos(b.lines[k]) * R, ay = cy + Math.sin(b.lines[k]) * R;
        if (segDist2(a.x, a.y, ax, ay, b.x, b.y, keep) < cutR2) {
          b.lines.splice(k, 1);
          removed++;
        }
      }
      if (removed) {
        a.cuts += removed;
        events.push({ t: st.t, type: 'cut', team: i, victim: j, n: removed, x: a.x, y: a.y });
        if (b.lines.length === 0 && st.t > st.grace) {
          b.alive = false;
          b.outT = st.t;
          events.push({ t: st.t, type: 'out', team: j, by: i, x: b.x, y: b.y });
        }
      }
    }
  }

  const alive = teams.filter((tm) => tm.alive);
  const limit = st.t > 75;
  if (alive.length <= 1 || limit) {
    let w = -1;
    teams.forEach((tm, i) => { if (tm.alive && (w < 0 || tm.lines.length > teams[w].lines.length)) w = i; });
    if (w < 0) w = 0;
    if (limit) teams.forEach((tm, i) => { if (i !== w && tm.alive) { tm.alive = false; tm.outT = st.t; events.push({ t: st.t, type: 'out', team: i, by: w, x: tm.x, y: tm.y }); } });
    st.done = true;
    st.winner = w;
    st.endT = st.t;
    events.push({ t: st.t, type: 'win', team: w, x: teams[w].x, y: teams[w].y });
  }
}

// Runs a whole match. Keeps a snapshot every `every` seconds for seeking.
export function simulate(teamCount, seed, opts = {}, every = 0.5) {
  const st = initState(teamCount, seed, opts);
  const events = [];
  const snaps = [cloneState(st)];
  let next = every;
  while (!st.done && st.t < 90) {
    step(st, events);
    if (st.t >= next) { snaps.push(cloneState(st)); next += every; }
  }
  return { events, snaps, endT: st.endT, winner: st.winner, every, dt: DT };
}
