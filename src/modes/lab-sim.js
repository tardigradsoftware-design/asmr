// Machine Lab physics. Balls fly at a steady speed inside an arena (no gravity).
// A machine made of moving capsules catches them; a ball squeezed from two opposite
// sides is crushed and comes back as several copies. When the count (or the time) is
// reached the arena bursts. Deterministic: same settings, same video.

export const C = { x: 360, y: 700 };
export const DT = 1 / 120; // physics step; two per recorded frame
const SMASH = 200; // px/s a part must move into a ball to smash it
const TAU = Math.PI * 2;

// ---------- Arenas: closed outlines (lists of points), about 300 px from the centre.
function poly(n, r, rot = -Math.PI / 2) { const p = []; for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; p.push([C.x + Math.cos(a) * r, C.y + Math.sin(a) * r]); } return p; }
function rounded(w, h, rad, seg = 6) {
  const p = [], cs = [[w / 2 - rad, -h / 2 + rad, -Math.PI / 2], [w / 2 - rad, h / 2 - rad, 0], [-w / 2 + rad, h / 2 - rad, Math.PI / 2], [-w / 2 + rad, -h / 2 + rad, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let k = 0; k <= seg; k++) { const a = a0 + (k / seg) * (Math.PI / 2); p.push([C.x + cx + Math.cos(a) * rad, C.y + cy + Math.sin(a) * rad]); }
  return p;
}
export const ARENAS = {
  circle: { label: 'Çember', pts: () => poly(72, 305) },
  square: { label: 'Kare', pts: () => rounded(580, 580, 8, 2) },
  rounded: { label: 'Yuvarlak kare', pts: () => rounded(580, 580, 90) },
  tall: { label: 'Uzun kapsül', pts: () => rounded(520, 680, 200, 10) },
  hexagon: { label: 'Altıgen', pts: () => poly(6, 320, 0) },
  octagon: { label: 'Sekizgen', pts: () => poly(8, 315, Math.PI / 8) },
  pentagon: { label: 'Beşgen', pts: () => poly(5, 330) },
  triangle: { label: 'Üçgen', pts: () => poly(3, 380, -Math.PI / 2).map(([x, y]) => [x, y + 60]) },
  diamond: { label: 'Elmas', pts: () => poly(4, 340, -Math.PI / 2) },
  star: { label: 'Yıldız', pts: () => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 190 : 345; p.push([C.x + Math.cos(a) * r, C.y + Math.sin(a) * r]); } return p; } },
  heart: { label: 'Kalp', pts: () => { const p = []; for (let i = 0; i < 80; i++) { const t = (i / 80) * TAU; const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); p.push([C.x + x * 19, C.y + y * 19 - 20]); } return p; } },
  cross: { label: 'Artı', pts: () => { const a = 300, b = 120; return [[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]].map(([x, y]) => [C.x + x, C.y + y]); } },
  flower: { label: 'Çiçek', pts: () => { const p = []; for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU, r = 270 + 40 * Math.cos(6 * a); p.push([C.x + Math.cos(a) * r, C.y + Math.sin(a) * r]); } return p; } },
};

// ---------- Machines: capsules {ax, ay, bx, by, r} as a function of time.
// u: 0..1 position in the machine's cycle. Slam profile: fast close, short hold, slow open.
function slam(u) { if (u < 0.28) return (u / 0.28) ** 2; if (u < 0.36) return 1; return 1 - (u - 0.36) / 0.64; }
const cap = (ax, ay, bx, by, r, b = 0) => ({ ax, ay, bx, by, r, b }); // b: which rigid body
function rot(px, py, a, ox = C.x, oy = C.y) { const c = Math.cos(a), s = Math.sin(a), dx = px - ox, dy = py - oy; return [ox + dx * c - dy * s, oy + dx * s + dy * c]; }
function rotCap(cp, a, ox, oy) { const [ax, ay] = rot(cp.ax, cp.ay, a, ox, oy), [bx, by] = rot(cp.bx, cp.by, a, ox, oy); return cap(ax, ay, bx, by, cp.r, cp.b); }
// S-shaped hook as a chain of capsules around (ox, oy).
function hook(ox, oy, a, size, r, flip = 1, body = 0) {
  const pts = [];
  for (let k = 0; k <= 8; k++) { const t = -1 + (2 * k) / 8; pts.push([ox + t * size, oy + flip * Math.sin(t * Math.PI) * size * 0.35]); }
  const out = [];
  for (let k = 0; k < pts.length - 1; k++) out.push(rotCap(cap(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], r, body), a, ox, oy));
  return out;
}

