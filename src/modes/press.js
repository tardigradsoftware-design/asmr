// Press: contestants bounce in a box while hydraulic presses slam down at random spots.
// A warning stripe shows where the next press lands. A caught ball is crushed flat.
// Last ball standing wins. Deterministic per seed; the most watchable seed is picked.

import { drawBadge } from '../entities.js';
import { drawBackground, roundRect, FONT_NUM } from '../hud.js';
import { Mixer, clack, thud, crunch, hiss, fanfare, marimba, scaleFreq } from '../audio.js';
import { clamp, makeRand, header, winnerCard, confetti, h01 } from './common.js';

const BOX = { x0: 70, x1: 650, y0: 340, y1: 1010 };
const DT = 1 / 60, R = 38, WARN = 0.9, DOWN = 0.16, HOLD = 0.35, UP = 0.6, OUTRO = 4.6;

function simulate(n, seed) {
  const rand = makeRand(seed);
  const balls = [];
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    balls.push({ x: BOX.x0 + 60 + ((i + 0.5) / n) * (BOX.x1 - BOX.x0 - 120), y: 500 + rand() * 360, vx: Math.cos(a), vy: Math.sin(a), alive: true, caught: -1, sq: 1, outT: 0 });
  }
  const presses = [], events = [], frames = [];
  let t = 0, next = 1.6, done = false, endT = 0, winner = -1;
  while (!done && t < 70) {
    t += DT;
    const sp = 300 * (1 + t * 0.012);
    if (t >= next) {
      const alive = balls.filter((b) => b.alive);
      const w = Math.min(230, 110 + rand() * 40 + t * 1.6);
      let x = BOX.x0 + w / 2 + rand() * (BOX.x1 - BOX.x0 - w);
      // Often aim where a ball is heading, so the warning creates a chase.
      if (alive.length && rand() < 0.3) { const b = alive[Math.floor(rand() * alive.length)]; x = clamp(b.x + b.vx * sp * WARN * 0.8, BOX.x0 + w / 2, BOX.x1 - w / 2); }
      presses.push({ x, w, t0: t, id: presses.length });
      events.push({ t, type: 'warn', x });
      events.push({ t: t + WARN, type: 'slam', x });
      next = t + (Math.max(0.8, 2.4 - t * 0.04) + rand() * 0.5) * (n <= 3 ? 1.6 : 1);
      if (t > 20 && rand() < 0.3) next = t + 0.35;
    }
    // Press bottom heights.
    const live = [];
    for (const p of presses) {
      const k = t - p.t0;
      if (k > WARN + DOWN + HOLD + UP) continue;
      let bottom = BOX.y0;
      if (k > WARN && k <= WARN + DOWN) bottom = BOX.y0 + (BOX.y1 - BOX.y0) * ((k - WARN) / DOWN) ** 2;
      else if (k > WARN + DOWN && k <= WARN + DOWN + HOLD) bottom = BOX.y1;
      else if (k > WARN + DOWN + HOLD) bottom = BOX.y1 - (BOX.y1 - BOX.y0) * clamp((k - WARN - DOWN - HOLD) / UP);
      p.bottom = bottom;
      p.down = k > WARN && k <= WARN + DOWN;
      live.push(p);
    }
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      if (!b.alive) continue;
      if (b.caught >= 0) {
        const p = presses[b.caught];
        b.y = Math.max(b.y, Math.min(p.bottom + R * b.sq, BOX.y1 - R * b.sq));
        b.sq = clamp((BOX.y1 - p.bottom) / (2 * R), 0.12, 1);
        if (p.bottom >= BOX.y1 - 0.5) { b.alive = false; b.outT = t; b.sq = 0.12; b.y = BOX.y1 - R * 0.12; events.push({ t, type: 'crush', team: i, x: b.x }); }
        continue;
      }
      b.x += b.vx * sp * DT; b.y += b.vy * sp * DT;
      if (b.x < BOX.x0 + R) { b.x = BOX.x0 + R; b.vx = Math.abs(b.vx); events.push({ t, type: 'wall', team: i, x: b.x }); }
      if (b.x > BOX.x1 - R) { b.x = BOX.x1 - R; b.vx = -Math.abs(b.vx); events.push({ t, type: 'wall', team: i, x: b.x }); }
      if (b.y < BOX.y0 + R) { b.y = BOX.y0 + R; b.vy = Math.abs(b.vy); }
      if (b.y > BOX.y1 - R) { b.y = BOX.y1 - R; b.vy = -Math.abs(b.vy); events.push({ t, type: 'wall', team: i, x: b.x }); }
      for (const p of live) {
        const l = p.x - p.w / 2, r = p.x + p.w / 2;
        if (p.down && b.x > l && b.x < r && p.bottom > b.y - R) { b.caught = p.id; b.x = clamp(b.x, l + R * 0.5, r - R * 0.5); break; }
        // The block is solid: bounce off its sides and bottom.
        if (p.bottom > BOX.y0 + 2 && b.y - R < p.bottom && b.x + R > l && b.x - R < r) {
          const dl = b.x + R - l, dr = r - (b.x - R), db = p.bottom - (b.y - R);
          if (db < dl && db < dr) { b.y = p.bottom + R; b.vy = Math.abs(b.vy); }
          else if (dl < dr) { b.x = l - R; b.vx = -Math.abs(b.vx); }
          else { b.x = r + R; b.vx = Math.abs(b.vx); }
        }
      }
      const m = Math.hypot(b.vx, b.vy); b.vx /= m; b.vy /= m;
      if (Math.abs(b.vy) < 0.2) { b.vy = 0.2 * Math.sign(b.vy || 1); const k = Math.hypot(b.vx, b.vy); b.vx /= k; b.vy /= k; }
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = balls[i], b = balls[j];
      if (!a.alive || !b.alive || a.caught >= 0 || b.caught >= 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < 2 * R && d > 0) {
        const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) { a.vx -= rel * nx; a.vy -= rel * ny; b.vx += rel * nx; b.vy += rel * ny; events.push({ t, type: 'clack', x: (a.x + b.x) / 2 }); }
        const push = (2 * R - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      }
    }
    const alive = balls.filter((b) => b.alive);
    if (alive.length <= 1 && !balls.some((b) => b.alive && b.caught >= 0)) {
      winner = balls.findIndex((b) => b.alive);
      if (winner < 0) winner = balls.reduce((w, b, i) => (b.outT > balls[w].outT ? i : w), 0);
      done = true; endT = t;
      events.push({ t, type: 'win', team: winner });
    }
    frames.push({ b: balls.map((b) => [b.x, b.y, b.alive ? 1 : 0, b.sq]), p: live.map((p) => [p.x, p.w, p.bottom, t - p.t0]) });
  }
  if (!done) { endT = t; winner = balls.findIndex((b) => b.alive); }
  return { frames, events, endT, winner, outT: balls.map((b) => b.outT), alive: balls.map((b) => b.alive) };
}

