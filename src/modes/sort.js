// Color Sort: tubes of mixed balls; a solver sorts them one move at a time.
// Balls wear the contestants (colours, flags, players or names).

import { drawBadge } from '../entities.js';
import { drawBackground, FONT_NUM } from '../hud.js';
import { Mixer, pop, clack, chime, fanfare, marimba, scaleFreq } from '../audio.js';
import { clamp, makeRand, header, reveal, confetti, easeInOut } from './common.js';

const CAP = 4, OUTRO = 4.6;

function solve(start) {
  const seen = new Set(), path = [];
  const key = (s) => s.map((t) => t.join('')).sort().join('|');
  const done = (s) => s.every((t) => t.length === 0 || (t.length === CAP && t.every((v) => v === t[0])));
  let budget = 300000;
  function dfs(s) {
    if (done(s)) return true;
    if (--budget < 0) return false;
    const k = key(s);
    if (seen.has(k)) return false;
    seen.add(k);
    const moves = [];
    s.forEach((a, i) => {
      if (!a.length || (a.length === CAP && a.every((v) => v === a[0]))) return;
      const top = a[a.length - 1], same = a.every((v) => v === top);
      let usedEmpty = false;
      s.forEach((b, j) => {
        if (i === j || b.length >= CAP) return;
        if (!b.length) { if (same || usedEmpty) return; usedEmpty = true; moves.push([i, j, 1]); }
        else if (b[b.length - 1] === top) moves.push([i, j, 0]);
      });
    });
    for (const [i, j] of moves.sort((x, y) => x[2] - y[2])) {
      s[j].push(s[i].pop());
      path.push([i, j]);
      if (dfs(s)) return true;
      path.pop();
      s[i].push(s[j].pop());
    }
    return false;
  }
  return dfs(start.map((t) => t.slice())) ? path.slice() : null;
}

function makePuzzle(k, seed) {
  for (let tries = 0; tries < 30; tries++) {
    const rand = makeRand(seed + tries * 101);
    const balls = [];
    for (let c = 0; c < k; c++) for (let i = 0; i < CAP; i++) balls.push(c);
    for (let i = balls.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [balls[i], balls[j]] = [balls[j], balls[i]]; }
    const tubes = [];
    for (let c = 0; c < k; c++) tubes.push(balls.slice(c * CAP, c * CAP + CAP));
    tubes.push([], []);
    const moves = solve(tubes);
    if (moves) return { tubes, moves };
  }
  return null;
}

