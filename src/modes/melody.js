// Melody Rings: balls bounce inside rotating rings, each with a gap. Every bounce plays
// the next note of a hidden song; a ball that slips through a gap breaks that ring.
// Viewers guess the song before the last ring. With several balls, most rings wins.

import { drawBadge } from '../entities.js';
import { drawBackground, FONT_NUM } from '../hud.js';
import { Mixer, pluck, chime, fanfare } from '../audio.js';
import { clamp, makeRand, header, reveal, winnerCard, confetti, h01, midiFreq } from './common.js';
import { SONGS } from './songs.js';

const C = { x: 360, y: 680 };
const RINGS = 16, R0 = 92, GAP_STEP = 14, DT = 1 / 60, BR = 13, OUTRO = 5;
const ringR = (k) => R0 + k * GAP_STEP;

function simulate(n, seed) {
  const rand = makeRand(seed);
  const rings = [];
  for (let k = 0; k < RINGS; k++) rings.push({ a0: rand() * 6.28, w: (k % 2 ? -1 : 1) * (0.7 + rand() * 0.5), gap: n === 1 ? 0.85 : 0.62, broken: 0 });
  const balls = [];
  for (let i = 0; i < n; i++) { const a = rand() * 6.28; balls.push({ x: C.x + Math.cos(a) * 30, y: C.y + Math.sin(a) * 30, vx: Math.cos(a) * 300, vy: -200 - rand() * 200, rings: 0 }); }
  const frames = [], events = [];
  let t = 0, lastBreak = 0, broken = 0, done = false;
  while (!done && t < 60) {
    t += DT;
    const widen = Math.max(0, t - lastBreak - (n === 1 ? 1.4 : 2.2)) * 0.3; // a stuck ring slowly opens
    for (let i = 0; i < n; i++) {
      const b = balls[i];
      b.vy += 1100 * DT;
      b.x += b.vx * DT; b.y += b.vy * DT;
      const dx = b.x - C.x, dy = b.y - C.y, d = Math.hypot(dx, dy);
      let k = 0;
      while (k < RINGS && (rings[k].broken || ringR(k) < d)) k++;
      // Passed the centre line of a ring that is still standing: it broke.
      for (let q = 0; q < RINGS; q++) if (!rings[q].broken && ringR(q) < d - BR) {
        rings[q].broken = t; broken++; lastBreak = t; b.rings++;
        events.push({ t, type: 'break', team: i, k: q, x: b.x, y: b.y });
      }
      if (k >= RINGS) continue;
      const R = ringR(k);
      if (d + BR <= R) continue;
      const ring = rings[k];
      const rot = ring.a0 + ring.w * t;
      let rel = Math.atan2(dy, dx) - rot;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      if (Math.abs(rel) < (ring.gap + widen) / 2 - BR / R * 0.6) continue;
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
      if (vn > 0) {
        b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny;
        const tx = -ny, ty = nx, kick = (rand() - 0.5) * 120;
        b.vx += tx * kick; b.vy += ty * kick;
        const sp = Math.hypot(b.vx, b.vy), want = clamp(sp, 520, 900);
        b.vx *= want / sp; b.vy *= want / sp;
        events.push({ t, type: 'bounce', team: i, k, x: b.x, y: b.y });
      }
      b.x = C.x + nx * (R - BR); b.y = C.y + ny * (R - BR);
    }
    if (broken >= RINGS) done = true;
    frames.push({ b: balls.map((b) => [b.x, b.y]), widen });
  }
  return { rings, frames, events, endT: t, done, balls: balls.map((b) => b.rings) };
}

function pick(n, seed) {
  let best = null;
  for (let k = 0; k < 8; k++) {
    const r = simulate(n, seed + k * 7919);
    const sc = (r.done ? 50 : 0) - Math.abs(r.endT - 30) + (n > 1 ? -Math.abs(r.balls[0] - r.balls[1]) : 0);
    if (!best || sc > best.sc) { best = r; best.sc = sc; }
  }
  return best;
}

