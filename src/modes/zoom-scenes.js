// Code-drawn scenes for the endless zoom-in. Every scene is a full 720x1280 picture.
// A chain lists scenes in zoom order; each step names the spot (target) where the next
// scene sits inside this one. The last step's target holds the first scene, so it loops.

export const SW = 720, SH = 1280;
const TAU = Math.PI * 2;

// ---------- Drawing helpers.
function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, rx, ry, rot, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const rrect = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function rad(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function glow(c, x, y, r, col) { c.fillStyle = rad(c, x, y, 0, r, [[0, col], [1, 'rgba(0,0,0,0)']]); c.fillRect(x - r, y - r, r * 2, r * 2); }
function stars(c, n, seed, w = SW, h = SH) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = r(); c.globalAlpha = 0.3 + s * 0.7; disc(c, x, y, s < 0.92 ? 0.8 + s : 1.8 + s, s < 0.8 ? '#cdd6ff' : '#ffffff'); }
  c.globalAlpha = 1;
}
function blob(c, x, y, r, seed, col, lobes = 7, wob = 0.3) {
  const q = rnd(seed), k = []; for (let i = 0; i < lobes; i++) k.push(1 - wob / 2 + q() * wob);
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i <= 64; i++) { const a = (i / 64) * TAU, f = (a / TAU) * lobes, j = Math.floor(f), u = f - j, m = k[j % lobes] * (1 - u) + k[(j + 1) % lobes] * u, rr = r * m; if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill();
}
function gear(c, x, y, r, teeth, col, dark) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const a0 = (i / (teeth * 2)) * TAU, a1 = ((i + 1) / (teeth * 2)) * TAU, rr = i % 2 ? r : r * 1.14; c.lineTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr); c.lineTo(x + Math.cos(a1) * rr, y + Math.sin(a1) * rr); }
  c.closePath(); c.fill();
  disc(c, x, y, r * 0.78, dark); disc(c, x, y, r * 0.66, col);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; disc(c, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.12, dark); }
}
// Open palm facing the viewer, fingers up. (x, y): palm centre, s: size.
function skinHand(c, x, y, s, col, line) {
  c.fillStyle = col;
  const fingers = [[-0.62, -1.55, 0.26, 0.95], [-0.2, -1.78, 0.27, 1.1], [0.22, -1.7, 0.27, 1.05], [0.62, -1.42, 0.24, 0.85]];
  for (const [fx, fy, fw, fh] of fingers) { c.beginPath(); c.roundRect(x + (fx - fw / 2) * s, y + fy * s, fw * s, fh * s + s * 0.6, (fw * s) / 2); c.fill(); }
  c.save(); c.translate(x - 0.85 * s, y + 0.05 * s); c.rotate(-0.75); c.beginPath(); c.roundRect(-0.15 * s, -0.95 * s, 0.32 * s, 1.0 * s, 0.16 * s); c.fill(); c.restore();
  c.beginPath(); c.roundRect(x - 0.86 * s, y - 0.7 * s, 1.72 * s, 1.75 * s, 0.5 * s); c.fill();
  box(c, x - 0.55 * s, y + 0.9 * s, 1.1 * s, 2 * s, col);
  c.strokeStyle = line; c.lineWidth = s * 0.03; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 0.7 * s, y - 0.25 * s); c.quadraticCurveTo(x, y - 0.05 * s, x + 0.75 * s, y - 0.4 * s);
  c.moveTo(x - 0.75 * s, y + 0.1 * s); c.quadraticCurveTo(x - 0.1 * s, y + 0.2 * s, x + 0.55 * s, y + 0.05 * s);
  c.moveTo(x - 0.35 * s, y + 0.85 * s); c.quadraticCurveTo(x - 0.45 * s, y + 0.2 * s, x - 0.2 * s, y - 0.45 * s); c.stroke();
}

