// Crush & Split mode: drawing, timing and sound around crush-sim.js.
// The physics is computed ahead in small background slices and cached as compact frames,
// so playback stays smooth even with ten thousand balls. A slow-motion final stroke.

import { drawBackground, sticker, easeOutBack, FONT_NUM, FONT_TITLE } from '../hud.js';
import { Mixer, thud, hiss, pop, crunch, fanfare, marimba, scaleFreq, chime } from '../audio.js';
import { clamp, h01 } from './common.js';
import { GLASS, PLATE, DT, PRESS, pressTimes, plateAt, initState, step, floorY } from './crush-sim.js';

const PALETTE = ['#19d3ff', '#3b6bff', '#a64dff', '#ff4fd8', '#ff3b5c', '#ff8a1f', '#ffd60a', '#2ee66b'];
const LAST = 15, SLOW = 0.28, PRE = 0.2, POST = 1.3, OUTRO = 3.6;

export function createCrush({ W, H, theme, seed, texts = {}, brand = '' }) {
  const s = W / 720, P = (x) => x * s;
  const times = pressTimes(60).slice(0, LAST + 1);
  const Tf = times[LAST];
  const simEnd = Tf + PRESS.down + POST + 0.4;
  // Video time -> sim time, with the last stroke in slow motion.
  const a = Tf - PRE, b = Tf + PRESS.down + POST, slowLen = (b - a) / SLOW;
  const toSim = (v) => (v < a ? v : v < a + slowLen ? a + (v - a) * SLOW : b + (v - a - slowLen));
  const toVideo = (t) => (t < a ? t : t < b ? a + (t - a) / SLOW : a + slowLen + (t - b));
  const duration = toVideo(simEnd) + OUTRO;

  // Cached frames, one per sim step: positions as Int16 (quarter pixels) plus a palette
  // and radius table shared until the next crush.
  const st = initState(seed);
  const frames = [], events = [];
  let tables = null, finished = false;
  function advance(budgetMs) {
    const t0 = performance.now();
    while (!finished && performance.now() - t0 < budgetMs) {
      const before = events.length;
      step(st, times, events);
      if (!tables || events.length !== before || frames.length === 0) tables = { r: st.r.slice(0, st.n), g: st.gen.slice(0, st.n) };
      const xy = new Int16Array(st.n * 2);
      for (let i = 0; i < st.n; i++) { xy[i * 2] = st.x[i] * 4; xy[i * 2 + 1] = st.y[i] * 4; }
      frames.push({ xy, n: st.n, tab: tables.r.length >= st.n ? tables : (tables = { r: st.r.slice(0, st.n), g: st.gen.slice(0, st.n) }) });
      if (st.t >= simEnd) finished = true;
    }
  }
  const ensure = (t) => { while (!finished && frames.length * DT < t + DT) advance(50); };
  // Background warm-up so the dense part is ready before playback gets there.
  if (typeof window !== 'undefined') {
    const tick = () => { if (finished) return; advance(12); setTimeout(tick, 4); };
    setTimeout(tick, 30);
  }

  const crushAt = () => events.filter((e) => e.type === 'crush');

  function drawGlass(c) {
    const { x0, x1, y0, y1, corner } = GLASS;
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = P(5); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(P(x1), P(y0)); c.lineTo(P(x0), P(y0)); c.lineTo(P(x0), P(y1 - corner)); c.quadraticCurveTo(P(x0), P(y1), P(x0 + corner), P(y1));
    c.lineTo(P(x1 - corner), P(y1)); c.quadraticCurveTo(P(x1), P(y1), P(x1), P(y1 - corner)); c.closePath(); c.stroke();
    // Hazard base.
    hazard(c, x0 - 20, y1 + 16, x1 - x0 + 40, 14);
  }

  function hazard(c, x, y, w, h) {
    c.save(); c.beginPath(); c.rect(P(x), P(y), P(w), P(h)); c.clip();
    c.fillStyle = '#ffcc00'; c.fillRect(P(x), P(y), P(w), P(h));
    c.fillStyle = '#1b1b1b';
    for (let k = -1; k < w / 16 + 1; k++) { c.beginPath(); c.moveTo(P(x + k * 16), P(y + h)); c.lineTo(P(x + k * 16 + 8), P(y + h)); c.lineTo(P(x + k * 16 + 8 + h), P(y)); c.lineTo(P(x + k * 16 + h), P(y)); c.fill(); }
    c.restore();
  }

  function drawPress(c, py) {
    hazard(c, 300, 286, 120, 12);
    c.fillStyle = '#9aa1aa'; c.fillRect(P(300), P(298), P(120), P(8));
    const g = c.createLinearGradient(P(345), 0, P(375), 0);
    g.addColorStop(0, '#6b727b'); g.addColorStop(0.5, '#e4e8ec'); g.addColorStop(1, '#6b727b');
    c.fillStyle = g; c.fillRect(P(347), P(306), P(26), P(Math.max(0, py - 60 - 306)));
    const hg = c.createLinearGradient(0, P(py - 60), 0, P(py));
    hg.addColorStop(0, '#c9ced6'); hg.addColorStop(1, '#7d848e');
    c.fillStyle = hg;
    c.beginPath(); c.moveTo(P(330), P(py - 60)); c.lineTo(P(390), P(py - 60)); c.lineTo(P(360 + PLATE.half), P(py - 14)); c.lineTo(P(360 - PLATE.half), P(py - 14)); c.closePath(); c.fill();
    hazard(c, 360 - PLATE.half, py - 14, PLATE.half * 2, 14);
  }

  function draw(c, v) {
    const t = Math.min(toSim(v), simEnd);
    ensure(t);
    const f = frames[Math.max(0, Math.min(frames.length - 1, Math.round(t / DT) - 1))];
    drawBackground(c, W, H, theme);
    // Header.
    if (brand) { c.globalAlpha = 0.7; c.fillStyle = theme.text; c.font = `800 ${P(20)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillText(brand, P(360), P(110)); c.globalAlpha = 1; }
    c.font = `800 ${P(40)}px ${FONT_TITLE}`; c.textAlign = 'center';
    c.fillStyle = theme.text; c.fillText(texts.title || 'EVERY CRUSHED BALL', P(360), P(170));
    c.fillStyle = theme.accent; c.fillText(texts.sub || 'SPLITS INTO 3!', P(360), P(218));
    c.font = `800 ${P(24)}px ${FONT_NUM}`; c.fillStyle = theme.text; c.globalAlpha = 0.8;
    c.fillText('CAN THE GLASS HOLD THEM ALL?', P(360), P(258)); c.globalAlpha = 1;
    // Balls, batched by colour.
    const { xy, n, tab } = f;
    for (let col = 0; col < PALETTE.length; col++) {
      c.fillStyle = PALETTE[col];
      c.beginPath();
      for (let i = 0; i < n; i++) {
        if (tab.g[i] % PALETTE.length !== col) continue;
        const x = P(xy[i * 2] / 4), y = P(xy[i * 2 + 1] / 4), r = P(tab.r[i]);
        c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832);
      }
      c.fill();
    }
    // Shine on big balls only (cheap).
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.beginPath();
    for (let i = 0; i < n; i++) { const r = tab.r[i]; if (r < 6) continue; const x = P(xy[i * 2] / 4 - r * 0.3), y = P(xy[i * 2 + 1] / 4 - r * 0.35); c.moveTo(x + P(r * 0.28), y); c.arc(x, y, P(r * 0.28), 0, 6.2832); }
    c.fill();
    const plate = plateAt(times, t);
    drawPress(c, plate.y);
    drawGlass(c);
    // Sparks at the plate edges on impact.
    for (const e of crushAt()) {
      const k = (t - e.t) / 0.35;
      if (k < 0 || k > 1) continue;
      c.strokeStyle = '#fff6c2'; c.lineWidth = P(2); c.globalAlpha = 1 - k;
      c.beginPath();
      for (let q = 0; q < 14; q++) {
        const side = q % 2 ? 1 : -1, ang = -0.2 - h01(q + e.k * 13) * 1.2, len = 40 + 80 * h01(q * 3 + e.k);
        const sx = 360 + side * PLATE.half, sy = PLATE.low - 4;
        c.moveTo(P(sx + side * k * len * 0.4), P(sy + Math.sin(ang) * k * len * 0.4));
        c.lineTo(P(sx + side * (k * len * 0.4 + Math.cos(ang) * 18)), P(sy + Math.sin(ang) * (k * len * 0.4 + 18)));
      }
      c.stroke(); c.globalAlpha = 1;
    }
    // Counter with a "+N" pop after each crush.
    c.font = `800 ${P(22)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text; c.globalAlpha = 0.7;
    c.fillText('BALLS', P(360), P(1068)); c.globalAlpha = 1;
    const last = crushAt().filter((e) => e.t <= t).pop();
    const pulse = last ? 1 + 0.18 * Math.max(0, 1 - (t - last.t) / 0.25) : 1;
    c.save(); c.translate(P(360), P(1128)); c.scale(pulse, pulse);
    c.font = `800 ${P(64)}px ${FONT_NUM}`; c.fillStyle = theme.text; c.fillText(n.toLocaleString('en-US'), 0, 0);
    c.restore();
    if (last && last.add > 0 && t - last.t < 0.9) {
      c.globalAlpha = 1 - (t - last.t) / 0.9; c.font = `800 ${P(30)}px ${FONT_NUM}`; c.fillStyle = theme.accent; c.textAlign = 'left';
      c.fillText(`+${last.add.toLocaleString('en-US')}`, P(360 + 30 + String(n).length * 20), P(1100 - (t - last.t) * 40)); c.globalAlpha = 1;
    }
    // Slow motion badge and the ending.
    const inSlow = v >= a && v < a + slowLen;
    if (inSlow) {
      c.font = `800 ${P(22)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = '#ff5c5c';
      c.fillText('● SLOW MOTION', P(360), P(1190));
      c.strokeStyle = 'rgba(255,92,92,0.7)'; c.lineWidth = P(4);
      c.strokeRect(P(GLASS.x0 - 14), P(GLASS.y0 - 12), P(GLASS.x1 - GLASS.x0 + 28), P(GLASS.y1 - GLASS.y0 + 40));
    }
    const endV = toVideo(simEnd);
    if (v > endV - 0.6) {
      const k = clamp((v - endV + 0.6) / 0.5);
      c.globalAlpha = k * 0.72; c.fillStyle = theme.ink; c.fillRect(0, P(480), W, P(330)); c.globalAlpha = 1;
      const pk = easeOutBack(k);
      c.save(); c.translate(P(360), P(620)); c.scale(pk, pk);
      sticker(c, s, 'THE GLASS IS FULL!', 0, 0, 52, theme.text, theme.ink);
      sticker(c, s, `${n.toLocaleString('en-US')} BALLS`, 0, P(96), 74, theme.accent, theme.ink);
      c.restore();
      c.globalAlpha = clamp((v - endV) / 0.5); c.font = `800 ${P(24)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
      c.fillText('HOW MANY DID YOU GUESS?', P(360), P(790)); c.globalAlpha = 1;
    }
  }

  function audio(sr = 44100) {
    ensure(simEnd);
    const mx = new Mixer(duration, sr);
    times.forEach((tp, k) => {
      const slow = k === LAST;
      mx.add(toVideo(tp), hiss(sr, slow ? 1.1 : 0.4), 0, slow ? 0.6 : 0.35);
    });
    for (const e of crushAt()) {
      const v = toVideo(e.t), slow = e.k === LAST;
      mx.add(v, thud(sr), 0, slow ? 1 : 0.8);
      mx.add(v, crunch(sr), 0, Math.min(1, 0.3 + e.n * 0.02));
      // A spray of pops that grows with the number of new balls.
      const m = Math.min(40, 2 + Math.round(Math.sqrt(e.add) * 1.5));
      for (let q = 0; q < m; q++) mx.add(v + 0.03 + q * (slow ? 0.05 : 0.018), pop(sr, 700 + (q % 7) * 120), (q % 2 ? 1 : -1) * (0.3 + 0.6 * h01(q)), 0.14);
      mx.add(v + 0.1, marimba(scaleFreq(Math.min(12, e.k)), sr), 0, 0.35);
    }
    const endV = toVideo(simEnd);
    mx.add(endV - 0.5, fanfare(sr), 0, 1);
    mx.add(endV - 0.4, chime(1046.5, sr), 0, 0.5);
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: 'full' } };
}
