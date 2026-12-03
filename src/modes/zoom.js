// Infinite Zoom: the camera dives into one pixel of a pixel picture; inside that pixel
// waits the next picture. The last one dives back into the first, so the video loops.

import { drawBackground, FONT_NUM } from '../hud.js';
import { Mixer, whoosh, marimba, scaleFreq, chime } from '../audio.js';
import { clamp, header, easeInOut, makeRand } from './common.js';
import { pictureGrid, pictureInfo, pictureIds } from './pictures.js';

const N = 24, F = { x: 60, y: 360, w: 600 }, LEVEL = 3.6;

export function createZoom({ W, H, theme, seed, texts = {}, brand = '', count = 6 }) {
  const s = W / 720, P = (x) => x * s;
  const rand = makeRand(seed);
  const all = pictureIds();
  const ids = [];
  while (ids.length < count) { const p = all[Math.floor(rand() * all.length)]; if (!ids.includes(p)) ids.push(p); }
  const grids = ids.map((id) => pictureGrid(id, N, theme.slab));
  const tiles = grids.map((g) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const img = new ImageData(N, N);
    g.forEach(([r, gg, b], i) => { img.data.set([r, gg, b, 255], i * 4); });
    cv.getContext('2d').putImageData(img, 0, 0);
    return cv;
  });
  // In each picture, dive into the central-ish pixel whose colour best matches the next picture.
  const avg = grids.map((g) => g.reduce((a, [r, gg, b]) => [a[0] + r / g.length, a[1] + gg / g.length, a[2] + b / g.length], [0, 0, 0]));
  const target = grids.map((g, i) => {
    const want = avg[(i + 1) % count];
    let best = 0, bd = 1e9;
    for (let y = 6; y < N - 6; y++) for (let x = 6; x < N - 6; x++) {
      const [r, gg, b] = g[y * N + x];
      const d = Math.hypot(r - want[0], gg - want[1], b - want[2]) + Math.hypot(x - N / 2, y - N / 2) * 3;
      if (d < bd) { bd = d; best = y * N + x; }
    }
    return [best % N, Math.floor(best / N)];
  });
  const duration = count * LEVEL;

  function drawPic(c, i, x, y, size, alpha = 1) {
    c.globalAlpha = alpha;
    c.imageSmoothingEnabled = false;
    c.drawImage(tiles[i], x, y, size, size);
    c.imageSmoothingEnabled = true;
    // Pixel grid lines appear as pixels get big.
    const cell = size / N;
    if (cell > P(12)) {
      c.globalAlpha = alpha * clamp((cell - P(12)) / P(40)) * 0.25;
      c.strokeStyle = '#000'; c.lineWidth = Math.max(1, cell * 0.04);
      c.beginPath();
      for (let k = 0; k <= N; k++) { c.moveTo(x + k * cell, y); c.lineTo(x + k * cell, y + size); c.moveTo(x, y + k * cell); c.lineTo(x + size, y + k * cell); }
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  function draw(c, t) {
    drawBackground(c, W, H, theme);
    header(c, { s, theme, brand, title: texts.title || `NAME ALL ${count}!`, sub: texts.sub || 'IT NEVER ENDS…', t: t + 1, size: 70 });
    const lv = Math.floor((t % duration) / LEVEL), p = ((t % duration) - lv * LEVEL) / LEVEL;
    const e = easeInOut(clamp((p - 0.25) / 0.75)); // rest a moment on each picture, then dive
    const z = N ** e;
    const [tx, ty] = target[lv];
    const cellW = F.w / N, T = { x: F.x + (tx + 0.5) * cellW, y: F.y + (ty + 0.5) * cellW }, Cc = { x: F.x + F.w / 2, y: F.y + F.w / 2 };
    const fx = T.x + (Cc.x - T.x) * (1 - e) / z, fy = T.y + (Cc.y - T.y) * (1 - e) / z;
    const map = (x, y) => [Cc.x + (x - fx) * z, Cc.y + (y - fy) * z];
    c.save();
    c.beginPath(); c.roundRect(P(F.x), P(F.y), P(F.w), P(F.w), P(24)); c.clip();
    const [x0, y0] = map(F.x, F.y);
    drawPic(c, lv, P(x0), P(y0), P(F.w * z));
    const [cx0, cy0] = map(T.x - cellW / 2, T.y - cellW / 2), cs = cellW * z;
    drawPic(c, (lv + 1) % count, P(cx0), P(cy0), P(cs), clamp((cs - 30) / 220));
    c.restore();
    c.strokeStyle = theme.text; c.globalAlpha = 0.6; c.lineWidth = P(4);
    c.beginPath(); c.roundRect(P(F.x), P(F.y), P(F.w), P(F.w), P(24)); c.stroke(); c.globalAlpha = 1;
    // Name tag while resting on a picture, and the level dots.
    const tagK = clamp(1 - Math.abs(p - 0.12) / 0.14);
    if (tagK > 0) {
      const info = pictureInfo(ids[lv]);
      c.globalAlpha = tagK; c.font = `800 ${P(40)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.accent;
      c.fillText(info.word, P(360), P(1030)); c.globalAlpha = 1;
    }
    for (let i = 0; i < count; i++) {
      c.fillStyle = i === lv ? theme.accent : 'rgba(255,255,255,0.3)';
      c.beginPath(); c.arc(P(360 + (i - (count - 1) / 2) * 34), P(1090), P(i === lv ? 10 : 7), 0, 7); c.fill();
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    for (let i = 0; i < count; i++) {
      const t0 = i * LEVEL;
      mx.add(t0 + 0.05, chime(523.25 * 2 ** ((i % 5) * 2 / 12), sr), 0, 0.35);
      mx.add(t0 + LEVEL * 0.3, whoosh(sr, LEVEL * 0.7), 0, 0.6);
      [0, 2, 4].forEach((k, j) => mx.add(t0 + LEVEL * 0.35 + j * 0.5, marimba(scaleFreq(i + k), sr), (j - 1) * 0.4, 0.3));
    }
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: ids.map((id) => pictureInfo(id).word).join(', '), pictures: ids } };
}
