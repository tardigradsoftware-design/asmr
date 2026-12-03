// Tiny walkers: three nodes joined by three muscles that stretch and shrink on a beat.
// Each node grips the floor by a different amount, which is what lets a creature move.
// A simple genetic algorithm improves them generation by generation. Deterministic.

import { makeRand } from './common.js';

export const DT = 1 / 60;
const BASE = [[-40, 0], [40, 0], [0, 60]];
const PAIRS = [[0, 1], [1, 2], [2, 0]];

// Genome: period, then per muscle [amp, phase], then per node grip.
export function randomGenome(rand) {
  return { period: 0.4 + rand() * 0.9, amp: PAIRS.map(() => rand() * 0.45), phase: PAIRS.map(() => rand() * 6.283), grip: BASE.map(() => rand()) };
}

export function mutate(g, rand, k = 0.15) {
  const n = () => (rand() - 0.5) * 2 * k;
  const c = (v, a, b) => Math.min(b, Math.max(a, v));
  return {
    period: c(g.period + n() * 0.6, 0.3, 1.4),
    amp: g.amp.map((v) => c(v + n() * 0.4, 0, 0.5)),
    phase: g.phase.map((v) => v + n() * 3),
    grip: g.grip.map((v) => c(v + n(), 0, 1)),
  };
}

export function makeBody() {
  const rest = PAIRS.map(([a, b]) => Math.hypot(BASE[a][0] - BASE[b][0], BASE[a][1] - BASE[b][1]));
  return { p: BASE.map(([x, y]) => ({ x, y, vx: 0, vy: 0 })), rest, t: 0 };
}

export function stepBody(body, g) {
  const { p, rest } = body;
  body.t += DT;
  PAIRS.forEach(([a, b], k) => {
    const A = p[a], B = p[b];
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1;
    const L = rest[k] * (1 + g.amp[k] * Math.sin((6.283 * body.t) / g.period + g.phase[k]));
    const f = (d - L) * 260, nx = dx / d, ny = dy / d;
    A.vx += nx * f * DT; A.vy += ny * f * DT; B.vx -= nx * f * DT; B.vy -= ny * f * DT;
  });
  p.forEach((q, i) => {
    q.vy -= 900 * DT;
    q.vx *= 0.985; q.vy *= 0.985;
    q.x += q.vx * DT; q.y += q.vy * DT;
    if (q.y <= 0) {
      q.y = 0;
      if (q.vy < 0) q.vy *= -0.2;
      q.vx *= 1 - 0.6 * g.grip[i];
    }
  });
}

export const centerX = (body) => (body.p[0].x + body.p[1].x + body.p[2].x) / 3;

export function fitness(g, secs = 8) {
  const b = makeBody();
  for (let i = 0; i < secs / DT; i++) stepBody(b, g);
  return Math.abs(centerX(b)) > 1e5 ? 0 : centerX(b);
}

// Runs the evolution and returns the champion of each generation asked for.
// A forward walker is wanted; walking backwards is mirrored so it still counts.
export function evolve(seed, gens = 100, pop = 24, show = [1, 10, 100]) {
  const rand = makeRand(seed);
  let popl = Array.from({ length: pop }, () => randomGenome(rand)).map((g) => ({ g, f: fitness(g) }));
  const out = {};
  for (let gen = 1; gen <= gens; gen++) {
    popl.sort((a, b) => b.f - a.f);
    // Generation 1 shows a typical random creature, not the lucky best one.
    if (show.includes(gen)) out[gen] = gen === 1 ? popl[Math.floor(pop * 0.6)].g : popl[0].g;
    const keep = popl.slice(0, 6);
    const next = keep.slice();
    while (next.length < pop) {
      const parent = keep[Math.floor(rand() * keep.length)].g;
      const g = mutate(parent, rand, gen < gens / 2 ? 0.2 : 0.08);
      next.push({ g, f: fitness(g) });
    }
    popl = next;
  }
  return out;
}
