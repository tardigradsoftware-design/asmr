// Fruit pictures drawn in code, so every image in the videos is our own work.
// Each draw function paints on a transparent square canvas of size S.

import { rng } from './plan.js';

function wedge(c, cx, cy, r, a0, a1) {
  c.beginPath();
  c.moveTo(cx, cy);
  c.arc(cx, cy, r, a0, a1);
  c.closePath();
}

function seed(c, x, y, len, wid, ang, col) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.beginPath();
  c.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
  c.fillStyle = col;
  c.fill();
  c.restore();
}

function watermelon(c, S) {
  const cx = S / 2, cy = S * 0.25, R = S * 0.48;
  const half = (r, fill) => { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI); c.closePath(); c.fillStyle = fill; c.fill(); };
  half(R, '#2b6e2f');
  half(R * 0.95, '#8fcf5a');
  half(R * 0.9, '#eef7d2');
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.86);
  g.addColorStop(0, '#ff6272');
  g.addColorStop(1, '#e3203d');
  half(R * 0.85, g);
  for (const [rad, n] of [[0.38, 5], [0.62, 7]]) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (i + 0.5) / n;
      seed(c, cx + Math.cos(a) * R * rad, cy + Math.sin(a) * R * rad, S * 0.022, S * 0.012, a, '#2a1616');
    }
  }
}

function orange(c, S) {
  const cx = S / 2, cy = S / 2, R = S * 0.45;
  const disk = (r, fill) => { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
  disk(R, '#f27405');
  disk(R * 0.95, '#ffad42');
  disk(R * 0.9, '#fff0d4');
  const n = 10, step = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = i * step - Math.PI / 2;
    const g = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 0.85);
    g.addColorStop(0, '#ffc233');
    g.addColorStop(1, '#ff8a00');
    wedge(c, cx, cy, R * 0.85, a + 0.045, a + step - 0.045);
    c.fillStyle = g;
    c.fill();
  }
  disk(R * 0.12, '#fff0d4');
}

function kiwi(c, S) {
  const cx = S / 2, cy = S / 2;
  const oval = (rx, ry, fill) => { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
  oval(S * 0.46, S * 0.38, '#6b4a2c');
  const g = c.createRadialGradient(cx, cy, S * 0.08, cx, cy, S * 0.43);
  g.addColorStop(0, '#c9e86f');
  g.addColorStop(1, '#6fae2e');
  oval(S * 0.43, S * 0.35, g);
  oval(S * 0.15, S * 0.1, '#f7f3cf');
  const r = rng(7);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2 + r() * 0.05;
    const k = 1.15 + r() * 0.35;
    seed(c, cx + Math.cos(a) * S * 0.15 * k, cy + Math.sin(a) * S * 0.1 * k, S * 0.014, S * 0.007, a, '#1d1a12');
  }
}

function strawberryPath(S) {
  const p = new Path2D();
  const s = (x) => x * S;
  p.moveTo(s(0.5), s(0.27));
  p.bezierCurveTo(s(0.25), s(0.19), s(0.05), s(0.34), s(0.11), s(0.52));
  p.bezierCurveTo(s(0.18), s(0.71), s(0.4), s(0.86), s(0.5), s(0.93));
  p.bezierCurveTo(s(0.6), s(0.86), s(0.82), s(0.71), s(0.89), s(0.52));
  p.bezierCurveTo(s(0.95), s(0.34), s(0.75), s(0.19), s(0.5), s(0.27));
  return p;
}

function strawberry(c, S) {
  const body = strawberryPath(S);
  const g = c.createRadialGradient(S * 0.4, S * 0.42, S * 0.05, S * 0.5, S * 0.55, S * 0.5);
  g.addColorStop(0, '#ff5a5a');
  g.addColorStop(1, '#c0192c');
  c.fillStyle = g;
  c.fill(body);
  for (let y = 0.33; y < 0.9; y += 0.075) {
    const row = Math.round((y - 0.33) / 0.075);
    for (let x = 0.12 + (row % 2) * 0.04; x < 0.9; x += 0.08) {
      if (c.isPointInPath(body, x * S, y * S)) seed(c, x * S, y * S, S * 0.012, S * 0.008, 1.2, '#ffe28a');
    }
  }
  c.fillStyle = '#3f9a3c';
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i / 5) * Math.PI;
    c.save();
    c.translate(S * 0.5, S * 0.26);
    c.rotate(a + Math.PI / 2);
    c.beginPath();
    c.ellipse(0, -S * 0.07, S * 0.035, S * 0.08, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.fillStyle = '#2e7031';
  c.fillRect(S * 0.485, S * 0.08, S * 0.03, S * 0.17);
}

