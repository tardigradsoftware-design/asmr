// Rainbow Merge: balls drop into a jar; two of the same colour merge into the next
// colour up the rainbow. Goal: make the RAINBOW ball. Verlet physics, deterministic.

import { drawBackground, roundRect, FONT_NUM, FONT_TITLE } from '../hud.js';
import { Mixer, pop, clack, fanfare, chime, marimba, scaleFreq } from '../audio.js';
import { clamp, makeRand, header, reveal, confetti } from './common.js';

const JAR = { x0: 120, x1: 600, y0: 380, y1: 1010 };
const LEVELS = ['#ff3b3b', '#ff8a1f', '#ffd400', '#3bd16f', '#19c8e0', '#3b6bff', '#a64dff', 'RAINBOW'];
const NAMES = ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'CYAN', 'BLUE', 'PURPLE', 'RAINBOW'];
const radius = (l) => 22 * 1.29 ** l;
const DT = 1 / 60, SUB = 2, G = 2200, TOP = LEVELS.length - 1, OUTRO = 4.8;

function simulate(seed) {
  const rand = makeRand(seed);
  const balls = [], frames = [], events = [];
  let t = 0, next = 0.6, endT = 0, done = false, best = 0, score = 0, nextLvl = 0, dropX = 360;
  const pickLvl = () => [0, 0, 0, 1, 1, 2, 3][Math.floor(rand() * 7)];
  nextLvl = pickLvl();
  while (!done && t < 75) {
    t += DT;
    if (t >= next) {
      // Aim above the highest ball of the same colour, so merges chain up.
      let target = null;
      for (const b of balls) if (b.l === nextLvl && (!target || b.y < target.y)) target = b;
      const r = radius(nextLvl);
      dropX = clamp(target ? target.x + (rand() - 0.5) * 14 : JAR.x0 + r + rand() * (JAR.x1 - JAR.x0 - 2 * r), JAR.x0 + r, JAR.x1 - r);
      balls.push({ x: dropX, y: JAR.y0 - 10, px: dropX, py: JAR.y0 - 12, l: nextLvl, r, born: t });
      events.push({ t, type: 'drop', x: dropX, l: nextLvl });
      nextLvl = pickLvl();
      next = t + Math.max(0.32, 0.6 - t * 0.006);
    }
    const h = DT / SUB;
    for (let sub = 0; sub < SUB; sub++) {
      for (const b of balls) {
        const vx = (b.x - b.px) * 0.996, vy = (b.y - b.py) * 0.996;
        b.px = b.x; b.py = b.y;
        b.x += vx; b.y += vy + G * h * h;
      }
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < balls.length; i++) {
          const a = balls[i];
          for (let j = i + 1; j < balls.length; j++) {
            const b = balls[j];
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
            if (d >= m || d === 0) continue;
            const nx = dx / d, ny = dy / d, o = (m - d), wa = b.r * b.r / (a.r * a.r + b.r * b.r);
            a.x -= nx * o * wa; a.y -= ny * o * wa; b.x += nx * o * (1 - wa); b.y += ny * o * (1 - wa);
          }
          if (a.x < JAR.x0 + a.r) a.x = JAR.x0 + a.r;
          if (a.x > JAR.x1 - a.r) a.x = JAR.x1 - a.r;
          if (a.y > JAR.y1 - a.r) { a.y = JAR.y1 - a.r; a.px = a.x - (a.x - a.px) * 0.6; }
        }
      }
    }
    // Merges.
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      if (!a || !b || a.l !== b.l || a.l >= TOP) continue;
      if (Math.hypot(b.x - a.x, b.y - a.y) > a.r + b.r + 1.5) continue;
      const l = a.l + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      balls.splice(j, 1); balls.splice(i, 1, { x, y, px: x, py: y + 2, l, r: radius(l), born: t });
      score += 2 ** l;
      best = Math.max(best, l);
      events.push({ t, type: 'merge', x, y, l });
      if (l === TOP) { done = true; endT = t; events.push({ t, type: 'win', x, y }); }
    }
    const f = new Float32Array(balls.length * 4 + 4);
    f[0] = balls.length; f[1] = score; f[2] = nextLvl; f[3] = best;
    balls.forEach((b, i) => { f[4 + i * 4] = b.x; f[5 + i * 4] = b.y; f[6 + i * 4] = b.l; f[7 + i * 4] = t - b.born; });
    frames.push(f);
  }
  return { frames, events, endT: done ? endT : t, made: done, best };
}

function pick(seed) {
  let best = null;
  for (let k = 0; k < 8; k++) {
    const r = simulate(seed + k * 7919);
    if (r.made && r.endT >= 18 && r.endT <= 50) return r;
    if (!best || (r.made && !best.made) || (r.made === best.made && Math.abs(r.endT - 32) < Math.abs(best.endT - 32))) best = r;
  }
  return best;
}

function ballFill(c, x, y, r, l, t) {
  if (LEVELS[l] === 'RAINBOW') {
    const g = c.createConicGradient(t * 1.5, x, y);
    LEVELS.slice(0, 7).concat(LEVELS[0]).forEach((col, i) => g.addColorStop(i / 7, col));
    return g;
  }
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.22, LEVELS[l]); g.addColorStop(1, LEVELS[l]);
  return g;
}

