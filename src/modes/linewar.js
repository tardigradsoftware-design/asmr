// Line War: drawing, timing and sound around the rules in linewar-sim.js.

import { simulateDrama, cloneState, step, ARENA, SLOTS, slotAngle } from './linewar-sim.js';
import { drawBadge } from '../entities.js';
import { drawBackground, sticker, roundRect, easeOutBack, FONT_NUM, FONT_TITLE } from '../hud.js';
import { Mixer, marimba, snip, clack, pop, fanfare, scaleFreq } from '../audio.js';

const OUTRO = 4.6;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function firstAfter(events, t) {
  let lo = 0, hi = events.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (events[m].t < t) lo = m + 1; else hi = m; }
  return lo;
}

// Cheap deterministic hash for particle directions.
function h01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function createLineWar({ W, H, entities, theme, seed, texts = {}, brand = '' }) {
  const s = W / 720;
  const teams = entities.length;
  const sim = simulateDrama(teams, seed);
  const duration = sim.endT + OUTRO;
  const ev = sim.events;
  let cur = null;

  function stateAt(t) {
    const target = Math.min(t, sim.endT + 0.001);
    if (!cur || cur.t > target || target - cur.t > 1.5) {
      const k = Math.min(sim.snaps.length - 1, Math.floor(target / sim.every));
      cur = cloneState(sim.snaps[k]);
    }
    const sink = [];
    while (cur.t + 1e-9 < target && !cur.done) step(cur, sink);
    return cur;
  }

  const P = (x) => x * s;

  function drawArena(c, st, t) {
    const { cx, cy, R } = ARENA;
    // One thin line per owned wall slot, so every line reads on its own.
    const wx = new Float32Array(SLOTS), wy = new Float32Array(SLOTS);
    for (let k = 0; k < SLOTS; k++) { wx[k] = P(cx + Math.cos(slotAngle(k)) * R); wy[k] = P(cy + Math.sin(slotAngle(k)) * R); }
    c.save();
    c.lineWidth = Math.max(1.2, P(1.7));
    c.globalAlpha = 1;
    st.teams.forEach((tm, i) => {
      if (!tm.alive || !tm.count) return;
      c.strokeStyle = entities[i].color;
      c.beginPath();
      for (let k = 0; k < SLOTS; k++) {
        if (st.owner[k] !== i) continue;
        c.moveTo(wx[k], wy[k]);
        c.lineTo(P(tm.x), P(tm.y));
      }
      c.stroke();
    });
    c.restore();

    c.save();
    c.shadowColor = theme.text;
    c.shadowBlur = P(14);
    c.strokeStyle = theme.text;
    c.lineWidth = P(4);
    c.beginPath();
    c.arc(P(cx), P(cy), P(R), 0, Math.PI * 2);
    c.stroke();
    c.restore();

    // The wall takes the colour of whoever holds each slot.
    c.save();
    c.lineWidth = P(5);
    const step2 = (Math.PI * 2) / SLOTS;
    for (let k = 0; k < SLOTS; k++) {
      const o = st.owner[k];
      if (o < 0 || !st.teams[o].alive) continue;
      c.strokeStyle = entities[o].color;
      c.beginPath();
      c.arc(P(cx), P(cy), P(R), k * step2, (k + 1) * step2 + 0.002);
      c.stroke();
    }
    c.restore();

    // Sparks where lines were cut, rings where a team went out.
    const from = firstAfter(ev, t - 0.6);
    for (let i = from; i < ev.length && ev[i].t <= t; i++) {
      const e = ev[i], age = t - e.t;
      if (e.type === 'cut' && age < 0.4) {
        c.fillStyle = entities[e.victim >= 0 ? e.victim : e.team].color;
        const n = Math.min(8, 2 + e.n);
        for (let k = 0; k < n; k++) {
          const a = h01(i * 13 + k) * Math.PI * 2, sp = 60 + h01(i * 7 + k) * 160;
          c.globalAlpha = 1 - age / 0.4;
          c.beginPath();
          c.arc(P(e.x + Math.cos(a) * sp * age), P(e.y + Math.sin(a) * sp * age), P(2.4), 0, 7);
          c.fill();
        }
      } else if (e.type === 'out' && age < 0.6) {
        c.globalAlpha = 1 - age / 0.6;
        c.strokeStyle = entities[e.team].color;
        c.lineWidth = P(6 * (1 - age / 0.6) + 1);
        c.beginPath();
        c.arc(P(e.x), P(e.y), P(20 + age * 160), 0, 7);
        c.stroke();
      } else if (e.type === 'hit' && e.n > 0 && age < 0.7) {
        c.globalAlpha = 1 - age / 0.7;
        c.fillStyle = entities[e.team].color;
        c.font = `800 ${P(20)}px ${FONT_NUM}`;
        c.textAlign = 'center';
        const dx = (e.x - cx) * 0.12, dy = (e.y - cy) * 0.12;
        c.fillText(`+${e.n}`, P(e.x - dx), P(e.y - dy - age * 40));
      }
    }
    c.globalAlpha = 1;

    const hideBalls = t > sim.endT + 0.4;
    st.teams.forEach((tm, i) => {
      if (!tm.alive || hideBalls) return;
      const e = entities[i];
      drawBadge(c, e, P(tm.x), P(tm.y), P(st.r), FONT_NUM);
      if (e.kind === 'name' || e.kind === 'player') {
        c.font = `800 ${P(15)}px ${FONT_NUM}`;
        c.textAlign = 'center';
        c.lineWidth = P(4);
        c.strokeStyle = 'rgba(0,0,0,0.7)';
        c.strokeText(e.name, P(tm.x), P(tm.y + st.r + 17));
        c.fillStyle = '#fff';
        c.fillText(e.name, P(tm.x), P(tm.y + st.r + 17));
      }
    });
  }

  function drawBoard(c, st) {
    const per = teams > 4 ? Math.ceil(teams / 2) : teams;
    const cw = Math.min(150, 600 / per), ch = 58;
    for (let i = 0; i < teams; i++) {
      const row = Math.floor(i / per), col = i % per;
      const inRow = Math.min(per, teams - row * per);
      const x = 360 - (inRow * cw) / 2 + col * cw + 4, y = 950 + row * (ch + 10);
      const tm = st.teams[i];
      c.globalAlpha = tm.alive ? 1 : 0.35;
      c.fillStyle = 'rgba(0,0,0,0.3)';
      roundRect(c, P(x), P(y), P(cw - 8), P(ch), P(16));
      c.fill();
      drawBadge(c, entities[i], P(x + 26), P(y + ch / 2), P(16), FONT_NUM);
      c.fillStyle = tm.alive ? theme.text : '#999';
      c.font = `800 ${P(cw > 110 ? 24 : 19)}px ${FONT_NUM}`;
      c.textAlign = 'left';
      c.fillText(String(tm.alive ? tm.count : 0), P(x + 48), P(y + ch / 2 + 8));
    }
    c.globalAlpha = 1;
  }

  function drawWinner(c, st, t) {
    const k = clamp((t - sim.endT - 0.3) / 0.5);
    if (k <= 0) return;
    const { cx, cy, R } = ARENA;
    const w = entities[sim.winner];
    c.save();
    c.globalAlpha = k * 0.75;
    c.fillStyle = theme.ink;
    c.beginPath();
    c.arc(P(cx), P(cy), P(R - 3), 0, 7);
    c.fill();
    c.restore();
    const g = c.createRadialGradient(P(cx), P(cy), 0, P(cx), P(cy), P(R));
    g.addColorStop(0, w.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = k * 0.45;
    c.fillStyle = g;
    c.beginPath();
    c.arc(P(cx), P(cy), P(R - 3), 0, 7);
    c.fill();
    c.globalAlpha = 1;
    const pk = easeOutBack(k);
    c.save();
    c.translate(P(cx), P(cy - 30));
    c.scale(pk, pk);
    c.fillStyle = '#ffd23f';
    c.beginPath();
    c.moveTo(P(-46), P(-80)); c.lineTo(P(-46), P(-120)); c.lineTo(P(-24), P(-98)); c.lineTo(P(0), P(-128));
    c.lineTo(P(24), P(-98)); c.lineTo(P(46), P(-120)); c.lineTo(P(46), P(-80)); c.closePath();
    c.fill();
    drawBadge(c, w, 0, 0, P(62), FONT_NUM);
    sticker(c, s, w.name, 0, P(112), w.name.length > 10 ? 44 : 56, theme.accent, theme.ink);
    c.font = `800 ${P(24)}px ${FONT_NUM}`;
    c.textAlign = 'center';
    c.fillStyle = theme.text;
    c.fillText(`CUT ${st.teams[sim.winner].cuts.toLocaleString('en-US')} LINES`, 0, P(158));
    c.restore();
    // Confetti from the seed: same every render.
    const ct = t - sim.endT - 0.3;
    for (let i = 0; i < 90; i++) {
      const x0 = h01(i * 3.1 + seed) * 720, sp = 140 + h01(i * 5.7) * 220, y = -20 + (ct - h01(i) * 0.6) * sp;
      if (y < -20 || y > 1280) continue;
      const x = x0 + Math.sin(ct * 3 + i) * 18;
      c.save();
      c.translate(P(x), P(y));
      c.rotate(ct * 4 + i);
      c.fillStyle = entities[i % teams].color;
      c.fillRect(P(-5), P(-3), P(10), P(6));
      c.restore();
    }
  }

  function draw(c, t) {
    const st = stateAt(t);
    drawBackground(c, W, H, theme);
    if (brand) {
      c.globalAlpha = 0.8;
      c.fillStyle = theme.text;
      c.font = `800 ${P(22)}px ${FONT_NUM}`;
      c.textAlign = 'center';
      c.fillText(brand, P(360), P(118));
      c.globalAlpha = 1;
    }
    const intro = easeOutBack(clamp(t / 0.45));
    const won = t > sim.endT + 0.3;
    c.save();
    c.translate(P(360), P(205));
    c.scale(intro, intro);
    sticker(c, s, won ? (texts.winTitle || 'WE HAVE A WINNER!') : (texts.title || 'WHO WINS?'), 0, 0, won ? 54 : 70, theme.text, theme.ink);
    c.font = `800 ${P(26)}px ${FONT_TITLE}`;
    c.textAlign = 'center';
    c.fillStyle = theme.accent;
    c.fillText(won ? (texts.cta || 'COMMENT WHO PLAYS NEXT!') : (texts.sub || 'ROUND 1'), 0, P(46));
    c.restore();
    drawArena(c, st, t);
    drawWinner(c, st, t);
    drawBoard(c, st);
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    let lastCut = -1;
    for (const e of ev) {
      const pan = (e.x - 360) / 330;
      if (e.type === 'hit') mx.add(e.t, marimba(scaleFreq(e.team * 2 + (e.n % 3)), sr), pan, 0.45);
      else if (e.type === 'cut') {
        if (e.t - lastCut < 0.03) continue;
        lastCut = e.t;
        mx.add(e.t, snip(sr, e.team % 4), pan, 0.18 + Math.min(0.35, e.n * 0.05));
      } else if (e.type === 'clack') mx.add(e.t, clack(sr), pan, 0.5);
      else if (e.type === 'out') { mx.add(e.t, pop(sr, 700), pan, 0.9); mx.add(e.t + 0.05, marimba(scaleFreq(-3), sr), pan, 0.5); }
      else if (e.type === 'win') mx.add(e.t + 0.3, fanfare(sr), 0, 1);
    }
    return mx.finish();
  }

  return { duration, draw, audio, info: { winner: entities[sim.winner], endT: sim.endT } };
}