// ---------- Scenes.
export const SCENES = {
  galaxy: { word: 'A GALAXY', draw(c) {
    box(c, 0, 0, SW, SH, '#02010a'); stars(c, 900, 3);
    const r = rnd(11);
    for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 1500; k++) {
      const t = k / 1500, ang = arm * Math.PI + t * 3.4 * Math.PI, rr = 18 + t * 430, j = (r() - 0.5) * (12 + t * 70);
      const x = 360 + Math.cos(ang) * (rr + j) - Math.sin(ang) * j * 0.3, y = 640 + Math.sin(ang) * (rr + j) * 0.66;
      c.globalAlpha = (1 - t * 0.6) * (0.25 + r() * 0.75); disc(c, x, y, 0.6 + r() * 2.2, `hsl(${40 + t * 200 + r() * 40},${70 + r() * 30}%,${60 + r() * 30}%)`);
    }
    c.globalAlpha = 1;
    c.fillStyle = rad(c, 360, 640, 0, 190, [[0, 'rgba(255,255,240,1)'], [0.2, 'rgba(255,215,140,0.85)'], [1, 'rgba(255,140,60,0)']]); c.fillRect(0, 400, SW, 480);
    glow(c, 470, 560, 46, 'rgba(255,240,190,0.9)'); disc(c, 470, 560, 9, '#ffffff');
  } },
  solar: { word: 'A SOLAR SYSTEM', draw(c) {
    box(c, 0, 0, SW, SH, '#010106'); stars(c, 380, 5);
    glow(c, 360, -60, 520, 'rgba(255,170,60,0.55)');
    disc(c, 360, -60, 250, rad(c, 360, -60, 0, 250, [[0, '#fffbe0'], [0.6, '#ffd04a'], [1, '#ff8a1a']]));
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2;
    for (const rr of [330, 560, 890, 1150]) { c.beginPath(); c.arc(360, -60, rr, 0, TAU); c.stroke(); }
    disc(c, 525, 226, 12, '#a8a29a'); disc(c, 168, 466, 22, '#e6c78f'); disc(c, 658, 1051, 20, '#d0623a');
    oval(c, 170, 1160, 70, 14, -0.3, 'rgba(230,210,160,0.7)'); disc(c, 170, 1160, 36, '#e2c48a'); oval(c, 170, 1166, 70, 10, -0.3, 'rgba(230,210,160,0.35)');
    glow(c, 430, 827, 50, 'rgba(110,170,255,0.45)');
    disc(c, 430, 827, 28, rad(c, 422, 818, 2, 30, [[0, '#7fd0ff'], [1, '#1d5bc2']]));
    blob(c, 424, 822, 11, 4, '#4fae5a');
  } },
  earth: { word: 'EARTH', draw(c) {
    box(c, 0, 0, SW, SH, '#01020a'); stars(c, 300, 7);
    glow(c, 360, 640, 420, 'rgba(80,150,255,0.45)');
    c.save(); c.beginPath(); c.arc(360, 640, 320, 0, TAU); c.clip();
    box(c, 0, 0, SW, SH, rad(c, 300, 560, 30, 380, [[0, '#3f95ea'], [1, '#0b3576']]));
    blob(c, 200, 420, 120, 21, '#3f9a4a'); blob(c, 250, 470, 60, 22, '#b49a5c');
    blob(c, 520, 560, 110, 23, '#3a8f44'); blob(c, 540, 610, 50, 24, '#c7a96a');
    blob(c, 420, 860, 130, 25, '#46a050'); blob(c, 170, 760, 70, 26, '#3c9248');
    blob(c, 300, 560, 22, 27, '#e8d49a'); blob(c, 300, 560, 15, 28, '#3fa84c');
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 16; c.lineCap = 'round';
    const r = rnd(9); for (let k = 0; k < 14; k++) { const x = 80 + r() * 560, y = 360 + r() * 560; if (Math.hypot(x - 300, y - 560) < 70) continue; c.beginPath(); c.arc(x, y, 40 + r() * 80, r() * 6, r() * 6 + 0.9); c.stroke(); }
    box(c, 0, 0, SW, SH, rad(c, 170, 470, 200, 520, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,20,0.75)']]));
    c.restore();
  } },
  island: { word: 'AN ISLAND', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, SH, [[0, '#0d5c9e'], [1, '#0a4a84']]));
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 3; const r = rnd(5);
    for (let k = 0; k < 70; k++) { const x = r() * SW, y = r() * SH; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 15, y - 6, x + 30, y); c.stroke(); }
    blob(c, 380, 640, 330, 31, 'rgba(64,214,214,0.55)', 9, 0.35);
    blob(c, 380, 640, 270, 32, '#f0dca0', 9, 0.3);
    blob(c, 380, 640, 235, 33, '#3c9a45', 9, 0.3);
    for (let k = 0; k < 40; k++) { const a = r() * TAU, d = 120 + r() * 100; disc(c, 380 + Math.cos(a) * d, 640 + Math.sin(a) * d * 1.1, 10 + r() * 10, '#2e7f38'); }
    rrect(c, 330, 530, 100, 179, 14, '#7c858d');
    for (let k = 0; k < 22; k++) box(c, 335 + (k % 4) * 24, 536 + Math.floor(k / 4) * 30, 18, 22, ['#d9d2c4', '#b85a45', '#e8e8e8', '#a0a8b0'][k % 4]);
  } },
  city: { word: 'A CITY', draw(c) {
    box(c, 0, 0, SW, SH, '#5f6870');
    const r = rnd(12);
    for (let by = 0; by < 9; by++) for (let bx = 0; bx < 5; bx++) {
      const x = 14 + bx * 144, y = 14 + by * 144;
      box(c, x, y, 116, 116, '#8a9298');
      for (let k = 0; k < 4; k++) { const w = 40 + r() * 30, h = 40 + r() * 30, ox = (k % 2) * (116 - w), oy = Math.floor(k / 2) * (116 - h); box(c, x + ox + 4, y + oy + 4, w - 8, h - 8, ['#c8c2b6', '#b4553f', '#e2ded6', '#6f7d8a', '#d9a65b'][Math.floor(r() * 5)]); }
      if (r() < 0.4) { box(c, x, y, 116, 116, '#4f9a45'); for (let k = 0; k < 6; k++) disc(c, x + 15 + r() * 86, y + 15 + r() * 86, 9 + r() * 8, '#2f7a32'); }
    }
    c.strokeStyle = '#e9e3a8'; c.lineWidth = 2; c.setLineDash([12, 12]);
    for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(k * 144 + 2, 0); c.lineTo(k * 144 + 2, SH); c.stroke(); }
    for (let k = 1; k < 9; k++) { c.beginPath(); c.moveTo(0, k * 144 + 2); c.lineTo(SW, k * 144 + 2); c.stroke(); }
    c.setLineDash([]);
    box(c, 446, 894, 148, 172, '#5fae4f'); disc(c, 470, 920, 12, '#2f7a32'); disc(c, 575, 1045, 14, '#2f7a32');
    box(c, 477, 926, 86, 108, '#c9443a');
    c.strokeStyle = '#8f2a22'; c.lineWidth = 4; c.beginPath(); c.moveTo(520, 926); c.lineTo(520, 1034); c.stroke();
  } },
  house: { word: 'A HOUSE', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, 900, [[0, '#59b6f2'], [1, '#c4e8ff']]));
    glow(c, 590, 170, 130, 'rgba(255,245,180,0.9)'); disc(c, 590, 170, 55, '#fff3a6');
    for (const [x, y] of [[150, 220], [420, 330]]) { disc(c, x, y, 40, '#fff'); disc(c, x + 45, y - 12, 50, '#fff'); disc(c, x + 95, y, 38, '#fff'); }
    box(c, 0, 960, SW, 320, lin(c, 0, 960, 0, SH, [[0, '#62c152'], [1, '#3b8f34']]));
    box(c, 120, 560, 480, 410, '#f4e4c4');
    c.fillStyle = '#c9443a'; c.beginPath(); c.moveTo(80, 580); c.lineTo(360, 330); c.lineTo(640, 580); c.fill();
    box(c, 470, 380, 50, 110, '#8f8f8f');
    rrect(c, 180, 760, 120, 210, 8, '#7a4a2a'); disc(c, 280, 870, 7, '#ffd23f');
    box(c, 413, 668, 114, 184, '#ffffff'); box(c, 425, 680, 90, 160, '#3a6a9a');
    box(c, 180, 640, 110, 90, '#ffffff'); box(c, 190, 650, 90, 70, '#bfe1ff');
    for (let k = 0; k < 7; k++) disc(c, 60 + k * 100, 990, 30, '#2f8a2c');
  } },
  cat: { word: 'A CAT', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, SH, [[0, '#3a6a9a'], [1, '#203f60']]));
    c.fillStyle = '#e0812a';
    c.beginPath(); c.moveTo(130, 520); c.lineTo(170, 210); c.lineTo(330, 430); c.fill();
    c.beginPath(); c.moveTo(590, 520); c.lineTo(550, 210); c.lineTo(390, 430); c.fill();
    c.fillStyle = '#ff9fae'; c.beginPath(); c.moveTo(170, 470); c.lineTo(185, 290); c.lineTo(285, 430); c.fill();
    c.beginPath(); c.moveTo(550, 470); c.lineTo(535, 290); c.lineTo(435, 430); c.fill();
    oval(c, 360, 680, 290, 270, 0, '#e8892e');
    c.strokeStyle = '#b85f17'; c.lineWidth = 16; c.lineCap = 'round';
    for (const dx of [-40, 0, 40]) { c.beginPath(); c.moveTo(360 + dx, 420); c.lineTo(360 + dx * 1.2, 520); c.stroke(); }
    oval(c, 360, 820, 150, 110, 0, '#fff4e4');
    for (const ex of [250, 470]) { oval(c, ex, 600, 62, 58, 0, '#f6f0de'); disc(c, ex, 600, 55, rad(c, ex, 600, 5, 55, [[0, '#f2e04a'], [0.6, '#8fcf3a'], [1, '#3f8f2a']])); disc(c, ex, 600, 20, '#05050a'); disc(c, ex + 18, 580, 9, '#ffffff'); }
    c.fillStyle = '#ff8fa3'; c.beginPath(); c.moveTo(335, 760); c.lineTo(385, 760); c.lineTo(360, 790); c.fill();
    c.strokeStyle = '#3a2412'; c.lineWidth = 6; c.beginPath(); c.moveTo(360, 790); c.quadraticCurveTo(340, 830, 310, 815); c.moveTo(360, 790); c.quadraticCurveTo(380, 830, 410, 815); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3;
    for (const sx of [-1, 1]) for (const dy of [-15, 15, 45]) { c.beginPath(); c.moveTo(360 + sx * 120, 800 + dy * 0.4); c.lineTo(360 + sx * 330, 790 + dy); c.stroke(); }
  } },
  eye: { word: 'AN EYE', draw(c) {
    box(c, 0, 0, SW, SH, '#d9761f');
    c.strokeStyle = '#b85f17'; c.lineWidth = 10; const r = rnd(4);
    for (let k = 0; k < 90; k++) { const x = r() * SW, y = r() * SH; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30, y + 50); c.stroke(); }
    oval(c, 360, 640, 340, 300, 0, '#1a1208');
    disc(c, 360, 640, 300, rad(c, 360, 640, 20, 300, [[0, '#f8ec6a'], [0.45, '#b6dc3e'], [1, '#2f7f28']]));
    c.strokeStyle = 'rgba(60,90,20,0.45)'; c.lineWidth = 3;
    for (let k = 0; k < 120; k++) { const a = (k / 120) * TAU + r() * 0.04; c.beginPath(); c.moveTo(360 + Math.cos(a) * 60, 640 + Math.sin(a) * 60); c.lineTo(360 + Math.cos(a) * (220 + r() * 70), 640 + Math.sin(a) * (220 + r() * 70)); c.stroke(); }
    disc(c, 360, 640, 70, '#050208');
    oval(c, 470, 520, 46, 30, -0.6, 'rgba(255,255,255,0.85)');
  } },
  hand: { word: 'A HAND', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, SH, [[0, '#9fd6ff'], [1, '#5a9fd8']]));
    skinHand(c, 360, 780, 190, '#f1c27d', 'rgba(150,90,50,0.5)');
    disc(c, 360, 780, 36, 'rgba(232,170,140,0.6)');
  } },
  skin: { word: 'SKIN', draw(c) {
    box(c, 0, 0, SW, SH, '#e9b48f'); const r = rnd(8);
    for (let k = 0; k < 2200; k++) { c.globalAlpha = 0.15 + r() * 0.25; disc(c, r() * SW, r() * SH, 2 + r() * 8, r() < 0.5 ? '#f4c9a6' : '#d39c78'); }
    c.globalAlpha = 1; c.strokeStyle = 'rgba(160,100,70,0.45)'; c.lineWidth = 3;
    for (let k = 0; k < 40; k++) { const x = r() * SW, y = r() * SH; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60 + r() * 60, y + (r() - 0.5) * 60); c.stroke(); }
    for (let k = 0; k < 50; k++) disc(c, r() * SW, r() * SH, 4 + r() * 4, 'rgba(120,70,50,0.5)');
    disc(c, 360, 640, 42, '#f2a3a0'); disc(c, 360, 640, 34, '#f7c0b8');
  } },
  cell: { word: 'A CELL', draw(c) {
    box(c, 0, 0, SW, SH, '#f6c4c0');
    oval(c, 360, 640, 330, 460, 0, '#e98aa0'); oval(c, 360, 640, 316, 446, 0, '#fbd9e0');
    const r = rnd(6);
    for (let k = 0; k < 14; k++) { const a = r() * TAU, d = 170 + r() * 120; oval(c, 360 + Math.cos(a) * d * 0.8, 640 + Math.sin(a) * d * 1.2, 34, 16, r() * 3, '#f2934a'); }
    c.strokeStyle = '#c66fb0'; c.lineWidth = 5;
    for (let k = 0; k < 8; k++) { const y = 400 + k * 70; c.beginPath(); for (let x = 140; x < 580; x += 10) c.lineTo(x, y + Math.sin(x / 20 + k) * 8); c.stroke(); }
    for (let k = 0; k < 60; k++) disc(c, 120 + r() * 480, 260 + r() * 760, 4, '#a24f9a');
    disc(c, 360, 640, 112, '#8d4bb8'); disc(c, 360, 640, 90, '#b07ad6');
  } },
  dna: { word: 'DNA', draw(c) {
    box(c, 0, 0, SW, SH, rad(c, 360, 640, 50, 760, [[0, '#18386e'], [1, '#050d1f']]));
    const cols = ['#ff5c7a', '#ffd24a', '#4ad6ff', '#7cff6b'];
    for (let y = -40; y < SH + 40; y += 26) {
      const a = y / 120, x1 = 360 + Math.sin(a) * 200, x2 = 360 - Math.sin(a) * 200, front = Math.cos(a) > 0;
      if (Math.abs(y - 640) > 30) { c.strokeStyle = cols[Math.abs(Math.round(y / 26)) % 4]; c.lineWidth = 10; c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.stroke(); }
      disc(c, x1, y, front ? 15 : 10, front ? '#e9f2ff' : '#7b8fb8'); disc(c, x2, y, front ? 10 : 15, front ? '#7b8fb8' : '#e9f2ff');
    }
    glow(c, 360, 640, 60, 'rgba(255,255,255,0.9)'); disc(c, 360, 640, 20, '#ffffff');
  } },
  atom: { word: 'AN ATOM', draw(c) {
    box(c, 0, 0, SW, SH, '#03061a'); stars(c, 120, 13);
    c.strokeStyle = 'rgba(120,200,255,0.7)'; c.lineWidth = 4;
    for (const a of [0, 1.05, 2.1]) {
      c.beginPath(); c.ellipse(360, 640, 320, 110, a, 0, TAU); c.stroke();
      const u = 0.8 + a, ex = Math.cos(u) * 320, ey = Math.sin(u) * 110;
      disc(c, 360 + ex * Math.cos(a) - ey * Math.sin(a), 640 + ex * Math.sin(a) + ey * Math.cos(a), 13, '#7fe0ff');
    }
    glow(c, 360, 640, 110, 'rgba(255,120,120,0.5)');
    const r = rnd(2); for (let k = 0; k < 14; k++) { const a = r() * TAU, d = r() * 22; disc(c, 360 + Math.cos(a) * d, 640 + Math.sin(a) * d, 14, k % 2 ? '#ff5c5c' : '#5c8cff'); }
  } },
  person: { word: 'A PERSON', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, SH, [[0, '#8fd0ff'], [1, '#d8f0ff']]));
    box(c, 0, 1040, SW, 240, '#5bbf4a');
    c.strokeStyle = '#2c3e66'; c.lineWidth = 46; c.lineCap = 'round';
    c.beginPath(); c.moveTo(330, 820); c.lineTo(300, 1040); c.moveTo(390, 820); c.lineTo(420, 1040); c.stroke();
    rrect(c, 280, 560, 160, 290, 50, '#ff5c5c');
    c.strokeStyle = '#ff5c5c'; c.lineWidth = 44;
    c.beginPath(); c.moveTo(300, 600); c.lineTo(220, 790); c.moveTo(420, 600); c.lineTo(510, 470); c.stroke();
    skinHand(c, 520, 420, 28, '#f1c27d', 'rgba(150,90,50,0.4)');
    disc(c, 360, 480, 70, '#f1c27d'); oval(c, 360, 430, 74, 40, 0, '#4a2c16');
    disc(c, 335, 485, 7, '#222'); disc(c, 385, 485, 7, '#222');
    c.strokeStyle = '#7a3a2a'; c.lineWidth = 5; c.beginPath(); c.arc(360, 500, 22, 0.3, Math.PI - 0.3); c.stroke();
  } },
  room: { word: 'A ROOM', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, SH, [[0, '#2f6f73'], [1, '#1f4a4d']]));
    box(c, 0, 1080, SW, 200, '#6b4a33');
    glow(c, 120, 300, 220, 'rgba(255,220,150,0.35)'); c.fillStyle = '#f2d48a'; c.beginPath(); c.moveTo(70, 330); c.lineTo(170, 330); c.lineTo(145, 250); c.lineTo(95, 250); c.fill(); box(c, 115, 330, 10, 300, '#333');
    rrect(c, 40, 820, 640, 270, 40, '#8a2a33'); rrect(c, 40, 700, 640, 160, 40, '#a1343f');
    rrect(c, 300, 560, 150, 330, 60, '#e9b44c');
    disc(c, 375, 480, 66, '#f1c27d'); oval(c, 375, 432, 70, 36, 0, '#2b1a0e');
    c.strokeStyle = '#e9b44c'; c.lineWidth = 40; c.lineCap = 'round'; c.beginPath(); c.moveTo(320, 620); c.lineTo(350, 760); c.moveTo(430, 620); c.lineTo(420, 760); c.stroke();
    rrect(c, 350, 638, 70, 124, 12, '#111');
    disc(c, 345, 770, 20, '#f1c27d'); disc(c, 425, 770, 20, '#f1c27d');
  } },
  phonehand: { word: 'A PHONE', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, SH, [[0, '#3a3f4a'], [1, '#14161c']]));
    glow(c, 360, 640, 520, 'rgba(120,170,255,0.25)');
    rrect(c, 170, 318, 380, 652, 50, '#0d0d10'); rrect(c, 178, 326, 364, 636, 44, '#26262c');
    rrect(c, 320, 336, 80, 14, 7, '#0d0d10');
    for (let k = 0; k < 4; k++) rrect(c, 520, 520 + k * 95, 80, 70, 35, '#f1c27d');
    rrect(c, 110, 700, 110, 170, 55, '#e8b46e');
    rrect(c, 160, 900, 420, 420, 120, '#f1c27d');
  } },
  desk: { word: 'A DESK', draw(c) {
    box(c, 0, 0, SW, SH, '#a8743f'); const r = rnd(3);
    c.strokeStyle = 'rgba(90,50,20,0.35)'; c.lineWidth = 4;
    for (let k = 0; k < 40; k++) { const y = k * 34 + r() * 10; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(240, y + r() * 30 - 15, 480, y + r() * 30 - 15, SW, y); c.stroke(); }
    disc(c, 150, 260, 95, '#f4f4f4'); disc(c, 150, 260, 75, '#4a2a14'); disc(c, 130, 245, 18, 'rgba(255,255,255,0.25)');
    c.save(); c.translate(560, 300); c.rotate(0.2); box(c, -120, -160, 240, 320, '#f8f4e6'); c.strokeStyle = '#9ab8e0'; c.lineWidth = 2; for (let k = 0; k < 12; k++) { c.beginPath(); c.moveTo(-110, -130 + k * 24); c.lineTo(110, -130 + k * 24); c.stroke(); } c.restore();
    disc(c, 150, 1080, 110, '#6a4a2a'); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; oval(c, 150 + Math.cos(a) * 70, 1080 + Math.sin(a) * 70, 60, 28, a, '#3f9a4a'); }
    rrect(c, 384, 622, 192, 300, 28, 'rgba(0,0,0,0.35)');
    rrect(c, 280, 534, 200, 332, 28, '#101014');
  } },
  museum: { word: 'A MUSEUM', draw(c) {
    box(c, 0, 0, SW, 1000, lin(c, 0, 0, 0, 1000, [[0, '#d9d1c0'], [1, '#efe8da']]));
    box(c, 0, 1000, SW, 280, lin(c, 0, 1000, 0, SH, [[0, '#8a5a35'], [1, '#5e3a20']]));
    box(c, 0, 990, SW, 14, '#5a4a3a');
    glow(c, 360, 200, 330, 'rgba(255,240,200,0.6)');
    box(c, 192, 270, 336, 580, lin(c, 192, 270, 528, 850, [[0, '#b8862a'], [0.5, '#f4d06a'], [1, '#9a6a1a']]));
    box(c, 222, 300, 276, 520, '#1a1a1a');
    rrect(c, 230, 1060, 260, 40, 10, '#3a2a1e'); box(c, 250, 1100, 20, 70, '#2a1e14'); box(c, 450, 1100, 20, 70, '#2a1e14');
    disc(c, 110, 760, 42, '#2a2a2a'); rrect(c, 60, 800, 100, 260, 40, '#2a2a2a');
    box(c, 290, 880, 140, 30, '#c9bda5');
  } },
  painting: { word: 'A PAINTING', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, 0, 800, [[0, '#0b1636'], [1, '#2a3f78']]));
    stars(c, 120, 17, SW, 700);
    glow(c, 170, 220, 120, 'rgba(255,250,220,0.6)'); disc(c, 170, 220, 46, '#fdf6d8');
    c.fillStyle = 'rgba(255,240,180,0.18)'; c.beginPath(); c.moveTo(430, 340); c.lineTo(0, 200); c.lineTo(0, 440); c.fill();
    box(c, 0, 820, SW, 460, lin(c, 0, 820, 0, SH, [[0, '#1d3a6e'], [1, '#0a1a38']]));
    c.strokeStyle = 'rgba(160,200,255,0.35)'; c.lineWidth = 4; const r = rnd(19);
    for (let k = 0; k < 60; k++) { const x = r() * SW, y = 840 + r() * 420; c.beginPath(); c.arc(x, y, 20 + r() * 20, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    c.fillStyle = '#2b2a2e'; c.beginPath(); c.moveTo(300, 900); c.lineTo(360, 760); c.lineTo(560, 740); c.lineTo(720, 800); c.lineTo(720, 960); c.lineTo(280, 960); c.fill();
    c.fillStyle = '#f2f0ea'; c.beginPath(); c.moveTo(380, 780); c.lineTo(480, 780); c.lineTo(462, 380); c.lineTo(398, 380); c.fill();
    c.fillStyle = '#d63a3a'; for (const y of [480, 700]) box(c, 384, y, 92, 40, '#d63a3a');
    box(c, 385, 330, 90, 52, '#ffe9a0'); glow(c, 430, 356, 90, 'rgba(255,230,140,0.6)');
    c.fillStyle = '#3a3a3a'; c.beginPath(); c.moveTo(375, 330); c.lineTo(430, 290); c.lineTo(485, 330); c.fill();
    box(c, 402, 553, 56, 96, '#ffd76a');
  } },
  clockface: { word: 'A CLOCK', draw(c) {
    box(c, 0, 0, SW, SH, lin(c, 0, 0, SW, SH, [[0, '#4a2c18'], [1, '#22140a']]));
    disc(c, 360, 640, 345, lin(c, 0, 300, 0, 980, [[0, '#f4d06a'], [1, '#9a6a1a']]));
    disc(c, 360, 640, 318, '#fbf4e2');
    c.strokeStyle = '#2a2018'; c.lineCap = 'round';
    for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU, l = k % 5 ? 14 : 34; c.lineWidth = k % 5 ? 3 : 7; c.beginPath(); c.moveTo(360 + Math.cos(a) * 300, 640 + Math.sin(a) * 300); c.lineTo(360 + Math.cos(a) * (300 - l), 640 + Math.sin(a) * (300 - l)); c.stroke(); }
    c.fillStyle = '#2a2018'; c.font = '800 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let k = 1; k <= 12; k++) { const a = (k / 12) * TAU - Math.PI / 2; c.fillText(String(k), 360 + Math.cos(a) * 225, 640 + Math.sin(a) * 225); }
    c.lineWidth = 16; c.beginPath(); c.moveTo(360, 640); c.lineTo(360 + Math.cos(-2.6) * 150, 640 + Math.sin(-2.6) * 150); c.stroke();
    c.lineWidth = 10; c.beginPath(); c.moveTo(360, 640); c.lineTo(360 + Math.cos(-0.52) * 240, 640 + Math.sin(-0.52) * 240); c.stroke();
    disc(c, 360, 640, 44, lin(c, 0, 600, 0, 680, [[0, '#f4d06a'], [1, '#9a6a1a']])); disc(c, 360, 640, 36, '#2a2018');
  } },
  gears: { word: 'GEARS', draw(c) {
    box(c, 0, 0, SW, SH, rad(c, 360, 640, 50, 760, [[0, '#3a2a1a'], [1, '#120c06']]));
    const G = [[120, 220, 150, 18], [520, 260, 190, 22], [130, 760, 170, 20], [600, 820, 120, 14], [330, 1100, 160, 20], [700, 1180, 110, 14], [40, 1180, 90, 12]];
    G.forEach(([x, y, r, t], k) => gear(c, x, y, r, t, k % 2 ? '#c89a3a' : '#b07a28', '#4a3010'));
    gear(c, 360, 640, 120, 16, '#e0b24a', '#5a3a12');
    disc(c, 360, 640, 50, lin(c, 0, 600, 0, 680, [[0, '#f4d06a'], [1, '#9a6a1a']])); disc(c, 360, 640, 36, '#fbf4e2');
  } },
};

