// Universe Zoom: starts on one picture and keeps zooming OUT. Each picture turns out to
// be a single pixel of something bigger: eye, cat, house, city, island, Earth, Solar
// System, galaxy… and the galaxy is the pupil of the eye, so the video loops forever.
// Every step asks "what is it part of?" before the answer appears.

import { drawBackground, sticker, easeOutBack, FONT_NUM } from '../hud.js';
import { Mixer, whoosh, marimba, scaleFreq, chime } from '../audio.js';
import { clamp, header, easeInOut } from './common.js';
import { SCENES, N } from './zoom-scenes.js';

const F = { x: 60, y: 330, w: 600 }, LEVEL = 4.2;

function tile(scene, inner) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingEnabled = false;
  scene.draw(c);
  // The slot pixel takes the average colour of the picture inside it.
  if (inner) {
    const d = inner.getContext('2d').getImageData(0, 0, N, N).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4;
    c.fillStyle = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`;
    c.fillRect(scene.slot[0], scene.slot[1], 1, 1);
  }
  return cv;
}

export function createZoom({ W, H, theme, texts = {}, brand = '' }) {
  const s = W / 720, P = (x) => x * s;
  const K = SCENES.length;
  // Draw small to big so each slot can take the colour of the picture inside it,
  // then redraw the first one with the last (the loop).
  const tiles = [];
  SCENES.forEach((sc, i) => { tiles[i] = tile(sc, i ? tiles[i - 1] : null); });
  tiles[0] = tile(SCENES[0], tiles[K - 1]);
  const OUT = 2.2, duration = K * LEVEL + OUT; // ends on the eye again, so a replay is seamless

  function drawPic(c, cv, x, y, size, alpha = 1) {
    c.globalAlpha = alpha;
    c.imageSmoothingEnabled = false;
    c.drawImage(cv, x, y, size, size);
    c.imageSmoothingEnabled = true;
    const cell = size / N;
    if (cell > P(10)) {
      c.globalAlpha = alpha * clamp((cell - P(10)) / P(40)) * 0.22;
      c.strokeStyle = '#000'; c.lineWidth = Math.max(1, cell * 0.04);
      c.beginPath();
      const x0 = Math.max(0, Math.floor((P(F.x) - x) / cell)), x1 = Math.min(N, Math.ceil((P(F.x + F.w) - x) / cell));
      const y0 = Math.max(0, Math.floor((P(F.y) - y) / cell)), y1 = Math.min(N, Math.ceil((P(F.y + F.w) - y) / cell));
      for (let k = x0; k <= x1; k++) { c.moveTo(x + k * cell, y + y0 * cell); c.lineTo(x + k * cell, y + y1 * cell); }
      for (let k = y0; k <= y1; k++) { c.moveTo(x + x0 * cell, y + k * cell); c.lineTo(x + x1 * cell, y + k * cell); }
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  function draw(c, t) {
    drawBackground(c, W, H, theme);
    header(c, { s, theme, brand, title: texts.title || 'WHAT IS IT PART OF?', sub: texts.sub || 'KEEP ZOOMING OUT…', t: t + 1, size: 66 });
    if (t >= K * LEVEL) {
      // Twist: the galaxy was the pupil of the eye all along.
      c.save(); c.beginPath(); c.roundRect(P(F.x), P(F.y), P(F.w), P(F.w), P(24)); c.clip();
      drawPic(c, tiles[0], P(F.x), P(F.y), P(F.w)); c.restore();
      c.strokeStyle = theme.text; c.globalAlpha = 0.6; c.lineWidth = P(4);
      c.beginPath(); c.roundRect(P(F.x), P(F.y), P(F.w), P(F.w), P(24)); c.stroke(); c.globalAlpha = 1;
      const k = easeOutBack(clamp((t - K * LEVEL) / 0.4));
      c.save(); c.translate(P(360), P(1030)); c.scale(k, k);
      sticker(c, s, 'THE SAME EYE?!', 0, 0, 62, theme.accent, theme.ink);
      c.restore();
      c.font = `800 ${P(26)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
      c.fillText('IT NEVER ENDS…', P(360), P(1100));
      return;
    }
    const tm = t, lv = Math.floor(tm / LEVEL), p = (tm - lv * LEVEL) / LEVEL;
    const inner = lv, outer = (lv + 1) % K;
    // Rest on the picture (answer shows), then zoom out to the bigger one.
    const e = 1 - easeInOut(clamp((p - 0.4) / 0.6));
    const z = N ** e;
    const [sx, sy] = SCENES[outer].slot;
    const cellW = F.w / N, T = { x: F.x + (sx + 0.5) * cellW, y: F.y + (sy + 0.5) * cellW }, C = { x: F.x + F.w / 2, y: F.y + F.w / 2 };
    const fx = T.x + (C.x - T.x) * (1 - e) / z, fy = T.y + (C.y - T.y) * (1 - e) / z;
    const map = (x, y) => [C.x + (x - fx) * z, C.y + (y - fy) * z];
    c.save();
    c.beginPath(); c.roundRect(P(F.x), P(F.y), P(F.w), P(F.w), P(24)); c.clip();
    const [x0, y0] = map(F.x, F.y);
    drawPic(c, tiles[outer], P(x0), P(y0), P(F.w * z));
    const [cx0, cy0] = map(T.x - cellW / 2, T.y - cellW / 2), cs = cellW * z;
    drawPic(c, tiles[inner], P(cx0), P(cy0), P(cs), clamp((cs - 30) / 220));
    // A ring marks where the last picture went.
    if (p > 0.45) {
      const ring = Math.max(cs / 2 + 10, 26);
      c.strokeStyle = theme.accent; c.lineWidth = P(4); c.globalAlpha = clamp((p - 0.45) / 0.15) * clamp((1 - p) / 0.1 + 0.3);
      c.beginPath(); c.arc(P(cx0 + cs / 2), P(cy0 + cs / 2), P(ring), 0, 7); c.stroke(); c.globalAlpha = 1;
    }
    c.restore();
    c.strokeStyle = theme.text; c.globalAlpha = 0.6; c.lineWidth = P(4);
    c.beginPath(); c.roundRect(P(F.x), P(F.y), P(F.w), P(F.w), P(24)); c.stroke(); c.globalAlpha = 1;
    // Answer for the picture on screen, then the question while zooming out.
    if (p < 0.4) {
      const k = easeOutBack(clamp(p / 0.12));
      c.save(); c.translate(P(360), P(1030)); c.scale(k, k);
      sticker(c, s, SCENES[lv].word + '!', 0, 0, SCENES[lv].word.length > 10 ? 50 : 62, theme.accent, theme.ink);
      c.restore();
    } else {
      const k = clamp((p - 0.42) / 0.1);
      c.globalAlpha = k; c.font = `800 ${P(36)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
      c.fillText('IT\'S PART OF…?', P(360), P(1030)); c.globalAlpha = 1;
    }
    for (let i = 0; i < K; i++) {
      c.fillStyle = i <= lv ? theme.accent : 'rgba(255,255,255,0.3)';
      c.beginPath(); c.arc(P(360 + (i - (K - 1) / 2) * 34), P(1110), P(i === lv ? 10 : 7), 0, 7); c.fill();
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    for (let i = 0; i < K; i++) {
      const t0 = i * LEVEL;
      mx.add(t0 + 0.05, chime(523.25 * 2 ** ((i * 2) / 12), sr), 0, 0.4);
      mx.add(t0 + LEVEL * 0.4, whoosh(sr, LEVEL * 0.6), 0, 0.7);
      [0, 2, 4].forEach((k, j) => mx.add(t0 + LEVEL * 0.45 + j * 0.45, marimba(scaleFreq(i + k), sr), (j - 1) * 0.4, 0.25));
    }
    mx.add(K * LEVEL, chime(1046.5, sr), 0, 0.6);
    mx.add(K * LEVEL + 0.12, chime(1568, sr), 0, 0.4);
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: SCENES.map((x) => x.word).join(' → ') } };
}
