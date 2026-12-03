// Pieces shared by the 2D modes: header, winner card, confetti and small helpers.
// Every mode lays out at 720x1280 and scales by s = W / 720.

import { sticker, easeOutBack, FONT_NUM, FONT_TITLE } from '../hud.js';
import { drawBadge } from '../entities.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

// Deterministic 0..1 hash.
export function h01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Seeded random generator kept inside a state object, so states can be copied.
export function makeRand(seed) {
  let s = (seed * 2654435761) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Brand line, big title sticker and sub line. Pops in during the first half second.
export function header(c, { s, theme, brand, title, sub, t, size = 70 }) {
  const P = (x) => x * s;
  if (brand) {
    c.globalAlpha = 0.8;
    c.fillStyle = theme.text;
    c.font = `800 ${P(22)}px ${FONT_NUM}`;
    c.textAlign = 'center';
    c.fillText(brand, P(360), P(118));
    c.globalAlpha = 1;
  }
  const k = easeOutBack(clamp(t / 0.45));
  c.save();
  c.translate(P(360), P(205));
  c.scale(k, k);
  const fit = Math.min(size, (size * 15) / Math.max(15, title.length));
  sticker(c, s, title, 0, 0, fit, theme.text, theme.ink);
  if (sub) {
    c.font = `800 ${P(26)}px ${FONT_TITLE}`;
    c.textAlign = 'center';
    c.fillStyle = theme.accent;
    c.fillText(sub, 0, P(46));
  }
  c.restore();
}

// Crown, badge, name and one stat line, scaled in by k (0..1).
export function winnerCard(c, { s, theme, entity, k, line, x = 360, y = 640 }) {
  if (k <= 0) return;
  const P = (v) => v * s;
  const pk = easeOutBack(clamp(k));
  c.save();
  c.translate(P(x), P(y));
  c.scale(pk, pk);
  c.fillStyle = '#ffd23f';
  c.beginPath();
  c.moveTo(P(-46), P(-80)); c.lineTo(P(-46), P(-120)); c.lineTo(P(-24), P(-98)); c.lineTo(P(0), P(-128));
  c.lineTo(P(24), P(-98)); c.lineTo(P(46), P(-120)); c.lineTo(P(46), P(-80)); c.closePath();
  c.fill();
  drawBadge(c, entity, 0, 0, P(62), FONT_NUM);
  sticker(c, s, entity.name, 0, P(112), entity.name.length > 10 ? 44 : 56, theme.accent, theme.ink);
  if (line) {
    c.font = `800 ${P(24)}px ${FONT_NUM}`;
    c.textAlign = 'center';
    c.fillStyle = theme.text;
    c.fillText(line, 0, P(158));
  }
  c.restore();
}

// Big centred word, for reveals ("IT'S A KIWI!").
export function reveal(c, { s, theme, top, word, k, y = 1060 }) {
  if (k <= 0) return;
  const P = (v) => v * s;
  const pk = easeOutBack(clamp(k));
  c.save();
  c.translate(P(360), P(y));
  c.scale(pk, pk);
  if (top) sticker(c, s, top, 0, P(-62), 40, theme.text, theme.ink);
  sticker(c, s, word, 0, 0, Math.min(76, 1100 / Math.max(8, word.length)), theme.accent, theme.ink);
  c.restore();
}

export function confetti(c, s, ct, colors, seed, count = 90) {
  if (ct <= 0) return;
  const P = (v) => v * s;
  for (let i = 0; i < count; i++) {
    const x0 = h01(i * 3.1 + seed) * 720, sp = 140 + h01(i * 5.7) * 220, y = -20 + (ct - h01(i) * 0.6) * sp;
    if (y < -20 || y > 1280) continue;
    const x = x0 + Math.sin(ct * 3 + i) * 18;
    c.save();
    c.translate(P(x), P(y));
    c.rotate(ct * 4 + i);
    c.fillStyle = colors[i % colors.length];
    c.fillRect(P(-5), P(-3), P(10), P(6));
    c.restore();
  }
}

// Small pill with a number, used for live counters.
export function pill(c, s, theme, x, y, label, value) {
  const P = (v) => v * s;
  c.font = `800 ${P(26)}px ${FONT_NUM}`;
  const text = `${label} ${value}`;
  const w = c.measureText(text).width + P(40);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath();
  c.roundRect(P(x) - w / 2, P(y) - P(26), w, P(52), P(26));
  c.fill();
  c.fillStyle = theme.text;
  c.textAlign = 'center';
  c.fillText(text, P(x), P(y) + P(9));
}

// Frame timeline: a sim records one snapshot per step; draw picks the one for time t.
export function frameAt(frames, dt, t) {
  return frames[Math.max(0, Math.min(frames.length - 1, Math.floor(t / dt)))];
}

export const midiFreq = (m) => 440 * 2 ** ((m - 69) / 12);
