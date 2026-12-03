// Sand Picture: coloured sand pours from a moving spout and settles row by row.
// The picture (a fruit or a flag) builds from the bottom up. Guess it before the end.

import { drawBackground, FONT_NUM } from '../hud.js';
import { Mixer, grain, fanfare, hiss, marimba, scaleFreq } from '../audio.js';
import { clamp, header, reveal, confetti, h01 } from './common.js';
import { pictureGrid, pictureInfo, resolvePicture } from './pictures.js';

const N = 90, BOX = { x: 90, y: 400, w: 540 }, CELL = BOX.w / N, G = 2600, SPOUT = 352, OUTRO = 4.4;

export function createSand({ W, H, theme, seed, texts = {}, brand = '', pic }) {
  const s = W / 720, P = (x) => x * s;
  const id = resolvePicture(pic, seed);
  const info = pictureInfo(id);
  const base = theme.slab;
  const px = pictureGrid(id, N, base);
  // Pour order: bottom row first; inside a row the grains land in a shuffled order,
  // so the sand rains down across the whole width.
  const order = [];
  for (let r = N - 1; r >= 0; r--) {
    const row = Array.from({ length: N }, (_, k) => r * N + k);
    for (let k = N - 1; k > 0; k--) { const j = Math.floor(h01(r * 131 + k * 7 + seed) * (k + 1)); [row[k], row[j]] = [row[j], row[k]]; }
    order.push(...row);
  }
  // Emission times speed up as it goes, so the last part rushes in.
  const total = N * N, T0 = 0.8, POUR = 24;
  const te = new Float32Array(total), land = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const u = i / total;
    te[i] = T0 + POUR * (1 - Math.sqrt(1 - u * 0.999)) / (1 - Math.sqrt(0.001));
    const cell = order[i], row = Math.floor(cell / N);
    const h = BOX.y + row * CELL - SPOUT;
    land[i] = te[i] + Math.sqrt((2 * h) / G);
  }
  const endT = land[total - 1] + 0.1;
  const duration = endT + OUTRO;
  // Slight per-grain shade so the surface reads as sand, not flat paint.
  const shade = new Float32Array(total).map((_, i) => 0.9 + h01(i * 1.7 + seed) * 0.2);

  const img = new ImageData(N, N);
  const tile = document.createElement('canvas');
  tile.width = tile.height = N;
  const tc = tile.getContext('2d');

  function settled(t) {
    const d = img.data;
    d.fill(0);
    for (let i = 0; i < total; i++) {
      if (te[i] > t) break;
      if (land[i] > t) continue;
      const cell = order[i], [r, g, b] = px[cell], k = shade[i];
      d[cell * 4] = Math.min(255, r * k); d[cell * 4 + 1] = Math.min(255, g * k); d[cell * 4 + 2] = Math.min(255, b * k); d[cell * 4 + 3] = 255;
    }
    tc.putImageData(img, 0, 0);
  }

  function draw(c, t) {
    drawBackground(c, W, H, theme);
    const done = t > endT + 0.2;
    header(c, { s, theme, brand, title: texts.title || info.ask, sub: done ? (texts.cta || 'DID YOU GET IT?') : (texts.sub || 'BEFORE THE SAND RUNS OUT'), t, size: 68 });
    // Glass frame.
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.roundRect(P(BOX.x - 14), P(BOX.y - 14), P(BOX.w + 28), P(BOX.w + 28), P(20)); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = P(3); c.stroke();
    settled(t);
    c.imageSmoothingEnabled = false;
    c.drawImage(tile, P(BOX.x), P(BOX.y), P(BOX.w), P(BOX.w));
    c.imageSmoothingEnabled = true;
    // Falling grains.
    let lo = 0, hi = total;
    while (lo < hi) { const m = (lo + hi) >> 1; if (te[m] < t - 0.6) lo = m + 1; else hi = m; }
    for (let i = lo; i < total && te[i] <= t; i++) {
      const cell = order[i], col = cell % N;
      const x = BOX.x + (col + 0.5) * CELL;
      if (land[i] <= t) continue;
      const k = t - te[i], y = SPOUT + 0.5 * G * k * k;
      const [r, g, b] = px[cell];
      c.fillStyle = `rgb(${r},${g},${b})`;
      c.fillRect(P(x - CELL * 0.4), P(y), P(CELL * 0.8), P(CELL * 0.8));
    }
    // Sieve bar the sand rains from.
    c.fillStyle = '#8a9099'; c.fillRect(P(BOX.x - 14), P(SPOUT - 12), P(BOX.w + 28), P(12));
    c.fillStyle = 'rgba(0,0,0,0.35)';
    for (let x = BOX.x; x < BOX.x + BOX.w; x += 12) c.fillRect(P(x), P(SPOUT - 3), P(6), P(3));
    // Progress.
    let n = 0; for (let i = 0; i < total && te[i] <= t; i++) if (land[i] <= t) n++;
    const pct = Math.round((n / total) * 100);
    c.font = `800 ${P(34)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = theme.text;
    c.fillText(`${pct}%`, P(360), P(1010));
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.roundRect(P(160), P(1030), P(400), P(16), P(8)); c.fill();
    c.fillStyle = theme.accent; c.beginPath(); c.roundRect(P(160), P(1030), P(Math.max(16, 4 * pct)), P(16), P(8)); c.fill();
    if (done) {
      const k = clamp((t - endT - 0.2) / 0.5);
      reveal(c, { s, theme, top: info.kind === 'flag' ? "IT'S THE FLAG OF" : "IT'S A", word: info.word + '!', k, y: 1150 });
      confetti(c, s, t - endT - 0.2, px.filter((_, i) => i % 997 === 0).map(([r, g, b]) => `rgb(${r},${g},${b})`), seed);
    }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr);
    // Sand: many soft ticks, denser as the pour speeds up.
    for (let i = 0; i < total; i += 7) mx.add(land[i], grain(sr, i % 4), ((order[i] % N) / N - 0.5) * 1.4, 0.08);
    for (let k = T0; k < endT - 0.4; k += 0.45) mx.add(k, hiss(sr, 0.6), 0, 0.12);
    // A soft note at each quarter, rising.
    [0.25, 0.5, 0.75].forEach((q, i) => mx.add(land[Math.floor(total * q)], marimba(scaleFreq(4 + i * 2), sr), 0, 0.5));
    mx.add(endT + 0.2, fanfare(sr), 0, 1);
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: info.word, picture: id } };
}