function cherry(c, S) {
  c.strokeStyle = '#5c7a2a';
  c.lineWidth = S * 0.024;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(S * 0.34, S * 0.55);
  c.quadraticCurveTo(S * 0.38, S * 0.25, S * 0.58, S * 0.1);
  c.moveTo(S * 0.66, S * 0.48);
  c.quadraticCurveTo(S * 0.62, S * 0.25, S * 0.58, S * 0.1);
  c.stroke();
  c.save();
  c.translate(S * 0.64, S * 0.12);
  c.rotate(-0.5);
  c.beginPath();
  c.ellipse(S * 0.1, 0, S * 0.11, S * 0.05, 0, 0, Math.PI * 2);
  c.fillStyle = '#4caf50';
  c.fill();
  c.restore();
  for (const [x, y] of [[0.33, 0.7], [0.66, 0.63]]) {
    const g = c.createRadialGradient(S * (x - 0.05), S * (y - 0.06), S * 0.02, S * x, S * y, S * 0.19);
    g.addColorStop(0, '#ff4a4a');
    g.addColorStop(1, '#7d0012');
    c.beginPath();
    c.arc(S * x, S * y, S * 0.18, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.beginPath();
    c.ellipse(S * (x - 0.06), S * (y - 0.07), S * 0.035, S * 0.02, -0.6, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fill();
  }
}

function avocado(c, S) {
  const pear = (k, fill) => {
    const cx = S * 0.5, s = (v) => v * S * k;
    c.beginPath();
    c.moveTo(cx, S * 0.5 - s(0.42));
    c.bezierCurveTo(cx + s(0.2), S * 0.5 - s(0.42), cx + s(0.22), S * 0.5 - s(0.12), cx + s(0.33), S * 0.5 + s(0.12));
    c.bezierCurveTo(cx + s(0.44), S * 0.5 + s(0.36), cx + s(0.26), S * 0.5 + s(0.46), cx, S * 0.5 + s(0.46));
    c.bezierCurveTo(cx - s(0.26), S * 0.5 + s(0.46), cx - s(0.44), S * 0.5 + s(0.36), cx - s(0.33), S * 0.5 + s(0.12));
    c.bezierCurveTo(cx - s(0.22), S * 0.5 - s(0.12), cx - s(0.2), S * 0.5 - s(0.42), cx, S * 0.5 - s(0.42));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  pear(1.02, '#26421b');
  pear(0.96, '#9cc94a');
  const g = c.createRadialGradient(S * 0.5, S * 0.6, S * 0.05, S * 0.5, S * 0.55, S * 0.42);
  g.addColorStop(0, '#f4f28e');
  g.addColorStop(1, '#bcdc5c');
  pear(0.9, g);
  const pg = c.createRadialGradient(S * 0.45, S * 0.58, S * 0.02, S * 0.5, S * 0.62, S * 0.16);
  pg.addColorStop(0, '#a8693a');
  pg.addColorStop(1, '#5e3317');
  c.beginPath();
  c.arc(S * 0.5, S * 0.62, S * 0.15, 0, Math.PI * 2);
  c.fillStyle = pg;
  c.fill();
}

// name: shown as the answer. article: English "A" or "AN".
export const ARTS = {
  watermelon: { en: 'WATERMELON', article: 'A', tr: 'KARPUZ', draw: watermelon },
  orange: { en: 'ORANGE', article: 'AN', tr: 'PORTAKAL', draw: orange },
  kiwi: { en: 'KIWI', article: 'A', tr: 'KİVİ', draw: kiwi },
  strawberry: { en: 'STRAWBERRY', article: 'A', tr: 'ÇİLEK', draw: strawberry },
  cherry: { en: 'CHERRY', article: 'A', tr: 'KİRAZ', draw: cherry },
  avocado: { en: 'AVOCADO', article: 'AN', tr: 'AVOKADO', draw: avocado },
};

// Draws the fruit on a new canvas. base: slab colour behind the fruit, or null for transparent.
export function makeArtCanvas(name, S = 512, base = null) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d', { willReadFrequently: true });
  if (base) {
    c.fillStyle = base;
    c.fillRect(0, 0, S, S);
  }
  ARTS[name].draw(c, S);
  return cv;
}

// Summed-area table so the average colour of any rectangle costs four lookups.
export function colorSampler(canvas) {
  const S = canvas.width;
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S, S).data;
  const W = S + 1;
  const sr = new Float64Array(W * W), sg = new Float64Array(W * W), sb = new Float64Array(W * W);
  for (let y = 0; y < S; y++) {
    let rr = 0, gg = 0, bb = 0;
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      rr += d[i]; gg += d[i + 1]; bb += d[i + 2];
      const o = (y + 1) * W + x + 1;
      sr[o] = sr[o - W] + rr; sg[o] = sg[o - W] + gg; sb[o] = sb[o - W] + bb;
    }
  }
  // x0..x1 and z0..z1 in 0..1 slab units; z grows toward the camera, like image rows.
  return (x0, x1, z0, z1) => {
    const a = Math.min(S - 1, Math.round(x0 * S)), b = Math.max(a + 1, Math.round(x1 * S));
    const p = Math.min(S - 1, Math.round(z0 * S)), q = Math.max(p + 1, Math.round(z1 * S));
    const n = (b - a) * (q - p);
    const box = (t) => t[q * W + b] - t[p * W + b] - t[q * W + a] + t[p * W + a];
    return [box(sr) / n / 255, box(sg) / n / 255, box(sb) / n / 255];
  };
}
