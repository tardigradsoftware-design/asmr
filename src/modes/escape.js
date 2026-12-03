// Escape: each team starts with one ball inside a spinning ring with a gap.
// Every wall bounce clones the ball. Balls that slip out of the gap count for the team.
// First team to the goal wins.

import { drawBadge } from '../entities.js';
import { drawBackground, FONT_NUM } from '../hud.js';
import { Mixer, marimba, scaleFreq, pop, fanfare, grain } from '../audio.js';
import { clamp, makeRand, header, winnerCard, confetti } from './common.js';

const C = { x: 360, y: 660 }, RING = 250, BR = 9, DT = 1 / 60, CAP = 240, OUTRO = 4.6;

function simulate(n, seed, goal) {
  const rand = makeRand(seed);
  const balls = [], out = [], frames = [], events = [];
  const score = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { const a = rand() * 6.28; balls.push({ x: C.x + Math.cos(a) * 60, y: C.y + Math.sin(a) * 60, vx: Math.cos(a + 1), vy: Math.sin(a + 1), team: i }); }
  let t = 0, done = false, winner = -1, rot = rand() * 6.28;
  const gap = 0.42, spin = 1.1;
  while (!done && t < 60) {
    t += DT;
    rot += spin * DT;
    const sp = 360;
    const born = [];
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.x += b.vx * sp * DT; b.y += b.vy * sp * DT;
      const dx = b.x - C.x, dy = b.y - C.y, d = Math.hypot(dx, dy);
      if (d + BR < RING) continue;
      let rel = Math.atan2(dy, dx) - rot;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      if (Math.abs(rel) < gap / 2) {
        if (d > RING + BR) {
          balls.splice(i, 1);
          out.push({ x: b.x, y: b.y, vx: b.vx * sp, vy: b.vy * sp, team: b.team, t0: t });
          score[b.team]++;
          events.push({ t, type: 'out', team: b.team, x: b.x, n: score[b.team] });
          if (score[b.team] >= goal && winner < 0) { winner = b.team; done = true; events.push({ t, type: 'win', team: winner }); }
        }
        continue;
      }
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
      if (vn > 0) {
        b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny;
        events.push({ t, type: 'bounce', team: b.team, x: b.x });
        if (balls.length + born.length < CAP) {
          const a = Math.atan2(b.vy, b.vx) + (rand() - 0.5) * 1.2;
          born.push({ x: b.x - nx * 2, y: b.y - ny * 2, vx: Math.cos(a), vy: Math.sin(a), team: b.team });
        }
      }
      b.x = C.x + nx * (RING - BR); b.y = C.y + ny * (RING - BR);
    }
    balls.push(...born);
    const f = new Float32Array(3 + balls.length * 3);
    f[0] = rot; f[1] = balls.length;
    balls.forEach((b, i) => { f[3 + i * 3] = b.x; f[4 + i * 3] = b.y; f[5 + i * 3] = b.team; });
    frames.push({ f, score: score.slice() });
  }
  if (winner < 0) winner = score.indexOf(Math.max(...score));
  return { frames, events, out, endT: t, winner, score, gap };
}

function pick(n, seed, goal) {
  let best = null;
  for (let k = 0; k < 8; k++) {
    const r = simulate(n, seed + k * 7919, goal);
    const sorted = r.score.slice().sort((a, b) => b - a);
    const sc = -Math.abs(r.endT - 26) * 0.5 + (n > 1 ? (sorted[1] / goal) * 20 : 0); // close finish
    if (!best || sc > best.sc) { best = r; best.sc = sc; }
  }
  return best;
}

