// Endless Zoom: keeps zooming IN. Every picture hides the next one in one spot (an eye's
// pupil, a phone screen, a painting…), and the last one hides the first, so the video
// loops with no seam: its last frame is its first frame. Works with the code-drawn
// chains in zoom-scenes.js or with the user's own pictures.

import { sticker, FONT_NUM } from '../hud.js';
import { Mixer, whoosh, marimba, scaleFreq, chime, clack, thud } from '../audio.js';
import { clamp, easeInOut } from './common.js';
import { CHAINS, SCENES, SW, SH, sceneCanvas } from './zoom-scenes.js';

const TAU = Math.PI * 2;

export const ZOOM_OPTIONS = {
  chain: Object.entries(CHAINS).map(([k, ch]) => [k, ch.label]).concat([['custom', 'Kendi görsellerim']]),
  style: [['soft', 'Yumuşak geçiş'], ['sharp', 'Net pencere']],
  move: [['none', 'Düz'], ['swirl', 'Girdap (döner)'], ['flash', 'Flaş']],
  pace: [['smooth', 'Akıcı'], ['pause', 'Her katmanda dur']],
  sound: [['shepard', 'Sonsuz yükselen ses'], ['whoosh', 'Whoosh'], ['heartbeat', 'Kalp atışı'], ['tick', 'Tik-tak'], ['chimes', 'Marimba'], ['none', 'Sessiz']],
  text: [['words', 'Katman adı'], ['counter', 'Katman sayacı'], ['question', 'Soru'], ['names', 'İzleyici isimleri'], ['none', 'Yazı yok']],
};
export const ZOOM_RANGES = [['sec', 'Katman başına süre (sn)', 1.5, 6, 0.5], ['loops', 'Tur sayısı', 1, 3, 1]];
export const ZOOM_DEFAULTS = { chain: 'universe', style: 'soft', move: 'none', pace: 'smooth', sound: 'shepard', text: 'words', sec: 3, loops: 1 };

// layers: [{ cv, x, y, w, shape, word }] with x, y, w as fractions of the picture width/height.
function buildLayers(o, images) {
  if (o.chain === 'custom' && images && images.length) return images.map((im, i) => ({ cv: im.cv, x: im.x, y: im.y, w: im.w, shape: im.shape || 'round', word: `LAYER ${i + 1}` }));
  const ch = CHAINS[o.chain] || CHAINS.universe;
  return ch.steps.map(([id, x, y, w, shape]) => ({ cv: sceneCanvas(id), x: x / SW, y: y / SH, w: w / SW, shape, word: SCENES[id].word }));
}