function pick(n, seed) {
  let best = null, score = -1e9;
  for (let k = 0; k < 10; k++) {
    const r = simulate(n, seed + k * 7919);
    // Watchable length, and eliminations spread out rather than all at once.
    const outs = r.outT.filter((x) => x > 0).sort((a, b) => a - b);
    let gaps = 0; for (let i = 1; i < outs.length; i++) gaps += Math.min(4, outs[i] - outs[i - 1]);
    const sc = (r.alive[r.winner] ? 0 : -100) + (r.endT >= 15 && r.endT <= 42 ? 20 : 0) - Math.abs(r.endT - 28) * 0.3 + gaps;
    if (sc > score) { score = sc; best = r; }
  }
  return best;
}

export function createPress({ W, H, entities, theme, seed, texts = {}, brand = '' }) {
  const s = W / 720, P = (x) => x * s;
  const n = entities.length;
  const sim = pick(n, seed);
  const duration = sim.endT + OUTRO;
  const slams = sim.events.filter((e) => e.type === 'slam');

  function shake(t) {
    let a = 0;
    for (const e of slams) { const k = t - e.t; if (k >= 0 && k < 0.35) a += Math.exp(-k * 12) * 9; }
    return a;
  }

  function drawPress(c, x, w, bottom, k) {
    const l = P(x - w / 2), wd = P(w);
    // Hazard zone on the floor during the warning.
    if (k < WARN + DOWN) {
      const blink = k < WARN ? 0.35 + 0.35 * (Math.sin(k * 22) > 0 ? 1 : 0) : 0.6;
      c.save();
      c.globalAlpha = blink * 0.35;
      c.fillStyle = '#ff3b30';
      c.fillRect(l, P(BOX.y0), wd, P(BOX.y1 - BOX.y0));
      c.globalAlpha = blink;
      c.beginPath(); c.rect(l, P(BOX.y1 - 16), wd, P(16)); c.clip();
      for (let i = -2; i < w / 14 + 2; i++) {
        c.fillStyle = i % 2 ? '#1b1b1b' : '#ffcc00';
        c.beginPath();
        c.moveTo(l + P(i * 14), P(BOX.y1)); c.lineTo(l + P(i * 14 + 14), P(BOX.y1)); c.lineTo(l + P(i * 14 + 30), P(BOX.y1 - 16)); c.lineTo(l + P(i * 14 + 16), P(BOX.y1 - 16));
        c.fill();
      }
      c.restore();
    }
    // Piston rod and block.
    const blockH = 70, top = bottom - blockH;
    c.fillStyle = '#8a9099';
    c.fillRect(P(x - 14), P(250), P(28), P(Math.max(0, top - 250)));
    const g = c.createLinearGradient(l, 0, l + wd, 0);
    g.addColorStop(0, '#5d636b'); g.addColorStop(0.35, '#d7dce2'); g.addColorStop(0.6, '#9aa1aa'); g.addColorStop(1, '#4b5058');
    c.fillStyle = g;
    roundRect(c, l, P(top), wd, P(blockH), P(8));
    c.fill();
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(l, P(bottom - 10), wd, P(10));
    c.fillStyle = '#ffcc00';
    for (let i = 0; i < w / 40; i++) c.fillRect(l + P(10 + i * 40), P(top + 14), P(20), P(8));
  }

  function draw(c, t) {
    const f = sim.frames[Math.max(0, Math.min(sim.frames.length - 1, Math.floor(t / DT) - 1))];
    drawBackground(c, W, H, theme);
    const won = t > sim.endT + 0.3;
    header(c, { s, theme, brand, title: won ? (texts.winTitle || 'LAST ONE STANDING!') : (texts.title || 'WHO SURVIVES?'), sub: won ? (texts.cta || 'COMMENT WHO PLAYS NEXT!') : texts.sub, t, size: won ? 54 : 70 });
    const sh = shake(t);
    c.save();
    c.translate(P(Math.sin(t * 90) * sh * 0.4), P(Math.cos(t * 70) * sh));
    c.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(c, P(BOX.x0 - 12), P(BOX.y0 - 12), P(BOX.x1 - BOX.x0 + 24), P(BOX.y1 - BOX.y0 + 24), P(26));
    c.fill();
    c.strokeStyle = theme.text;
    c.globalAlpha = 0.5;
    c.lineWidth = P(3);
    c.stroke();
    c.globalAlpha = 1;
    // Crushed pancakes first, then the living balls, then the presses on top.
    f.b.forEach(([x, y, alive, sq], i) => {
      if (alive) return;
      c.save(); c.translate(P(x), P(BOX.y1 - R * 0.3)); c.scale(1.7, 0.3); drawBadge(c, entities[i], 0, 0, P(R), FONT_NUM); c.restore();
    });
    f.b.forEach(([x, y, alive, sq], i) => {
      if (!alive) return;
      c.save(); c.translate(P(x), P(y)); c.scale(1 + (1 - sq) * 0.9, sq); drawBadge(c, entities[i], 0, 0, P(R), FONT_NUM); c.restore();
      if (entities[i].kind === 'name' || entities[i].kind === 'player') {
        c.font = `800 ${P(15)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
        c.fillText(entities[i].name.slice(0, 10), P(x), P(y - R - 8));
      }
    });
    for (const [x, w, bottom, k] of f.p) drawPress(c, x, w, bottom, k);
    c.restore();
    // Crush flashes.
    for (const e of sim.events) {
      if (e.type !== 'crush') continue;
      const k = t - e.t;
      if (k < 0 || k > 0.8) continue;
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI * h01(i + e.team * 31), d = k * (180 + 160 * h01(i * 7 + e.team));
        c.globalAlpha = 1 - k / 0.8;
        c.fillStyle = entities[e.team].color;
        c.fillRect(P(e.x + Math.cos(a) * d) - P(5), P(BOX.y1 + Math.sin(a) * d - 10 + 300 * k * k) - P(5), P(10), P(10));
      }
      c.globalAlpha = 1;
    }
    // Board: who is still in.
    const cols = Math.min(n, 4), rows = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) {
      const cx = 360 + ((i % cols) - (cols - 1) / 2) * 150, cy = 1080 + Math.floor(i / cols) * 70 - (rows - 1) * 10;
      const alive = f.b[i][2];
      c.globalAlpha = alive ? 1 : 0.35;
      drawBadge(c, entities[i], P(cx - 40), P(cy), P(20), FONT_NUM);
      c.font = `800 ${P(20)}px ${FONT_NUM}`; c.textAlign = 'left'; c.fillStyle = theme.text;
      c.fillText(alive ? 'IN' : 'OUT', P(cx - 12), P(cy + 7));
      c.globalAlpha = 1;
    }
    if (won) {
      const k = clamp((t - sim.endT - 0.3) / 0.5);
      c.globalAlpha = k * 0.75; c.fillStyle = theme.ink; c.fillRect(0, P(300), W, P(740)); c.globalAlpha = 1;
      winnerCard(c, { s, theme, entity: entities[sim.winner], k, line: `SURVIVED ${slams.filter((e) => e.t <= sim.endT).length} PRESSES`, y: 660 });
      confetti(c, s, t - sim.endT - 0.3, entities.map((e) => e.color), seed);
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    let lastWall = -1;
    for (const e of sim.events) {
      const pan = (e.x - 360) / 330;
      if (e.type === 'warn') mx.add(e.t + WARN - 0.45, hiss(sr, 0.55), pan, 0.5);
      else if (e.type === 'slam') mx.add(e.t + DOWN, thud(sr), pan, 0.9);
      else if (e.type === 'crush') { mx.add(e.t, crunch(sr), pan, 1); mx.add(e.t + 0.08, marimba(scaleFreq(-4), sr), pan, 0.4); }
      else if (e.type === 'clack') mx.add(e.t, clack(sr), pan, 0.35);
      else if (e.type === 'wall' && e.t - lastWall > 0.06) { lastWall = e.t; mx.add(e.t, marimba(scaleFreq(e.team * 2 + 3), sr, 0.3), pan, 0.18); }
      else if (e.type === 'win') mx.add(e.t + 0.3, fanfare(sr), 0, 1);
    }
    return mx.finish();
  }

  return { duration, draw, audio, info: { winner: entities[sim.winner], endT: sim.endT } };
}
