// Evolution: the same walker after 1, 10 and 100 generations, racing side by side.
// The genetic algorithm runs when the video is built (about a quarter second).

import { drawBackground, roundRect, FONT_NUM, FONT_TITLE } from '../hud.js';
import { Mixer, clack, chime, fanfare, marimba, scaleFreq } from '../audio.js';
import { clamp, header, reveal, confetti } from './common.js';
import { evolve, makeBody, stepBody, centerX, DT } from './evo-sim.js';

const GENS = [1, 10, 100], RACE = 15, OUTRO = 5, M = 100; // 100 px = 1 m
const LANES = [480, 710, 940];
const COLORS = ['#ff6b6b', '#ffd60a', '#2ee66b'];

function trace(g) {
  const b = makeBody(), out = [], steps = [];
  const touching = [true, true, true];
  for (let i = 0; i < RACE / DT; i++) {
    stepBody(b, g);
    b.p.forEach((q, k) => { const on = q.y <= 0.5; if (on && !touching[k]) steps.push(i * DT); touching[k] = on; });
    out.push(b.p.map((q) => [q.x, q.y]));
  }
  return { frames: out, steps };
}

export function createEvolution({ W, H, theme, seed, texts = {}, brand = '' }) {
  const s = W / 720, P = (x) => x * s;
  let champs, lanes;
  // Keep a seed where each shown generation clearly beats the one before.
  for (let k = 0; k < 6; k++) {
    champs = evolve(seed + k * 7919, 100, 24, GENS);
    lanes = GENS.map((g) => trace(champs[g]));
    const d = lanes.map((l) => centerOf(l.frames[l.frames.length - 1]));
    if (d[2] > d[1] + 150 && d[1] > d[0] + 150) break;
  }
  const dist = lanes.map((l) => centerOf(l.frames[l.frames.length - 1]) / M);
  const duration = RACE + 1 + OUTRO;

  function centerOf(f) { return (f[0][0] + f[1][0] + f[2][0]) / 3; }

  function drawLane(c, li, t) {
    const lane = lanes[li], y0 = LANES[li];
    const tt = clamp(t - 1, 0, RACE - DT);
    const f = lane.frames[Math.min(lane.frames.length - 1, Math.floor(tt / DT))];
    const cx = centerOf(f), cam = Math.max(0, cx - 120); // creature sits at x ~ 300
    const ox = 180 - cam;
    c.save();
    c.beginPath(); c.rect(P(40), P(y0 - 190), P(640), P(220)); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(P(40), P(y0 - 190), P(640), P(220));
    // Ground and metre ticks.
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(P(40), P(y0), P(640), P(30));
    c.font = `800 ${P(16)}px ${FONT_NUM}`; c.textAlign = 'center';
    for (let m = Math.floor(cam / M) - 2; m < cam / M + 8; m++) {
      const x = ox + m * M;
      c.fillStyle = m % 5 === 0 ? theme.accent : 'rgba(255,255,255,0.35)';
      c.fillRect(P(x - 1), P(y0), P(2), P(m % 5 === 0 ? 18 : 10));
      if (m % 5 === 0 && m >= 0) c.fillText(`${m}m`, P(x), P(y0 + 28 + 0));
    }
    // Start line.
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.4; c.fillRect(P(ox - 2), P(y0 - 150), P(4), P(150)); c.globalAlpha = 1;
    // Body: muscles then nodes.
    const pts = f.map(([x, y]) => [ox + x, y0 - y - 14]);
    c.strokeStyle = COLORS[li]; c.lineWidth = P(10); c.lineCap = 'round';
    c.beginPath(); c.moveTo(P(pts[0][0]), P(pts[0][1])); c.lineTo(P(pts[1][0]), P(pts[1][1])); c.lineTo(P(pts[2][0]), P(pts[2][1])); c.closePath(); c.stroke();
    c.globalAlpha = 0.25; c.fillStyle = COLORS[li]; c.fill(); c.globalAlpha = 1;
    pts.forEach(([x, y], k) => {
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(P(x), P(y), P(14), 0, 7); c.fill();
      c.fillStyle = theme.ink; c.beginPath(); c.arc(P(x), P(y), P(6), 0, 7); c.fill();
    });
    c.restore();
    // Labels.
    c.font = `800 ${P(28)}px ${FONT_TITLE}`; c.textAlign = 'left'; c.fillStyle = COLORS[li];
    c.fillText(`GEN ${GENS[li]}`, P(58), P(y0 - 152));
    c.font = `800 ${P(28)}px ${FONT_NUM}`; c.textAlign = 'right'; c.fillStyle = theme.text;
    c.fillText(`${Math.max(0, cx / M).toFixed(1)} m`, P(662), P(y0 - 152));
  }

  function draw(c, t) {
    drawBackground(c, W, H, theme);
    const end = t > RACE + 1.2;
    header(c, { s, theme, brand, title: texts.title || 'AI LEARNS TO WALK', sub: end ? (texts.cta || 'WHAT SHOULD IT LEARN NEXT?') : (texts.sub || `GEN 1 vs GEN 10 vs GEN 100`), t, size: 64 });
    for (let i = 0; i < 3; i++) drawLane(c, i, t);
    // Countdown and timer.
    const left = Math.max(0, RACE - (t - 1));
    c.font = `800 ${P(34)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
    c.fillText(t < 1 ? 'READY…' : left > 0 ? `${left.toFixed(1)}s` : 'TIME!', P(360), P(1050));
    if (end) {
      const k = clamp((t - RACE - 1.2) / 0.5);
      c.globalAlpha = k * 0.8; c.fillStyle = theme.ink; c.fillRect(0, P(300), W, P(800)); c.globalAlpha = 1;
      reveal(c, { s, theme, top: `GEN 100 WALKED`, word: `${dist[2].toFixed(1)} METERS`, k, y: 560 });
      c.globalAlpha = clamp((t - RACE - 1.8) / 0.4);
      GENS.forEach((g, i) => {
        c.font = `800 ${P(32)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = COLORS[i];
        c.fillText(`GEN ${g}: ${Math.max(0, dist[i]).toFixed(1)} m`, P(360), P(720 + i * 58));
      });
      c.globalAlpha = 1;
      confetti(c, s, t - RACE - 1.2, COLORS.concat(['#ffffff']), seed);
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    lanes.forEach((l, i) => {
      let last = -1;
      for (const st of l.steps) { if (st - last < 0.08) continue; last = st; mx.add(st + 1, clack(sr), (i - 1) * 0.5, 0.12 + i * 0.06); }
      // A chime every 5 metres.
      let mark = 5;
      l.frames.forEach((f, k) => { const x = centerOf(f) / M; if (x >= mark) { mx.add(1 + k * DT, chime(880 * 2 ** (i / 4), sr), (i - 1) * 0.5, 0.25); mark += 5; } });
    });
    [0, 0.33, 0.66].forEach((d, k) => mx.add(d, marimba(scaleFreq(k * 2), sr), 0, 0.5));
    mx.add(1, marimba(scaleFreq(7), sr), 0, 0.7);
    mx.add(RACE + 1.2, fanfare(sr), 0, 1);
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: `${dist[2].toFixed(1)} m`, dist } };
}