// ---------- Chains. Each step: [scene, x, y, w, shape]. (x, y): centre of the spot that
// holds the next scene, w: its width in scene pixels (the spot keeps the 9:16 shape).
export const CHAINS = {
  universe: { label: 'Evren → gözbebeği', steps: [
    ['galaxy', 470, 560, 52, 'circle'], ['solar', 430, 827, 58, 'circle'], ['earth', 300, 560, 46, 'circle'],
    ['island', 380, 620, 100, 'round'], ['city', 520, 980, 86, 'round'], ['house', 470, 760, 90, 'rect'],
    ['cat', 250, 600, 112, 'circle'], ['eye', 360, 640, 140, 'circle'],
  ] },
  micro: { label: 'Mikro → makro', steps: [
    ['hand', 360, 780, 72, 'circle'], ['skin', 360, 640, 84, 'circle'], ['cell', 360, 640, 180, 'circle'],
    ['dna', 360, 640, 40, 'circle'], ['atom', 360, 640, 60, 'circle'], ['galaxy', 470, 560, 52, 'circle'],
    ['solar', 430, 827, 58, 'circle'], ['earth', 300, 560, 46, 'circle'], ['person', 520, 405, 60, 'circle'],
  ] },
  phone: { label: 'Ekranın içinde ekran', steps: [
    ['room', 385, 700, 60, 'rect'], ['phonehand', 360, 644, 340, 'rect'], ['desk', 380, 700, 176, 'rect'],
  ] },
  museum: { label: 'Tablonun içinde tablo', steps: [
    ['museum', 360, 560, 276, 'rect'], ['painting', 430, 601, 56, 'rect'],
  ] },
  clock: { label: 'Saatin içinde saat', steps: [
    ['clockface', 360, 640, 64, 'circle'], ['gears', 360, 640, 64, 'circle'],
  ] },
};

// Scene canvases are drawn once and shared.
const cache = new Map();
export function sceneCanvas(id) {
  if (cache.has(id)) return cache.get(id);
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
  SCENES[id].draw(cv.getContext('2d'));
  cache.set(id, cv);
  return cv;
}