export const MACHINES = {
  rams: { label: 'İkiz Pres', period: 1.8, parts(t, P) { const g = 360 - 376 * slam((t / P) % 1); return [cap(C.x - g / 2 - 26, C.y - 170, C.x - g / 2 - 26, C.y + 170, 26, 0), cap(C.x + g / 2 + 26, C.y - 170, C.x + g / 2 + 26, C.y + 170, 26, 1)]; } },
  quad: { label: 'Dörtlü Kapan', period: 2.4, parts(t, P) { const d = 250 - 205 * slam((t / P) % 1), out = []; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, cx = C.x + Math.cos(a) * d, cy = C.y + Math.sin(a) * d, tx = -Math.sin(a) * 70, ty = Math.cos(a) * 70; out.push(cap(cx - tx, cy - ty, cx + tx, cy + ty, 20, k)); } return out; } },
  fork: { label: 'Boru ve Çatal', period: 1.1, parts(t, P) { const x = C.x - 230 + 330 * slam((t / P) % 1); return [cap(C.x - 420, C.y, x, C.y, 44), cap(C.x + 150, C.y - 130, C.x + 150, C.y + 130, 18, 1), cap(C.x + 150, C.y - 130, C.x - 20, C.y - 130, 14, 1), cap(C.x + 150, C.y + 130, C.x - 20, C.y + 130, 14, 1)]; } },
  revolver: { label: 'Döner Kol', period: 3.8, parts(t, P) { const a = (t / P) * TAU, out = [rotCap(cap(C.x + 20, C.y, C.x + 270, C.y, 16), a, C.x, C.y)]; for (let k = 0; k < 4; k++) { const b = (k / 4) * TAU + 0.4; out.push(cap(C.x + Math.cos(b) * 130, C.y + Math.sin(b) * 130, C.x + Math.cos(b) * 250, C.y + Math.sin(b) * 250, 12, 1 + k)); } out.push(cap(C.x, C.y, C.x, C.y, 30)); return out; } },
  chevrons: { label: 'Çapraz V', period: 4.0, parts(t, P) { const u = (t / P) % 1, s = Math.sin(u * TAU) * 230; const v = (x, d, b) => [cap(x, C.y - 130, x + d * 90, C.y, 16, b), cap(x + d * 90, C.y, x, C.y + 130, 16, b)]; return [...v(C.x - 60 + s, 1, 0), ...v(C.x + 60 - s, -1, 1)]; } },
  bigpress: { label: 'Dev Pres', period: 2.8, parts(t, P) { const y = C.y - 250 + 470 * slam((t / P) % 1); return [cap(C.x - 150, y, C.x + 150, y, 30), cap(C.x, C.y - 700, C.x, y, 14)]; } },
  hooks: { label: 'Kanca Ezici', period: 2.6, parts(t, P) { const a = (t / P) * TAU; return [...hook(C.x, C.y, a, 170, 15, 1, 0), ...hook(C.x, C.y, -a, 170, 15, -1, 1)]; } },
  cornerhooks: { label: 'Köşe Kancaları', period: 2.8, parts(t, P) { const a = (t / P) * TAU, out = []; for (let k = 0; k < 4; k++) { const b = Math.PI / 4 + (k * Math.PI) / 2; out.push(...hook(C.x + Math.cos(b) * 140, C.y + Math.sin(b) * 140, (k % 2 ? -a : a) + b, 140, 14, 1, k)); } return out; } },
  scoops: { label: 'İkiz Kürek', period: 1.9, parts(t, P) { const a = (t / P) * TAU; return [rotCap(cap(C.x - 250, C.y, C.x + 4, C.y, 14, 0), a, C.x - 125, C.y), rotCap(cap(C.x - 4, C.y, C.x + 250, C.y, 14, 1), -a, C.x + 125, C.y)]; } },
  wallarms: { label: 'Duvar Kolları', period: 2.0, parts(t, P) { const u = (t / P) % 1, l = slam(Math.min(1, u * 2)), r = slam(Math.max(0, u * 2 - 1)); return [cap(C.x - 320, C.y - 40, C.x - 320 + 600 * (u < 0.5 ? l : 0), C.y - 40, 28, 0), cap(C.x + 320, C.y + 40, C.x + 320 - 600 * (u >= 0.5 ? r : 0), C.y + 40, 28, 1)]; } },
  beatarms: { label: 'Ritim Kolları', period: 3.4, parts(t, P) { const a = (t / P) * TAU; const L = (ang, b) => [rotCap(cap(C.x + 30, C.y, C.x + 220, C.y, 15, b), ang, C.x, C.y), rotCap(cap(C.x + 220, C.y, C.x + 220, C.y + 90, 15, b), ang, C.x, C.y)]; return [...L(a, 0), ...L(-a + Math.PI, 1)]; } },
  hawk: { label: 'Şahin', period: 1.25, parts(t, P) { const k = slam((t / P) % 1), a = -0.2 + k * 0.9; const L = rotCap(cap(C.x - 280, C.y + 200, C.x + 60, C.y + 200, 22, 0), -a, C.x - 280, C.y + 200), R = rotCap(cap(C.x + 280, C.y + 200, C.x - 60, C.y + 200, 22, 1), a, C.x + 280, C.y + 200); return [L, R]; } },
  spinhooks: { label: 'Dönen Kancalar', period: 1.6, parts(t, P) { const a = (t / P) * TAU; return [...hook(C.x - 75, C.y, a, 150, 14, 1, 0), ...hook(C.x + 75, C.y, -a, 150, 14, -1, 1)]; } },
  gears: { label: 'Dişli Kancalar', period: 1.9, parts(t, P) { const a = (t / P) * TAU; return [...hook(C.x - 135, C.y, a, 150, 14, 1, 0), ...hook(C.x + 135, C.y, -a + Math.PI, 150, 14, 1, 1)]; } },
};

