// Line War rules, no drawing.
// The ring wall is split into evenly spaced slots. Each slot holds at most one line, from
// the wall to the ball of the team that owns it, so every line stands apart from the next.
// A wall hit claims a fan of slots around the hit point (taking any enemy slots there).
// Lines never cross: when two teams' lines meet, the one being swept into is cut.
// A team with no lines left is out (after a 3 second opening). Last team standing wins.
// Deterministic: same seed, same match. State can be copied for fast seeking.

export const ARENA = { cx: 360, cy: 610, R: 300 };
export const SLOTS = 160;
const DT = 1 / 60;
const TAU = Math.PI * 2;

function rand(st) {
  st.rs = (st.rs + 0x6d2b79f5) | 0;
  let t = Math.imul(st.rs ^ (st.rs >>> 15), 1 | st.rs);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const slotAngle = (k) => ((k + 0.5) / SLOTS) * TAU;
const slotOf = (a) => ((Math.floor(((a % TAU) + TAU) % TAU / TAU * SLOTS)) % SLOTS + SLOTS) % SLOTS;

export function initState(teamCount, seed, opts = {}) {
  const st = {
    t: 0, rs: (seed * 2654435761) | 0, done: false, winner: -1, endT: 0,
    speed: opts.speed || 290, grace: opts.grace ?? 3, fan: opts.fan || 14, r: opts.radius || 20,
    owner: new Int8Array(SLOTS).fill(-1), teams: [],
  };
  const { cx, cy, R } = ARENA;
  for (let i = 0; i < teamCount; i++) {
    const a = (i / teamCount) * TAU + rand(st) * 0.4;
    const dir = rand(st) * TAU;
    st.teams.push({ x: cx + Math.cos(a) * R * 0.45, y: cy + Math.sin(a) * R * 0.45, vx: Math.cos(dir), vy: Math.sin(dir), alive: true, count: 0, cuts: 0, outT: 0 });
    // Opening fan toward the nearest wall, so nobody starts with nothing to lose.
    claim(st, i, slotOf(a), opts.start || 30, null);
  }
  return st;
}

export function cloneState(st) {
  return { ...st, owner: st.owner.slice(), teams: st.teams.map((tm) => ({ ...tm })) };
}

function setOwner(st, k, team) {
  const prev = st.owner[k];
  if (prev === team) return;
  if (prev >= 0) st.teams[prev].count--;
  if (team >= 0) st.teams[team].count++;
  st.owner[k] = team;
}

// Claims n slots centred on slot h. Enemy slots inside the fan are cut.
function claim(st, team, h, n, events) {
  let added = 0, stolen = 0;
  for (let d = 0; d < n; d++) {
    const k = (h + (d % 2 ? (d + 1) / 2 : -d / 2) + SLOTS) % SLOTS;
    const o = st.owner[k];
    if (o === team) continue;
    if (o >= 0) { stolen++; st.teams[team].cuts++; }
    setOwner(st, k, team);
    added++;
  }
  if (events && stolen) {
    const a = slotAngle(h);
    events.push({ t: st.t, type: 'cut', team, victim: -1, n: stolen, x: ARENA.cx + Math.cos(a) * ARENA.R, y: ARENA.cy + Math.sin(a) * ARENA.R });
  }
  return added;
}

// Where the ray from (ax,ay) through (bx,by) leaves the ring.
function exitSlot(ax, ay, bx, by) {
  const { cx, cy, R } = ARENA;
  let dx = bx - ax, dy = by - ay;
  const L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L;
  const ox = ax - cx, oy = ay - cy;
  const b = ox * dx + oy * dy;
  const c = ox * ox + oy * oy - R * R;
  const s = -b + Math.sqrt(Math.max(0, b * b - c));
  return slotOf(Math.atan2(oy + dy * s, ox + dx * s));
}

function segHit(px, py, qx, qy, ux, uy, vx, vy) {
  const rx = qx - px, ry = qy - py, sx = vx - ux, sy = vy - uy;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((ux - px) * sy - (uy - py) * sx) / den;
  const u = ((ux - px) * ry - (uy - py) * rx) / den;
  if (t <= 0 || t >= 1 || u <= 0 || u >= 1) return null;
  return { t, u, x: px + t * rx, y: py + t * ry };
}

function wallPoint(k) {
  const a = slotAngle(k);
  return [ARENA.cx + Math.cos(a) * ARENA.R, ARENA.cy + Math.sin(a) * ARENA.R];
}

// Advances one fixed step. events: array that receives sound/visual events.
export function step(st, events) {
  const { cx, cy, R } = ARENA;
  const teams = st.teams;
  const sp = st.speed * (1 + st.t * 0.01);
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
      const n = Math.round(st.fan * (1 - Math.min(0.6, st.t / 120)) + rand(st) * 8);
      const added = claim(st, i, slotOf(Math.atan2(ny, nx)), n, events);
      events.push({ t: st.t, type: 'hit', team: i, n: added, x: a.x, y: a.y });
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

  // Crossing lines. Seen from ball A, B's line from slot q to ball B covers the wall arc
  // between q and the point where the ray A->B leaves the ring. Every A line anchored in
  // that arc crosses it. The line whose ball is nearer the crossing is the one sweeping,
  // so it survives and the other is cut.
  const owner = st.owner;
  const tally = new Map();
  for (let q = 0; q < SLOTS; q++) {
    const bi = owner[q];
    if (bi < 0) continue;
    const B = teams[bi];
    const [qx, qy] = wallPoint(q);
    for (let ai = 0; ai < teams.length && owner[q] === bi; ai++) {
      if (ai === bi) continue;
      const A = teams[ai];
      if (!A.alive || A.count === 0) continue;
      const e = exitSlot(A.x, A.y, B.x, B.y);
      const cross = (qx - A.x) * (B.y - A.y) - (qy - A.y) * (B.x - A.x);
      const dir = cross < 0 ? -1 : 1;
      const span = dir > 0 ? (e - q + SLOTS) % SLOTS : (q - e + SLOTS) % SLOTS;
      for (let s = 1, p = q; s <= span; s++) {
        p = (p + dir + SLOTS) % SLOTS;
        if (owner[p] !== ai) continue;
        const [px, py] = wallPoint(p);
        const hit = segHit(px, py, A.x, A.y, qx, qy, B.x, B.y);
        if (!hit) continue;
        // hit.t: share of A's line from the wall; hit.u: share of B's line from the wall.
        const winA = hit.t > hit.u;
        const loserSlot = winA ? q : p;
        const w = winA ? ai : bi, l = winA ? bi : ai;
        setOwner(st, loserSlot, -1);
        teams[w].cuts++;
        const key = w * 16 + l;
        const g = tally.get(key) || { n: 0, x: 0, y: 0 };
        g.n++; g.x = hit.x; g.y = hit.y;
        tally.set(key, g);
        if (winA) break;
      }
    }
  }
  for (const [key, g] of tally) events.push({ t: st.t, type: 'cut', team: key >> 4, victim: key & 15, n: g.n, x: g.x, y: g.y });

  for (let i = 0; i < teams.length; i++) {
    const tm = teams[i];
    if (tm.alive && tm.count === 0 && st.t > st.grace) {
      tm.alive = false;
      tm.outT = st.t;
      events.push({ t: st.t, type: 'out', team: i, x: tm.x, y: tm.y });
    }
  }

  const alive = teams.filter((tm) => tm.alive);
  const limit = st.t > 75;
  if (alive.length <= 1 || limit) {
    let w = -1;
    teams.forEach((tm, i) => { if (tm.alive && (w < 0 || tm.count > teams[w].count)) w = i; });
    if (w < 0) w = 0;
    if (limit) teams.forEach((tm, i) => { if (i !== w && tm.alive) { tm.alive = false; tm.outT = st.t; events.push({ t: st.t, type: 'out', team: i, x: tm.x, y: tm.y }); } });
    st.done = true;
    st.winner = w;
    st.endT = st.t;
    events.push({ t: st.t, type: 'win', team: w, x: teams[w].x, y: teams[w].y });
  }
}

// Tries seeds from `seed` on until a match lasts between min and max seconds,
// so every video has a watchable length. Same input, same pick.
export function simulateFit(teamCount, seed, opts = {}, min = 15, max = 45) {
  let best = null;
  for (let k = 0; k < 16; k++) {
    const res = simulate(teamCount, seed + k * 7919, opts);
    if (res.endT >= min && res.endT <= max) return res;
    if (!best || Math.abs(res.endT - 28) < Math.abs(best.endT - 28)) best = res;
  }
  return best;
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

// Drama score of a finished match, from its snapshots. Rewards lead changes, a winner
// who was behind at some point (comeback), time spent neck and neck, and a length near 30s.
export function dramaScore(res) {
  const { snaps, endT, winner } = res;
  if (endT < 15 || endT > 45) return -100 + Math.min(endT, 45 - Math.abs(endT - 30));
  let leader = -1, changes = 0, close = 0, worst = 1, n = 0;
  for (const s of snaps) {
    if (s.t < 3) continue;
    const alive = s.teams.filter((tm) => tm.alive && tm.count > 0);
    if (alive.length < 2) continue;
    const sorted = alive.map((tm) => tm.count).sort((a, b) => b - a);
    const total = sorted.reduce((a, b) => a + b, 0);
    // A lead change counts only when the new leader is clearly ahead, not on a flicker.
    let top = 0;
    s.teams.forEach((tm, i) => { if (tm.alive && tm.count > s.teams[top].count) top = i; });
    if (leader < 0 || !s.teams[leader].alive) leader = top;
    else if (top !== leader && s.teams[top].count > s.teams[leader].count * 1.2) { changes++; leader = top; }
    if (sorted[1] >= sorted[0] * 0.75) close++;
    const w = s.teams[winner];
    if (w.alive) worst = Math.min(worst, (w.count / total) * alive.length);
    n++;
  }
  const comeback = Math.max(0, 1 - worst); // 1 = winner nearly wiped out at some point
  return Math.min(changes, 6) * 2 + comeback * 12 + (n ? close / n : 0) * 6 - Math.abs(endT - 30) * 0.15;
}

// Plays many seeds and keeps the most dramatic match. Same input, same pick.
export function simulateDrama(teamCount, seed, opts = {}, tries = teamCount > 4 ? 10 : 16) {
  let best = null, bestScore = -Infinity;
  for (let k = 0; k < tries; k++) {
    const res = simulate(teamCount, seed + k * 7919, opts);
    const sc = dramaScore(res);
    if (sc > bestScore) { best = res; bestScore = sc; }
  }
  best.drama = bestScore;
  return best;
}