export function createMelody({ W, H, entities, theme, seed, texts = {}, brand = '', song }) {
  const s = W / 720, P = (x) => x * s;
  const n = entities.length;
  const sim = pick(n, seed);
  const keys = Object.keys(SONGS);
  const tune = SONGS[song && SONGS[song] ? song : keys[seed % keys.length]];
  const duration = sim.endT + OUTRO;
  const bounces = sim.events.filter((e) => e.type === 'bounce');
  let winner = 0;
  sim.balls.forEach((v, i) => { if (v > sim.balls[winner]) winner = i; });
  const hue = (k) => `hsl(${(k * 360) / RINGS},90%,60%)`;

  function draw(c, t) {
    const fi = Math.max(0, Math.min(sim.frames.length - 1, Math.floor(t / DT) - 1));
    const f = sim.frames[fi];
    drawBackground(c, W, H, theme);
    const end = t > sim.endT + 0.2;
    header(c, { s, theme, brand, title: texts.title || 'GUESS THE SONG!', sub: end ? (texts.cta || 'DID YOU GET IT?') : (texts.sub || 'EVERY BOUNCE = 1 NOTE'), t, size: 66 });
    const tt = Math.min(t, sim.endT);
    for (let k = 0; k < RINGS; k++) {
      const ring = sim.rings[k];
      const R = P(ringR(k));
      if (ring.broken && tt >= ring.broken) {
        // Shatter: arc pieces fly outward and fade.
        const a = (tt - ring.broken) / 0.7;
        if (a < 1) {
          for (let p = 0; p < 14; p++) {
            const ang = (p / 14) * 6.28 + ring.a0, d = R + P(a * (80 + 120 * h01(p + k * 9)));
            c.globalAlpha = 1 - a; c.strokeStyle = hue(k); c.lineWidth = P(6);
            c.beginPath(); c.arc(P(C.x), P(C.y), d, ang, ang + 0.3); c.stroke();
          }
          c.globalAlpha = 1;
        }
        continue;
      }
      const rot = ring.a0 + ring.w * tt, g = (ring.gap + f.widen) / 2;
      c.strokeStyle = hue(k); c.lineWidth = P(7); c.lineCap = 'round';
      c.shadowColor = hue(k); c.shadowBlur = P(10);
      c.beginPath(); c.arc(P(C.x), P(C.y), R, rot + g, rot - g + 6.2832); c.stroke();
      c.shadowBlur = 0;
    }
    // Bounce flashes and floating notes.
    for (let i = bounces.length - 1; i >= 0; i--) {
      const e = bounces[i], k = (tt - e.t);
      if (k < 0) continue;
      if (k > 0.9) break;
      c.globalAlpha = 1 - k / 0.9; c.fillStyle = theme.text; c.font = `800 ${P(30)}px ${FONT_NUM}`; c.textAlign = 'center';
      c.fillText('♪', P(e.x + (h01(i) - 0.5) * 40), P(e.y - 20 - k * 90));
      c.globalAlpha = 1;
    }
    // Trails then balls.
    for (let i = 0; i < n; i++) {
      for (let q = 8; q >= 1; q--) {
        const g = sim.frames[Math.max(0, fi - q * 2)];
        c.globalAlpha = 0.35 * (1 - q / 9); c.fillStyle = entities[i].color;
        c.beginPath(); c.arc(P(g.b[i][0]), P(g.b[i][1]), P(BR * (1 - q / 12)), 0, 7); c.fill();
      }
      c.globalAlpha = 1;
      drawBadge(c, entities[i], P(f.b[i][0]), P(f.b[i][1]), P(BR + 3), FONT_NUM);
    }
    const left = sim.rings.filter((r) => !r.broken || r.broken > tt).length;
    c.font = `800 ${P(30)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
    c.fillText(`${left} RINGS LEFT`, P(360), P(1040));
    if (n > 1) {
      entities.forEach((e, i) => {
        const x = 360 + (i - (n - 1) / 2) * 150;
        drawBadge(c, e, P(x - 30), P(1100), P(20), FONT_NUM);
        const got = sim.events.filter((v) => v.type === 'break' && v.team === i && v.t <= tt).length;
        c.font = `800 ${P(24)}px ${FONT_NUM}`; c.textAlign = 'left'; c.fillStyle = theme.text; c.fillText(String(got), P(x - 2), P(1109));
      });
    }
    if (end) {
      const k = clamp((t - sim.endT - 0.2) / 0.5);
      c.globalAlpha = k * 0.6; c.fillStyle = theme.ink; c.fillRect(0, P(330), W, P(700)); c.globalAlpha = 1;
      if (n > 1) winnerCard(c, { s, theme, entity: entities[winner], k, line: `BROKE ${sim.balls[winner]} RINGS`, y: 560 });
      reveal(c, { s, theme, top: `IT WAS ${tune.by.toUpperCase()}:`, word: tune.name, k: clamp((t - sim.endT - 0.6) / 0.5), y: n > 1 ? 900 : 700 });
      confetti(c, s, t - sim.endT - 0.2, entities.map((e) => e.color).concat(['#ffd23f', '#fff']), seed);
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    let note = 0, last = -1;
    for (const e of sim.events) {
      const pan = (e.x - 360) / 330;
      if (e.type === 'bounce') {
        if (e.t - last < 0.07) continue;
        last = e.t;
        mx.add(e.t, pluck(midiFreq(tune.notes[note % tune.notes.length] + 12), sr), pan, 0.7);
        note++;
      } else if (e.type === 'break') mx.add(e.t, chime(midiFreq(84 + (e.k % 5) * 2), sr), pan, 0.35);
    }
    mx.add(sim.endT + 0.2, fanfare(sr), 0, 0.9);
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: tune.name, winner: entities[winner] } };
}