export function createMerge({ W, H, theme, seed, texts = {}, brand = '' }) {
  const s = W / 720, P = (x) => x * s;
  const sim = pick(seed);
  const duration = sim.endT + OUTRO;

  function drawBall(c, x, y, l, age, t) {
    const grow = clamp(age / 0.12);
    const r = P(radius(l)) * (0.6 + 0.4 * grow) * (1 + 0.12 * Math.sin(clamp(age / 0.3) * Math.PI));
    c.fillStyle = ballFill(c, P(x), P(y), r, l, t);
    c.beginPath(); c.arc(P(x), P(y), r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath(); c.ellipse(P(x) - r * 0.3, P(y) - r * 0.42, r * 0.28, r * 0.15, -0.5, 0, 7); c.fill();
    // Two dot eyes and a smile give every ball a face.
    c.fillStyle = 'rgba(0,0,0,0.7)';
    c.beginPath(); c.arc(P(x) - r * 0.25, P(y) + r * 0.02, r * 0.09, 0, 7); c.arc(P(x) + r * 0.25, P(y) + r * 0.02, r * 0.09, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = r * 0.07;
    c.beginPath(); c.arc(P(x), P(y) + r * 0.18, r * 0.16, 0.2, Math.PI - 0.2); c.stroke();
  }

  function draw(c, t) {
    const f = sim.frames[Math.max(0, Math.min(sim.frames.length - 1, Math.floor(t / DT) - 1))];
    drawBackground(c, W, H, theme);
    const won = t > sim.endT + 0.2;
    header(c, { s, theme, brand, title: won ? (sim.made ? 'RAINBOW MADE!' : 'SO CLOSE!') : (texts.title || 'CAN IT MAKE A RAINBOW?'), sub: won ? (texts.cta || 'WHAT SHOULD WE MERGE NEXT?') : (texts.sub || 'MERGE THE SAME COLORS'), t, size: 62 });
    // Jar.
    c.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(c, P(JAR.x0 - 10), P(JAR.y0 - 30), P(JAR.x1 - JAR.x0 + 20), P(JAR.y1 - JAR.y0 + 40), P(30));
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = P(5); c.lineCap = 'round';
    c.beginPath(); c.moveTo(P(JAR.x0 - 10), P(JAR.y0 - 30)); c.lineTo(P(JAR.x0 - 10), P(JAR.y1 - 20)); c.quadraticCurveTo(P(JAR.x0 - 10), P(JAR.y1 + 10), P(JAR.x0 + 20), P(JAR.y1 + 10));
    c.lineTo(P(JAR.x1 - 20), P(JAR.y1 + 10)); c.quadraticCurveTo(P(JAR.x1 + 10), P(JAR.y1 + 10), P(JAR.x1 + 10), P(JAR.y1 - 20)); c.lineTo(P(JAR.x1 + 10), P(JAR.y0 - 30)); c.stroke();
    const n = f[0];
    for (let i = 0; i < n; i++) drawBall(c, f[4 + i * 4], f[5 + i * 4], f[6 + i * 4], f[7 + i * 4], t);
    // Merge sparkles.
    for (const e of sim.events) {
      if (e.type !== 'merge') continue;
      const k = (t - e.t) / 0.5;
      if (k < 0 || k > 1) continue;
      c.strokeStyle = e.l === TOP ? '#fff' : LEVELS[e.l];
      c.globalAlpha = 1 - k; c.lineWidth = P(6 * (1 - k));
      c.beginPath(); c.arc(P(e.x), P(e.y), P(radius(e.l) * (1 + k * 0.8)), 0, 7); c.stroke();
      c.globalAlpha = 1;
    }
    // Next ball, hanging above the jar.
    if (!won) {
      c.globalAlpha = 0.9;
      drawBall(c, 360, 320, f[2], 1, t);
      c.globalAlpha = 1;
    }
    // Rainbow ladder: the colours reached so far light up.
    const best = f[3];
    for (let l = 0; l <= TOP; l++) {
      const x = 360 + (l - TOP / 2) * 74, y = 1100, r = 22 + l * 1.5;
      c.globalAlpha = l <= best ? 1 : 0.22;
      c.fillStyle = ballFill(c, P(x), P(y), P(r), l, t);
      c.beginPath(); c.arc(P(x), P(y), P(r), 0, 7); c.fill();
      c.globalAlpha = 1;
      if (l < TOP) { c.fillStyle = theme.text; c.globalAlpha = 0.5; c.font = `800 ${P(18)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillText('›', P(x + 37), P(y + 6)); c.globalAlpha = 1; }
    }
    c.font = `800 ${P(24)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.accent;
    c.fillText(`SCORE ${Math.round(f[1]).toLocaleString('en-US')}`, P(360), P(1170));
    if (won) {
      const k = clamp((t - sim.endT - 0.2) / 0.5);
      c.globalAlpha = k * 0.7; c.fillStyle = theme.ink; c.fillRect(0, P(560), W, P(260)); c.globalAlpha = 1;
      reveal(c, { s, theme, top: sim.made ? `IN ${sim.endT.toFixed(1)} SECONDS` : `REACHED ${NAMES[sim.best]}`, word: sim.made ? 'RAINBOW!' : NAMES[sim.best] + '!', k, y: 700 });
      confetti(c, s, t - sim.endT - 0.2, LEVELS.slice(0, 7), seed);
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    let lastDrop = -1;
    for (const e of sim.events) {
      const pan = (e.x - 360) / 300;
      if (e.type === 'drop' && e.t - lastDrop > 0.1) { lastDrop = e.t; mx.add(e.t + 0.25, clack(sr), pan, 0.25); }
      else if (e.type === 'merge') { mx.add(e.t, pop(sr, 600 + e.l * 160), pan, 0.7); mx.add(e.t, marimba(scaleFreq(e.l * 2), sr), pan, 0.45); if (e.l >= 5) mx.add(e.t, chime(523.25 * 2 ** (e.l / 6), sr), pan, 0.4); }
      else if (e.type === 'win') mx.add(e.t + 0.1, fanfare(sr), 0, 1);
    }
    return mx.finish();
  }

  return { duration, draw, audio, info: { made: sim.made, endT: sim.endT, answer: 'RAINBOW' } };
}