export function createZoom({ W, H, texts = {}, brand = '', zoom = {}, images = [], names = '' }) {
  const o = Object.assign({}, ZOOM_DEFAULTS, zoom);
  const s = W / 720, P = (x) => x * s;
  const L = buildLayers(o, images).map((l) => {
    const w = clamp(l.w, 0.02, 0.8), t0x = clamp(l.x - w / 2, 0, 1 - w), t0y = clamp(l.y - w / 2, 0, 1 - w);
    // Fixed point of the zoom: the spot that stays put while this picture grows into the next.
    return { ...l, w, t0x, t0y, px: t0x / (1 - w), py: t0y / (1 - w) };
  });
  const K = L.length, sec = +o.sec, loops = +o.loops;
  const duration = K * sec * loops;
  const nameList = String(names || '').split('\n').map((x) => x.trim()).filter(Boolean);
  // Offscreen buffers for the soft edges, one per depth.
  const bufs = [];
  const buf = (d) => { if (!bufs[d]) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; bufs[d] = cv; } return bufs[d]; };

  const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  // Sharp windows open up from 35%; soft ones stay oval until the very end.
  const grow = (f) => (o.style === 'sharp' ? smooth((f - 0.35) / 0.65) : smooth((f - 0.86) / 0.14));
  let fadeA = 1; // soft style: the next picture fades in while the camera flies to it

  function windowPath(c, shape, X, Y, RW, RH, g) {
    c.beginPath();
    if (shape === 'circle') { const r = RW / 2 + (Math.hypot(RW, RH) / 2 - RW / 2) * g; c.arc(X + RW / 2, Y + RH / 2, r, 0, TAU); }
    else if (shape === 'round') c.roundRect(X, Y, RW, RH, (1 - g) * RW * 0.3);
    else c.rect(X, Y, RW, RH);
  }

  // Draws picture j at screen (ax, ay) with scale sc (1 = fills the screen), then the
  // pictures nested inside it. g[d]: how far the window at depth d has opened (0..1).
  function drawTree(c, j, ax, ay, sc, d, g) {
    const l = L[j];
    c.drawImage(l.cv, ax, ay, sc * W, sc * H);
    if (d > 6) return;
    const X = ax + l.t0x * sc * W, Y = ay + l.t0y * sc * H, RW = l.w * sc * W, RH = l.w * sc * H;
    if (RW < 1.5 || X > W || Y > H || X + RW < 0 || Y + RH < 0) return;
    const k = (j + 1) % K, gd = g[d] || 0;
    if (gd >= 1 || o.style === 'sharp') {
      c.save(); c.beginPath(); c.rect(X, Y, RW, RH); c.clip();
      if (gd < 1) { windowPath(c, l.shape, X, Y, RW, RH, gd); c.clip(); }
      drawTree(c, k, X, Y, sc * l.w, d + 1, g);
      c.restore();
      return;
    }
    // Soft edge: draw the nested pictures offscreen, fade their border, then paste.
    const alpha = d === 0 ? 1 : d === 1 ? fadeA : 0;
    if (alpha <= 0) return;
    const b = buf(d), bc = b.getContext('2d');
    const bx = Math.max(0, Math.floor(X)), by = Math.max(0, Math.floor(Y)), bw = Math.min(W, Math.ceil(X + RW)) - bx, bh = Math.min(H, Math.ceil(Y + RH)) - by;
    if (bw <= 0 || bh <= 0) return;
    bc.setTransform(1, 0, 0, 1, 0, 0); bc.globalCompositeOperation = 'source-over'; bc.clearRect(bx, by, bw, bh);
    bc.save(); bc.beginPath(); bc.rect(X, Y, RW, RH); bc.clip();
    drawTree(bc, k, X, Y, sc * l.w, d + 1, g);
    bc.restore();
    bc.globalCompositeOperation = 'destination-in';
    const cx = X + RW / 2, cy = Y + RH / 2, rx = RW / 2, ry = RH / 2;
    const inner = 0.55 + 0.9 * gd, outer = inner + 0.45 * (1 - gd) + 0.001;
    bc.save(); bc.translate(cx, cy); bc.scale(rx, ry);
    const gr = bc.createRadialGradient(0, 0, inner, 0, 0, outer); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    bc.fillStyle = gr; bc.fillRect(-1, -RH / ry, 2, (2 * RH) / ry);
    bc.restore();
    bc.globalCompositeOperation = 'source-over';
    c.globalAlpha = alpha; c.drawImage(b, bx, by, bw, bh, bx, by, bw, bh); c.globalAlpha = 1;
  }

  function draw(c, t) {
    const u = (((t % duration) + duration) % duration) / sec; // layers passed
    const n = Math.floor(u), i = n % K, fr = u - n;
    const f = o.pace === 'pause' ? (fr < 0.3 ? 0 : easeInOut((fr - 0.3) / 0.7)) : fr;
    const l = L[i], sv = l.w ** f, ox = l.px * (1 - sv), oy = l.py * (1 - sv);
    const sc = 1 / sv, ax = -ox * sc * W, ay = -oy * sc * H;
    // Start one picture up, so a turning camera never shows an empty corner.
    const pi = (i - 1 + K) % K, lp = L[pi], scp = sc / lp.w, axp = ax - lp.t0x * scp * W, ayp = ay - lp.t0y * scp * H;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.save();
    if (o.move === 'swirl') { c.translate(W / 2, H / 2); c.rotate((u / K) * TAU); c.translate(-W / 2, -H / 2); }
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    fadeA = smooth((f - 0.05) / 0.5);
    drawTree(c, pi, axp, ayp, scp, 0, [1, grow(f)]);
    c.restore();
    if (o.move === 'flash') { const dd = Math.min(fr, 1 - fr); if (dd < 0.06) { c.globalAlpha = (1 - dd / 0.06) * 0.55; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
    // Soft vignette keeps text readable on any picture.
    const vg = c.createRadialGradient(W / 2, H / 2, W * 0.45, W / 2, H / 2, H * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    drawText(c, n, i, fr);
  }

  function drawText(c, n, i, fr) {
    c.textAlign = 'center';
    if (o.text === 'words') {
      const a = clamp(Math.min(fr / 0.08, (0.62 - fr) / 0.1));
      if (a > 0) { c.globalAlpha = a; sticker(c, s, L[i].word, P(360), P(1060), L[i].word.length > 11 ? 52 : 64, '#ffffff', '#000000'); c.globalAlpha = 1; }
      if (texts.title) sticker(c, s, texts.title, P(360), P(200), 52, '#ffffff', '#000000');
    } else if (o.text === 'counter') {
      sticker(c, s, texts.title || 'LAYER', P(360), P(170), 40, '#ffffff', '#000000');
      const pulse = 1 + 0.15 * clamp(1 - fr / 0.12);
      c.save(); c.translate(P(360), P(260)); c.scale(pulse, pulse); sticker(c, s, String(n + 1), 0, 0, 92, '#ffd60a', '#000000'); c.restore();
    } else if (o.text === 'question') {
      sticker(c, s, texts.title || 'WHERE DOES IT END?', P(360), P(200), 54, '#ffffff', '#000000');
      c.globalAlpha = 0.85; c.font = `800 ${P(26)}px ${FONT_NUM}`; c.fillStyle = '#fff'; c.fillText('COUNT THE LAYERS…', P(360), P(258)); c.globalAlpha = 1;
    } else if (o.text === 'names' && nameList.length) {
      const a = clamp(Math.min(fr / 0.08, (0.7 - fr) / 0.1));
      if (a > 0) { c.globalAlpha = a; sticker(c, s, '@' + nameList[n % nameList.length].replace(/^@/, '').toUpperCase(), P(360), P(1060), 52, '#ffd60a', '#000000'); c.globalAlpha = 1; }
      sticker(c, s, texts.title || 'ARE YOU IN THE LOOP?', P(360), P(200), 46, '#ffffff', '#000000');
    }
    if (brand) { c.globalAlpha = 0.6; c.fillStyle = '#fff'; c.font = `800 ${P(20)}px ${FONT_NUM}`; c.fillText(brand, P(360), P(1150)); c.globalAlpha = 1; }
  }

  function audio(sr = 44100) {
    const mx = new Mixer(duration, sr), total = K * loops;
    if (o.sound === 'shepard') {
      // Shepard tone: octave-spaced voices that rise forever. One octave per layer, so the
      // end of the video joins its start with no jump.
      const NO = 7, n = Math.round(duration * sr), out = new Float32Array(n), ph = new Float64Array(NO);
      for (let k = 0; k < n; k++) {
        const t = k / sr; let v = 0;
        for (let q = 0; q < NO; q++) {
          const pos = (q + t / sec) % NO, a = Math.exp(-((pos / NO - 0.5) ** 2) / 0.045);
          ph[q] += (TAU * 40 * 2 ** pos) / sr; v += Math.sin(ph[q]) * a;
        }
        out[k] = v * 0.18;
      }
      mx.add(0, out, 0, 1);
      for (let k = 0; k < total; k++) mx.add(k * sec, whoosh(sr, sec * 0.7), 0, 0.18);
    } else if (o.sound === 'whoosh') {
      for (let k = 0; k < total; k++) { mx.add(k * sec + sec * 0.25, whoosh(sr, sec * 0.75), 0, 0.8); mx.add(k * sec + 0.02, chime(523.25 * 2 ** (((k % 8) * 2) / 12), sr), 0, 0.3); }
    } else if (o.sound === 'heartbeat') {
      for (let tt = 0.1; tt < duration; tt += 0.85) { mx.add(tt, thud(sr), 0, 0.9); mx.add(tt + 0.22, thud(sr), 0, 0.6); }
    } else if (o.sound === 'tick') {
      for (let k = 0, tt = 0; tt < duration; k++, tt += 0.5) mx.add(tt, clack(sr), k % 2 ? 0.2 : -0.2, k % 2 ? 0.5 : 0.8);
    } else if (o.sound === 'chimes') {
      for (let k = 0; k < total; k++) [0, 2, 4].forEach((d, j) => mx.add(k * sec + j * (sec / 4), marimba(scaleFreq((k % K) + d), sr), (j - 1) * 0.4, 0.4));
    }
    return mx.finish();
  }

  return { duration, draw, audio, info: { answer: L.map((l) => l.word).join(' → ') } };
}