export function createEscape({ W, H, entities, theme, seed, texts = {}, brand = '' }) {
  const s = W / 720, P = (x) => x * s;
  const n = entities.length;
  const goal = n === 1 ? 300 : 100;
  const sim = pick(n, seed, goal);
  const duration = sim.endT + OUTRO;

  function draw(c, t) {
    const fi = Math.max(0, Math.min(sim.frames.length - 1, Math.floor(t / DT) - 1));
    const { f, score } = sim.frames[fi];
    drawBackground(c, W, H, theme);
    const won = t > sim.endT + 0.3;
    header(c, { s, theme, brand, title: won ? (texts.winTitle || 'WE HAVE A WINNER!') : (texts.title || (n === 1 ? `CAN ${goal} ESCAPE?` : `FIRST TO ${goal} WINS!`)), sub: won ? (texts.cta || 'COMMENT WHO PLAYS NEXT!') : (texts.sub || 'EVERY BOUNCE = +1 BALL'), t, size: won ? 54 : 66 });
    // Escaped balls fall away under gravity.
    const tt = Math.min(t, sim.endT);
    for (const o of sim.out) {
      const k = tt - o.t0;
      if (k < 0 || k > 1.6) continue;
      const x = o.x + o.vx * k, y = o.y + o.vy * k + 900 * k * k;
      if (y > 1300) continue;
      c.globalAlpha = 1 - k / 1.6;
      c.fillStyle = entities[o.team].color;
      c.beginPath(); c.arc(P(x), P(y), P(BR), 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    const rot = f[0], g = sim.gap / 2;
    c.strokeStyle = theme.text; c.lineWidth = P(8); c.lineCap = 'round';
    c.shadowColor = theme.accent; c.shadowBlur = P(16);
    c.beginPath(); c.arc(P(C.x), P(C.y), P(RING), rot + g, rot - g + 6.2832); c.stroke();
    c.shadowBlur = 0;
    const cnt = f[1];
    for (let i = 0; i < cnt; i++) {
      const x = f[3 + i * 3], y = f[4 + i * 3], tm = f[5 + i * 3];
      if (entities[tm].kind === 'color') { c.fillStyle = entities[tm].color; c.beginPath(); c.arc(P(x), P(y), P(BR), 0, 7); c.fill(); }
      else drawBadge(c, entities[tm], P(x), P(y), P(BR + 1), FONT_NUM);
    }
    c.font = `800 ${P(24)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
    c.fillText(`${cnt} BALLS INSIDE`, P(360), P(950));
    // Progress bars to the goal.
    entities.forEach((e, i) => {
      const y = 1000 + i * (n > 3 ? 48 : 60), x0 = 150, w = 470;
      drawBadge(c, e, P(x0 - 40), P(y), P(18), FONT_NUM);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.roundRect(P(x0), P(y - 14), P(w), P(28), P(14)); c.fill();
      c.fillStyle = e.color; c.beginPath(); c.roundRect(P(x0), P(y - 14), P(Math.max(28, (w * Math.min(goal, score[i])) / goal)), P(28), P(14)); c.fill();
      c.fillStyle = theme.text; c.font = `800 ${P(20)}px ${FONT_NUM}`; c.textAlign = 'right'; c.fillText(String(Math.min(goal, score[i])), P(x0 + w - 10), P(y + 7));
    });
    if (won) {
      const k = clamp((t - sim.endT - 0.3) / 0.5);
      c.globalAlpha = k * 0.75; c.fillStyle = theme.ink; c.fillRect(0, P(320), W, P(640)); c.globalAlpha = 1;
      winnerCard(c, { s, theme, entity: entities[sim.winner], k, line: `${goal} ESCAPED IN ${sim.endT.toFixed(1)}s`, y: 640 });
      confetti(c, s, t - sim.endT - 0.3, entities.map((e) => e.color), seed);
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    let lastB = -1, lastO = -1;
    for (const e of sim.events) {
      const pan = (e.x - 360) / 300;
      if (e.type === 'bounce') { if (e.t - lastB > 0.045) { lastB = e.t; mx.add(e.t, marimba(scaleFreq(e.team * 3 + Math.floor(e.t * 7) % 5), sr, 0.25), pan, 0.18); } }
      else if (e.type === 'out') { if (e.t - lastO > 0.03) { lastO = e.t; mx.add(e.t, pop(sr, 700 + (e.n % 10) * 60), pan, 0.35); } }
      else if (e.type === 'win') mx.add(e.t + 0.3, fanfare(sr), 0, 1);
    }
    for (let k = 0; k < sim.endT; k += 0.05) mx.add(k, grain(sr, Math.floor(k * 20) % 4), 0, 0.03);
    return mx.finish();
  }

  return { duration, draw, audio, info: { winner: entities[sim.winner], endT: sim.endT } };
}