export function createSort({ W, H, entities, theme, seed, texts = {}, brand = '' }) {
  const s = W / 720, P = (x) => x * s;
  const k = entities.length;
  const { tubes: start, moves } = makePuzzle(k, seed);
  const n = start.length;
  const md = clamp(26 / moves.length, 0.22, 0.55);
  const T0 = 1.2, endT = T0 + moves.length * md;
  const duration = endT + OUTRO;
  // Layout: one row up to 6 tubes, else two.
  const rows = n > 6 ? 2 : 1, per = Math.ceil(n / rows);
  const BR = 26, TW = 66, TH = CAP * 56 + 26;
  const pos = Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / per), c = i % per, inRow = r === rows - 1 ? n - per * (rows - 1) : per;
    return { x: 360 + (c - (inRow - 1) / 2) * 104, y: (rows === 1 ? 560 : 420 + r * 330) };
  });
  const ballY = (i, slot) => pos[i].y + TH - 18 - BR - slot * 56;
  // Replays the moves to know which tubes are finished, for the chimes.
  const events = [];
  {
    const st = start.map((t) => t.slice());
    moves.forEach(([a, b], m) => {
      st[b].push(st[a].pop());
      const t = T0 + (m + 1) * md;
      events.push({ t: T0 + m * md, type: 'lift', x: pos[a].x });
      events.push({ t: t - md * 0.15, type: 'drop', x: pos[b].x, slot: st[b].length });
      if (st[b].length === CAP && st[b].every((v) => v === st[b][0])) events.push({ t, type: 'done', x: pos[b].x, c: st[b][0] });
    });
  }

  function stateAt(m) {
    const st = start.map((t) => t.slice());
    for (let i = 0; i < m; i++) st[moves[i][1]].push(st[moves[i][0]].pop());
    return st;
  }

  function draw(c, t) {
    drawBackground(c, W, H, theme);
    const solved = t > endT + 0.2;
    const mi = clamp(Math.floor((t - T0) / md), 0, moves.length);
    header(c, { s, theme, brand, title: solved ? 'SOLVED!' : (texts.title || 'CAN AI SOLVE IT?'), sub: solved ? (texts.cta || 'COULD YOU DO IT FASTER?') : `MOVE ${mi} / ${moves.length}`, t, size: 66 });
    const st = stateAt(mi);
    let flying = null;
    if (t >= T0 && mi < moves.length) {
      const [a, b] = moves[mi];
      flying = { a, b, c: st[a][st[a].length - 1], p: (t - T0 - mi * md) / md };
      st[a].pop();
    }
    // Tubes.
    pos.forEach(({ x, y }, i) => {
      const full = st[i].length === CAP && st[i].every((v) => v === st[i][0]);
      c.fillStyle = full ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)';
      c.strokeStyle = full ? theme.accent : 'rgba(255,255,255,0.55)'; c.lineWidth = P(4);
      c.beginPath(); c.roundRect(P(x - TW / 2), P(y), P(TW), P(TH), [P(6), P(6), P(TW / 2), P(TW / 2)]); c.fill(); c.stroke();
      st[i].forEach((v, slot) => drawBadge(c, entities[v], P(x), P(ballY(i, slot)), P(BR), FONT_NUM));
    });
    if (flying) {
      const { a, b, p } = flying;
      const top = Math.min(pos[a].y, pos[b].y) - 50;
      const y0 = ballY(a, st[a].length), y1 = ballY(b, st[b].length);
      let x, y;
      if (p < 0.3) { x = pos[a].x; y = y0 + (top - y0) * easeInOut(p / 0.3); }
      else if (p < 0.65) { x = pos[a].x + (pos[b].x - pos[a].x) * easeInOut((p - 0.3) / 0.35); y = top; }
      else { x = pos[b].x; y = top + (y1 - top) * easeInOut((p - 0.65) / 0.35); }
      drawBadge(c, entities[flying.c], P(x), P(y), P(BR), FONT_NUM);
    }
    // Sparkle rings on finished tubes.
    for (const e of events) {
      if (e.type !== 'done') continue;
      const q = (t - e.t) / 0.6;
      if (q < 0 || q > 1) continue;
      const tube = pos.find((p) => p.x === e.x);
      c.globalAlpha = 1 - q; c.strokeStyle = entities[e.c].color; c.lineWidth = P(6);
      c.beginPath(); c.roundRect(P(e.x - TW / 2 - q * 30), P(tube.y - q * 30), P(TW + q * 60), P(TH + q * 60), P(30)); c.stroke();
      c.globalAlpha = 1;
    }
    if (solved) {
      const q = clamp((t - endT - 0.2) / 0.5);
      reveal(c, { s, theme, top: 'SORTED IN', word: `${moves.length} MOVES`, k: q, y: 1120 });
      confetti(c, s, t - endT - 0.2, entities.map((e) => e.color), seed);
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    for (const e of events) {
      const pan = (e.x - 360) / 330;
      if (e.type === 'lift') mx.add(e.t, pop(sr, 1100), pan, 0.25);
      else if (e.type === 'drop') { mx.add(e.t, clack(sr), pan, 0.4); mx.add(e.t, marimba(scaleFreq(e.slot + 2), sr), pan, 0.35); }
      else if (e.type === 'done') mx.add(e.t, chime(1046.5, sr), pan, 0.5);
    }
    mx.add(endT + 0.2, fanfare(sr), 0, 1);
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: `${moves.length} moves`, moves: moves.length } };
}