// ---------- Simulation state.
export function createSim(o) {
  const CAP = o.cap || 5000;
  const R = o.radius, S = o.speed;
  const arenaPts = ARENAS[o.arena].pts();
  const walls = arenaPts.map((p, i) => { const q = arenaPts[(i + 1) % arenaPts.length]; return cap(p[0], p[1], q[0], q[1], 3); });
  const machine = MACHINES[o.machine];
  const period = machine.period / o.machineSpeed;
  const st = {
    t: 0, n: 0, lastCrush: 0, nudgeT: 0, rs: (o.seed * 2654435761) | 0, burstT: -1, events: [],
    x: new Float64Array(CAP), y: new Float64Array(CAP), vx: new Float64Array(CAP), vy: new Float64Array(CAP),
    g: new Uint16Array(CAP), team: new Uint8Array(CAP), immune: new Float32Array(CAP),
  };
  const rand = () => { st.rs = (st.rs + 0x6d2b79f5) | 0; let t = Math.imul(st.rs ^ (st.rs >>> 15), 1 | st.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const inside = (x, y) => { let c = false; for (let i = 0, j = arenaPts.length - 1; i < arenaPts.length; j = i++) { const [xi, yi] = arenaPts[i], [xj, yj] = arenaPts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  function add(x, y, a, g, team) {
    if (st.n >= CAP) return -1;
    const i = st.n++;
    st.x[i] = x; st.y[i] = y; st.vx[i] = Math.cos(a) * S; st.vy[i] = Math.sin(a) * S; st.g[i] = g; st.team[i] = team; st.immune[i] = 0.35;
    return i;
  }
  // Start balls in free spots.
  for (let k = 0; k < o.start; k++) {
    for (let tries = 0; tries < 50; tries++) {
      const x = C.x + (rand() - 0.5) * 500, y = C.y + (rand() - 0.5) * 500;
      if (inside(x, y) && !hitsMachine(x, y, 0)) { add(x, y, rand() * TAU, 0, k % Math.max(1, o.teams || 1)); break; }
    }
  }
  function hitsMachine(x, y, t) { for (const p of machine.parts(t, period)) if (segDist(x, y, p) < p.r + R + 10) return true; return false; }

  let prevParts = machine.parts(0, period);
  function step() {
    st.t += DT;
    const t = st.t, bursting = st.burstT >= 0;
    const parts = bursting ? [] : machine.parts(t, period);
    const n = st.n, x = st.x, y = st.y, vx = st.vx, vy = st.vy;
    for (let i = 0; i < n; i++) { x[i] += vx[i] * DT; y[i] += vy[i] * DT; if (st.immune[i] > 0) st.immune[i] -= DT; }
    // Ball-ball: equal-mass elastic bounce, using a grid.
    const cell = R * 2 + 1, gw = 32, gh = 40, head = new Int32Array(gw * gh).fill(-1), next = new Int32Array(n);
    for (let i = 0; i < n; i++) { const cx = Math.min(gw - 1, Math.max(0, Math.floor((x[i] - 40) / cell))), cy = Math.min(gh - 1, Math.max(0, Math.floor((y[i] - 280) / cell))); const k = cy * gw + cx; next[i] = head[k]; head[k] = i; }
    if (!bursting || true) for (let i = 0; i < n; i++) {
      const cx = Math.min(gw - 1, Math.max(0, Math.floor((x[i] - 40) / cell))), cy = Math.min(gh - 1, Math.max(0, Math.floor((y[i] - 280) / cell)));
      for (let oy = -1; oy <= 1; oy++) { const yy = cy + oy; if (yy < 0 || yy >= gh) continue; for (let ox = -1; ox <= 1; ox++) { const xx = cx + ox; if (xx < 0 || xx >= gw) continue;
        for (let j = head[yy * gw + xx]; j >= 0; j = next[j]) {
          if (j <= i) continue;
          const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy, m = 2 * R;
          if (d2 >= m * m || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o2 = (m - d) / 2;
          x[i] -= nx * o2; y[i] -= ny * o2; x[j] += nx * o2; y[j] += ny * o2;
          const rel = (vx[i] - vx[j]) * nx + (vy[i] - vy[j]) * ny;
          if (rel > 0) { vx[i] -= rel * nx; vy[i] -= rel * ny; vx[j] += rel * nx; vy[j] += rel * ny; }
        } } }
    }
    // Walls and machine. Contacts are kept per ball to spot a squeeze.
    const crushed = [];
    for (let i = 0; i < n; i++) {
      // Caught between two different bodies (two machine parts, or a part and the wall).
      let firstBody = -2, squeezed = false;
      if (!bursting) for (const p of parts) {
        if (segDist(x[i], y[i], p) >= R + p.r - 1) continue;
        if (firstBody === -2) firstBody = p.b; else if (p.b !== firstBody) squeezed = true;
      }
      if (!bursting && firstBody !== -2 && !squeezed) for (const w of walls) if (segDist(x[i], y[i], w) < R + w.r) { squeezed = true; break; }
      let c1x = 0, c1y = 0, has1 = false, fromMachine = false;
      const touch = (nx, ny, mach) => {
        if (!has1) { c1x = nx; c1y = ny; has1 = true; fromMachine = mach; return; }
        if ((mach || fromMachine) && nx * c1x + ny * c1y < -0.55) squeezed = true;
      };
      if (!bursting) for (const w of walls) {
        const q = closest(x[i], y[i], w), dx = x[i] - q[0], dy = y[i] - q[1], d = Math.hypot(dx, dy);
        if (d >= R + w.r || d === 0) continue;
        // Normal points to the arena's inside.
        let nx = dx / d, ny = dy / d;
        if (!inside(q[0] + nx * 2, q[1] + ny * 2)) { nx = -nx; ny = -ny; }
        const pen = R + w.r - (inside(x[i], y[i]) ? d : -d);
        x[i] += nx * pen; y[i] += ny * pen;
        const vn = vx[i] * nx + vy[i] * ny; if (vn < 0) { vx[i] -= 2 * vn * nx; vy[i] -= 2 * vn * ny; }
        touch(nx, ny, false);
      }
      for (let pi = 0; pi < parts.length; pi++) {
        const p = parts[pi], q = closest(x[i], y[i], p), dx = x[i] - q[0], dy = y[i] - q[1], d = Math.hypot(dx, dy) || 1e-6;
        if (d >= R + p.r) continue;
        const nx = dx / d, ny = dy / d, pen = R + p.r - d;
        // Part velocity at the contact, from the previous step.
        const pp = prevParts[pi] || p, u = q[2];
        const pvx = ((p.ax - pp.ax) * (1 - u) + (p.bx - pp.bx) * u) / DT, pvy = ((p.ay - pp.ay) * (1 - u) + (p.by - pp.by) * u) / DT;
        x[i] += nx * pen; y[i] += ny * pen;
        const rvx = vx[i] - pvx, rvy = vy[i] - pvy, vn = rvx * nx + rvy * ny;
        if (vn < 0) { vx[i] = rvx - 2 * vn * nx + pvx; vy[i] = rvy - 2 * vn * ny + pvy; }
        touch(nx, ny, true);
        if (pen > R * 0.9) squeezed = true;
        // Smash: the part hits the ball fast (slow return strokes do not count).
        if (pvx * -nx + pvy * -ny < -SMASH) squeezed = true;
      }
      // A part can shove a ball through the wall; put it back inside.
      if (!bursting && !inside(x[i], y[i])) {
        let best = 1e9, bx = C.x, by = C.y;
        for (const w of walls) { const q = closest(x[i], y[i], w), d = Math.hypot(x[i] - q[0], y[i] - q[1]); if (d < best) { best = d; bx = q[0]; by = q[1]; } }
        const dx = C.x - bx, dy = C.y - by, d = Math.hypot(dx, dy) || 1;
        x[i] = bx + (dx / d) * (R + 4); y[i] = by + (dy / d) * (R + 4); squeezed = true;
      }
      if (squeezed && st.immune[i] <= 0 && !bursting) crushed.push(i);
      // Keep a steady speed so the arena never goes quiet.
      const sp = Math.hypot(vx[i], vy[i]) || 1, want = bursting ? sp : sp + (S - sp) * 0.04;
      vx[i] *= want / sp; vy[i] *= want / sp;
    }
    prevParts = parts;
    // While only a few balls are left in play and nothing gets crushed, aim one at the
    // machine now and then, so a lone ball never circles forever in a safe lane.
    if (!bursting && st.n <= 3 && t - st.lastCrush > 1.2 && t - st.nudgeT > 0.8) {
      st.nudgeT = t;
      const i = Math.floor(rand() * st.n), p = parts[Math.floor(rand() * parts.length)], u = rand(), tx = p.ax + (p.bx - p.ax) * u, ty = p.ay + (p.by - p.ay) * u, a = Math.atan2(ty - y[i], tx - x[i]) + (rand() - 0.5) * 0.2;
      vx[i] = Math.cos(a) * S; vy[i] = Math.sin(a) * S;
    }
    // Crushed balls come back as copies at the same spot, in the next colour.
    if (crushed.length) {
      st.lastCrush = t;
      crushed.sort((a, b) => b - a);
      for (const i of crushed) {
        const cx = x[i], cy = y[i], g = st.g[i] + 1, team = st.team[i];
        st.events.push({ t, type: 'crush', x: cx, y: cy, g, team });
        // Remove i by moving the last ball into its slot.
        const last = --st.n;
        if (i !== last) { x[i] = x[last]; y[i] = y[last]; vx[i] = vx[last]; vy[i] = vy[last]; st.g[i] = st.g[last]; st.team[i] = st.team[last]; st.immune[i] = st.immune[last]; }
        for (let k = 0; k < o.copies; k++) add(cx + (rand() - 0.5) * R, cy + (rand() - 0.5) * R, rand() * TAU, g, team);
      }
    }
    if (!bursting && (st.n >= o.burstCount || t >= o.burstTime || st.n >= CAP)) {
      st.burstT = t;
      st.events.push({ t, type: 'burst', n: st.n });
      for (let i = 0; i < st.n; i++) { const dx = x[i] - C.x, dy = y[i] - C.y, d = Math.hypot(dx, dy) || 1, k = 260 + rand() * 520; vx[i] = (dx / d) * k + vx[i] * 0.3; vy[i] = (dy / d) * k + vy[i] * 0.3; }
    }
  }
  return { st, step, walls, arenaPts, machine, period, R };
}

function closest(px, py, s) {
  const dx = s.bx - s.ax, dy = s.by - s.ay, L = dx * dx + dy * dy;
  let u = L ? ((px - s.ax) * dx + (py - s.ay) * dy) / L : 0;
  u = Math.max(0, Math.min(1, u));
  return [s.ax + dx * u, s.ay + dy * u, u];
}
function segDist(px, py, s) { const q = closest(px, py, s); return Math.hypot(px - q[0], py - q[1]); }
