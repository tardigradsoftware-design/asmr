// Code-drawn pixel scenes for the zoom-out story. Each scene is a 48x48 picture and
// holds the previous scene inside one of its pixels (its "slot").
// Order runs from small to big; the last one hides inside the first, so it loops.

export const N = 48;

const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
function stars(c, n, seed) {
  let s = seed;
  for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; const x = s % N; s = (s * 16807) % 2147483647; const y = s % N; px(c, i % 5 ? '#8a8fb0' : '#ffffff', x, y); }
}

export const SCENES = [
  {
    id: 'eye', word: 'AN EYE', slot: [24, 24],
    draw(c) {
      px(c, '#e0812a', 0, 0, N, N);
      for (let y = 2; y < N; y += 7) px(c, '#b85f17', 0, y, N, 2);
      c.fillStyle = '#f5efe2'; c.beginPath(); c.ellipse(24, 24, 22, 15, 0, 0, Math.PI * 2); c.fill();
      const g = c.createRadialGradient(24, 24, 2, 24, 24, 14);
      g.addColorStop(0, '#f2e14a'); g.addColorStop(0.6, '#9fd13b'); g.addColorStop(1, '#3f8f2a');
      c.fillStyle = g; c.beginPath(); c.arc(24, 24, 14, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0b0b12'; c.beginPath(); c.ellipse(24, 24, 3.5, 11, 0, 0, Math.PI * 2); c.fill();
      disc(c, '#ffffff', 30, 18, 2.2);
    },
  },
  {
    id: 'cat', word: 'A CAT', slot: [18, 25],
    draw(c) {
      px(c, '#8fc3e8', 0, 0, N, N);
      px(c, '#d2694a', 0, 40, N, 8);
      c.fillStyle = '#e0812a';
      c.beginPath(); c.moveTo(9, 20); c.lineTo(13, 6); c.lineTo(20, 15); c.fill();
      c.beginPath(); c.moveTo(39, 20); c.lineTo(35, 6); c.lineTo(28, 15); c.fill();
      disc(c, '#e0812a', 24, 26, 16);
      px(c, '#b85f17', 21, 11, 2, 5); px(c, '#b85f17', 25, 11, 2, 5);
      px(c, '#f5efe2', 16, 23, 5, 4); px(c, '#f5efe2', 27, 23, 5, 4);
      px(c, '#7fc23a', 17, 24, 3, 2); px(c, '#7fc23a', 28, 24, 3, 2);
      px(c, '#ff8fa3', 23, 29, 2, 2);
      px(c, '#3a2412', 22, 32, 1, 1); px(c, '#3a2412', 25, 32, 1, 1); px(c, '#3a2412', 23, 33, 2, 1);
      c.strokeStyle = '#fff6e5'; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(4, 29); c.lineTo(17, 30); c.moveTo(4, 33); c.lineTo(17, 32); c.moveTo(44, 29); c.lineTo(31, 30); c.moveTo(44, 33); c.lineTo(31, 32); c.stroke();
    },
  },
  {
    id: 'house', word: 'A HOUSE', slot: [31, 29],
    draw(c) {
      px(c, '#8fd0ff', 0, 0, N, N);
      disc(c, '#fff3a6', 40, 8, 4);
      px(c, '#5bbf4a', 0, 40, N, 8);
      px(c, '#f6e6c8', 8, 22, 32, 18);
      c.fillStyle = '#d9412f'; c.beginPath(); c.moveTo(4, 23); c.lineTo(24, 8); c.lineTo(44, 23); c.fill();
      px(c, '#7a4a2a', 13, 29, 7, 11);
      px(c, '#ffd23f', 18, 34, 1, 1);
      px(c, '#ffffff', 26, 25, 11, 9); px(c, '#2c4f7c', 27, 26, 9, 7);
      px(c, '#e0812a', 30, 29, 3, 3); px(c, '#e0812a', 30, 28, 1, 1); px(c, '#e0812a', 32, 28, 1, 1);
      px(c, '#7fc23a', 31, 29, 1, 1);
      px(c, '#9a9a9a', 32, 10, 4, 7);
    },
  },
  {
    id: 'city', word: 'A CITY', slot: [21, 39],
    draw(c) {
      px(c, '#ffb27a', 0, 0, N, N);
      px(c, '#ff8fa3', 0, 0, N, 10);
      const b = [[0, 22, 7, '#5a6b8c'], [7, 14, 6, '#6f7fa3'], [13, 26, 5, '#4b5a78'], [18, 10, 7, '#8492b5'], [25, 20, 6, '#5a6b8c'], [31, 6, 8, '#6f7fa3'], [39, 18, 9, '#4b5a78']];
      for (const [x, y, w, col] of b) {
        px(c, col, x, y, w, 38 - y);
        for (let yy = y + 2; yy < 36; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) px(c, (xx * yy) % 7 ? '#ffe08a' : '#39466a', xx, yy);
      }
      px(c, '#5bbf4a', 0, 38, N, 10);
      px(c, '#6b6b6b', 0, 43, N, 2);
      px(c, '#f6e6c8', 20, 39, 3, 2); px(c, '#d9412f', 19, 38, 5, 1);
      px(c, '#f6e6c8', 30, 39, 3, 2); px(c, '#3b6bff', 29, 38, 5, 1);
    },
  },
  {
    id: 'island', word: 'AN ISLAND', slot: [23, 23],
    draw(c) {
      px(c, '#1f78c8', 0, 0, N, N);
      for (let y = 3; y < N; y += 6) for (let x = (y % 12) / 2; x < N; x += 9) px(c, '#4d9be0', x, y, 3, 1);
      c.fillStyle = '#f3dc9a'; c.beginPath(); c.ellipse(24, 25, 19, 14, -0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4cae4f'; c.beginPath(); c.ellipse(24, 24, 15, 10, -0.2, 0, Math.PI * 2); c.fill();
      px(c, '#6f7fa3', 21, 21, 5, 4); px(c, '#8492b5', 22, 20, 2, 1);
      px(c, '#2f7d33', 12, 27, 2, 2); px(c, '#2f7d33', 33, 20, 2, 2); px(c, '#2f7d33', 30, 29, 2, 2);
    },
  },
  {
    id: 'earth', word: 'EARTH', slot: [29, 19],
    draw(c) {
      px(c, '#05060f', 0, 0, N, N);
      stars(c, 40, 7);
      const g = c.createRadialGradient(19, 18, 3, 24, 24, 19);
      g.addColorStop(0, '#5fb4ff'); g.addColorStop(1, '#14408f');
      c.fillStyle = g; c.beginPath(); c.arc(24, 24, 18, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3f9f45';
      c.beginPath(); c.ellipse(28, 19, 7, 5, 0.4, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(16, 28, 5, 8, -0.3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(32, 32, 4, 3, 0, 0, Math.PI * 2); c.fill();
      px(c, '#ffffff', 18, 7, 10, 2); px(c, '#ffffff', 20, 40, 8, 2);
      c.strokeStyle = 'rgba(140,200,255,0.6)'; c.lineWidth = 1; c.beginPath(); c.arc(24, 24, 18.5, 0, Math.PI * 2); c.stroke();
    },
  },
  {
    id: 'solar', word: 'THE SOLAR SYSTEM', slot: [37, 24],
    draw(c) {
      px(c, '#05060f', 0, 0, N, N);
      stars(c, 30, 11);
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.6;
      for (const r of [7, 10, 13, 17, 21]) { c.beginPath(); c.arc(24, 24, r, 0, Math.PI * 2); c.stroke(); }
      const g = c.createRadialGradient(24, 24, 0, 24, 24, 6);
      g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff8a1f');
      c.fillStyle = g; c.beginPath(); c.arc(24, 24, 5, 0, Math.PI * 2); c.fill();
      px(c, '#b0b0b0', 31, 24); px(c, '#e8c27a', 21, 14); px(c, '#2f6fd8', 37, 24); px(c, '#d9542f', 9, 30, 2, 2);
      px(c, '#e8b07a', 34, 41, 3, 3); px(c, '#f0d89a', 6, 13, 2, 2);
    },
  },
  {
    id: 'galaxy', word: 'THE GALAXY', slot: [31, 16],
    draw(c) {
      px(c, '#04040c', 0, 0, N, N);
      stars(c, 50, 3);
      for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 220; k++) {
        const a = arm * Math.PI + k * 0.045, r = 2 + k * 0.095;
        const x = 24 + Math.cos(a) * r + Math.sin(k * 1.7) * 1.4, y = 24 + Math.sin(a) * r * 0.8 + Math.cos(k * 2.3) * 1.4;
        px(c, k % 6 ? (k % 3 ? '#7f5cff' : '#5fa8ff') : '#ffffff', Math.round(x), Math.round(y));
      }
      const g = c.createRadialGradient(24, 24, 0, 24, 24, 7);
      g.addColorStop(0, '#fff7e0'); g.addColorStop(0.5, 'rgba(255,214,150,0.8)'); g.addColorStop(1, 'rgba(127,92,255,0)');
      c.fillStyle = g; c.beginPath(); c.arc(24, 24, 7, 0, Math.PI * 2); c.fill();
      px(c, '#ffe08a', 31, 16);
    },
  },
];
