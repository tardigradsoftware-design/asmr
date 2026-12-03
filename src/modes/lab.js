// Machine Lab mode: drawing, styles, effects and sound around lab-sim.js.
// The physics runs ahead in background slices and is cached as compact frames,
// shared between the preview and the MP4 export (same settings, same video).

import { FONT_NUM, FONT_TITLE, sticker, easeOutBack } from '../hud.js';
import { Mixer, pop, thud, crunch, chime, marimba, whoosh, clack, scaleFreq } from '../audio.js';
import { clamp, h01 } from './common.js';
import { createSim, MACHINES, ARENAS, DT, C } from './lab-sim.js';

const TAU = Math.PI * 2;
const POST = 2.4; // seconds of flying balls after the burst

// ---------- Options shown in the studio. [value, label]
export const LAB_OPTIONS = {
  machine: Object.entries(MACHINES).map(([k, m]) => [k, m.label]),
  arena: Object.entries(ARENAS).map(([k, a]) => [k, a.label]),
  ram: [['steel', 'Çelik'], ['neon', 'Neon'], ['wood', 'Ahşap'], ['gold', 'Altın'], ['crystal', 'Kristal'], ['carbon', 'Karbon'], ['granite', 'Granit'], ['rubber', 'Lastik'], ['candy', 'Şeker çubuğu'], ['white', 'Beyaz'], ['outline', 'Çizgi'], ['rainbow', 'Gökkuşağı']],
  ball: [['glossy', 'Parlak'], ['flat', 'Düz'], ['neon', 'Neon'], ['glass', 'Cam'], ['marble', 'Bilye'], ['pixel', 'Piksel'], ['ring', 'Halka'], ['bubble', 'Baloncuk'], ['face', 'Surat'], ['metal', 'Metal']],
  palette: [['rainbow', 'Gökkuşağı'], ['pastel', 'Pastel'], ['neon', 'Neon'], ['fire', 'Ateş'], ['ocean', 'Okyanus'], ['candy', 'Şeker'], ['mono', 'Siyah-beyaz'], ['gold', 'Altın']],
  effect: [['sparks', 'Kıvılcım'], ['confetti', 'Konfeti'], ['shockwave', 'Şok dalgası'], ['bubbles', 'Baloncuk'], ['flash', 'Parlama'], ['pixels', 'Piksel'], ['stars', 'Yıldız'], ['none', 'Yok']],
  sound: [['pop', 'Pop'], ['cork', 'Mantar'], ['glass', 'Cam'], ['egg', 'Yumurta çatlağı'], ['bubble', 'Baloncuk'], ['click', 'Tık'], ['marimba', 'Marimba'], ['drop', 'Su damlası'], ['boing', 'Boing'], ['none', 'Sessiz']],
  bg: [['black', 'Siyah'], ['white', 'Beyaz'], ['grey', 'Gri']],
  text: [['counter', 'Sayaç'], ['title', 'Başlık + sayaç'], ['none', 'Yazı yok']],
  size: [['9', 'Orta'], ['6', 'Küçük'], ['12', 'Büyük']],
};
export const LAB_DEFAULTS = { machine: 'rams', arena: 'circle', ram: 'steel', ball: 'glossy', palette: 'rainbow', effect: 'sparks', sound: 'pop', bg: 'black', text: 'counter', size: '9', copies: 3, start: 1, speed: 380, mspeed: 1, burst: 2000, maxTime: 40 };

export const PALETTES = {
  rainbow: ['#ff3b5c', '#ff8a1f', '#ffd60a', '#2ee66b', '#19d3ff', '#3b6bff', '#a64dff', '#ff4fd8'],
  pastel: ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'],
  neon: ['#39ff14', '#ff073a', '#00f0ff', '#ffef00', '#ff00e6', '#7d00ff'],
  fire: ['#ffef5c', '#ffc21a', '#ff8a00', '#ff4d00', '#e0151b', '#a3001b'],
  ocean: ['#e0fbfc', '#98f5e1', '#3fd0d4', '#1b9aaa', '#1768ac', '#06306b'],
  candy: ['#ff5fa2', '#ffffff', '#5ce1e6', '#ffde59', '#c77dff', '#7ae582'],
  mono: ['#ffffff', '#9a9a9a', '#3a3a3a'],
  gold: ['#fff3b0', '#ffd54a', '#e0a526', '#b8801a', '#8a5a12'],
};
const BGS = { black: ['#000000', '#ffffff'], white: ['#ffffff', '#111111'], grey: ['#6b6e73', '#ffffff'] };

// ---------- Shared simulation cache (preview and export use the same frames).
const cache = new Map();
function getRun(o) {
  const key = JSON.stringify(o);
  if (cache.has(key)) return cache.get(key);
  const sim = createSim({ seed: o.seed, arena: o.arena, machine: o.machine, radius: o.R, speed: o.speed, machineSpeed: o.mspeed, start: o.start, copies: o.copies, burstCount: o.burst, burstTime: o.maxTime, cap: Math.max(o.burst + 200, 600) });
  const run = { sim, frames: [], finished: false, endT: Infinity };
  run.advance = (ms) => {
    const t0 = performance.now();
    while (!run.finished && performance.now() - t0 < ms) {
      sim.step(); sim.step();
      const st = sim.st, n = st.n, xy = new Int16Array(n * 2), g = new Uint8Array(n);
      let sq = null;
      for (let i = 0; i < n; i++) {
        xy[i * 2] = Math.max(-8000, Math.min(8000, st.x[i])) * 4; xy[i * 2 + 1] = Math.max(-8000, Math.min(8000, st.y[i])) * 4; g[i] = st.g[i] & 255;
        // Squeeze: press (0..1) and its direction, kept only for balls being pressed.
        const pr = st.press[i];
        if (pr > 0.04) { sq = sq || new Uint8Array(n * 2); sq[i * 2] = Math.min(255, pr * 255); sq[i * 2 + 1] = (((st.pang[i] / TAU) % 1 + 1) % 1) * 255; }
      }
      run.frames.push({ xy, g, n, sq });
      if (st.burstT >= 0 && run.endT === Infinity) run.endT = st.burstT + POST;
      if (st.t >= run.endT) run.finished = true;
    }
  };
  cache.set(key, run);
  while (cache.size > 3) cache.delete(cache.keys().next().value);
  return run;
}
const FDT = DT * 2;

export function createLab({ W, H, seed, texts = {}, brand = '', lab = {} }) {
  const o = Object.assign({}, LAB_DEFAULTS, lab);
  const s = W / 720, P = (x) => x * s;
  const R = Number(o.size) || 9;
  const run = getRun({ seed, arena: o.arena, machine: o.machine, R, speed: +o.speed, mspeed: +o.mspeed, start: +o.start, copies: +o.copies, burst: +o.burst, maxTime: +o.maxTime });
  const { sim } = run;
  const pal = PALETTES[o.palette] || PALETTES.rainbow;
  const [bg, fg] = BGS[o.bg] || BGS.black;
  const est = () => (run.endT < Infinity ? run.endT : +o.maxTime + POST);
  const ensure = (t) => { while (!run.finished && run.frames.length * FDT < t + FDT) run.advance(40); };
  if (typeof window !== 'undefined') { const tick = () => { if (run.finished) return; run.advance(10); setTimeout(tick, 4); }; setTimeout(tick, 20); }

  // ---------- Ball sprites, one per colour.
  const spriteR = Math.max(2, Math.round(P(R)));
  const sprites = pal.map((col, k) => ballSprite(o.ball, col, spriteR, k));

  // ---------- Ram look.
  let rainbowHue = 0;
  const pattern = ramPattern(o.ram, s);
  function drawPart(c, p) {
    const ax = P(p.ax), ay = P(p.ay), by = P(p.by), w = P(p.r * 2);
    // A zero-length segment draws nothing, so round parts (hubs, wheels) get a tiny length.
    const bx = P(p.bx) + (p.ax === p.bx && p.ay === p.by ? 0.01 : 0);
    c.lineCap = 'round';
    const line = (style, width, dx = 0, dy = 0) => { c.strokeStyle = style; c.lineWidth = width; c.beginPath(); c.moveTo(ax + dx, ay + dy); c.lineTo(bx + dx, by + dy); c.stroke(); };
    const L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L;
    switch (o.ram) {
      case 'neon': c.shadowColor = '#19e3ff'; c.shadowBlur = P(18); line('#19e3ff', w); c.shadowBlur = 0; line('#e9fdff', w * 0.45); break;
      case 'gold': line('#7a5410', w); line('#e7b53a', w * 0.8); line('#fff0a8', w * 0.22, nx * -w * 0.18, ny * -w * 0.18); break;
      case 'crystal': line('rgba(170,225,255,0.35)', w); line('rgba(255,255,255,0.9)', P(2.5), nx * w * 0.4, ny * w * 0.4); line('rgba(255,255,255,0.9)', P(2.5), -nx * w * 0.4, -ny * w * 0.4); line('rgba(255,255,255,0.7)', w * 0.15, -nx * w * 0.15, -ny * w * 0.15); break;
      case 'white': line('#d9d9d9', w); line('#ffffff', w * 0.8); break;
      case 'outline': line(fg, w); line(bg, w - P(6)); break;
      case 'rainbow': line(`hsl(${rainbowHue},90%,45%)`, w); line(`hsl(${rainbowHue + 30},100%,65%)`, w * 0.6); break;
      case 'rubber': line('#2a0d0d', w); line('#8f1f1f', w * 0.82); break;
      case 'steel': line('#3c4249', w); line('#9aa3ad', w * 0.8); line('#eef2f5', w * 0.2, -nx * w * 0.18, -ny * w * 0.18); break;
      default: line(pattern.edge, w); line(pattern.fill, w * 0.84); break; // wood, carbon, granite, candy
    }
    // Wheels: spokes and a hub so the turning is visible.
    if (p.ang !== undefined) {
      const r = P(p.r);
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = P(7); c.beginPath();
      for (let k = 0; k < 5; k++) { const q = p.ang + (k / 5) * TAU; c.moveTo(ax + Math.cos(q) * r * 0.22, ay + Math.sin(q) * r * 0.22); c.lineTo(ax + Math.cos(q) * r * 0.78, ay + Math.sin(q) * r * 0.78); }
      c.stroke();
      c.lineWidth = P(4); c.beginPath(); c.arc(ax, ay, r * 0.86, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.arc(ax, ay, r * 0.16, 0, TAU); c.fill();
    }
  }

  // ---------- Frame drawing.
  function draw(c, v) {
    const t = Math.min(v, est());
    ensure(t);
    const fi = Math.max(0, Math.min(run.frames.length - 1, Math.round(t / FDT) - 1));
    const f = run.frames[fi];
    const st = sim.st, burstT = st.burstT >= 0 && st.burstT <= t + 1e-6 ? st.burstT : -1;
    rainbowHue = (t * 90) % 360;
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // Shake right after the burst.
    c.save();
    if (burstT >= 0 && t - burstT < 0.5) { const k = 1 - (t - burstT) / 0.5, a = P(14) * k; c.translate((h01(fi) - 0.5) * a, (h01(fi + 7) - 0.5) * a); }
    // Arena (breaks into flying pieces at the burst).
    if (burstT < 0) {
      c.strokeStyle = fg; c.lineWidth = P(6); c.lineJoin = 'round';
      c.beginPath(); sim.arenaPts.forEach(([x, y], i) => (i ? c.lineTo(P(x), P(y)) : c.moveTo(P(x), P(y)))); c.closePath(); c.stroke();
    } else {
      const k = (t - burstT) / 1.2;
      if (k < 1) {
        c.strokeStyle = fg; c.lineWidth = P(6); c.globalAlpha = 1 - k; c.lineCap = 'round';
        const pts = sim.arenaPts, n = pts.length;
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], mx = (x0 + x1) / 2 - C.x, my = (y0 + y1) / 2 - C.y, d = Math.hypot(mx, my) || 1, go = k * (300 + 400 * h01(i));
          const ox = (mx / d) * go, oy = (my / d) * go;
          c.moveTo(P(x0 + ox), P(y0 + oy)); c.lineTo(P(x1 + ox), P(y1 + oy));
        }
        c.stroke(); c.globalAlpha = 1;
      }
    }
    // Machine.
    if (burstT < 0) {
      // Clip to the arena so parts that reach past its outline look built into it.
      c.save(); c.beginPath(); sim.arenaPts.forEach(([x, y], i) => (i ? c.lineTo(P(x), P(y)) : c.moveTo(P(x), P(y)))); c.closePath(); c.clip();
      for (const p of sim.machine.parts(t, sim.period)) drawPart(c, p);
      c.restore();
    }
    // Balls.
    const { xy, g, n, sq } = f, sr = spriteR;
    // Squeezed balls flatten against what presses them and tremble just before they pop.
    const squash = (i, x, y, paint) => {
      const p = sq[i * 2] / 255, a = (sq[i * 2 + 1] / 255) * TAU, j = p > 0.7 ? (h01(fi * 31 + i) - 0.5) * P(3) * p : 0;
      c.save(); c.translate(x + j, y - j); c.rotate(a); c.scale(1 - 0.42 * p, 1 + 0.3 * p); paint(); c.restore();
    };
    const pressed = (i) => sq && sq[i * 2] > 0;
    if (o.ball === 'flat') {
      for (let col = 0; col < pal.length; col++) {
        c.fillStyle = pal[col]; c.beginPath();
        for (let i = 0; i < n; i++) { if (g[i] % pal.length !== col || pressed(i)) continue; const x = P(xy[i * 2] / 4), y = P(xy[i * 2 + 1] / 4); c.moveTo(x + sr, y); c.arc(x, y, sr, 0, TAU); }
        c.fill();
      }
      if (sq) for (let i = 0; i < n; i++) if (pressed(i)) { c.fillStyle = pal[g[i] % pal.length]; squash(i, P(xy[i * 2] / 4), P(xy[i * 2 + 1] / 4), () => { c.beginPath(); c.arc(0, 0, sr, 0, TAU); c.fill(); }); }
    } else {
      for (let i = 0; i < n; i++) {
        const img = sprites[g[i] % pal.length], x = P(xy[i * 2] / 4), y = P(xy[i * 2 + 1] / 4);
        if (pressed(i)) squash(i, x, y, () => c.drawImage(img, -sr - 2, -sr - 2)); else c.drawImage(img, x - sr - 2, y - sr - 2);
      }
    }
    // Crush effects for recent crushes.
    if (o.effect !== 'none') {
      const ev = st.events;
      let shown = 0;
      for (let k = ev.length - 1; k >= 0 && shown < 70; k--) {
        const e = ev[k];
        if (e.type !== 'crush' || e.t > t) continue;
        const a = (t - e.t) / 0.45;
        if (a > 1) break;
        shown++;
        effect(c, o.effect, P(e.x), P(e.y), a, k, pal[e.g % pal.length], s);
      }
    }
    c.restore();
    // White flash at the burst.
    if (burstT >= 0 && t - burstT < 0.35) { c.globalAlpha = 0.8 * (1 - (t - burstT) / 0.35); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    // Text.
    if (o.text !== 'none') {
      const last = lastCrush(st.events, t);
      const pulse = last >= 0 ? 1 + 0.12 * Math.max(0, 1 - (t - last) / 0.15) : 1;
      if (o.text === 'title') {
        c.font = `800 ${P(46)}px ${FONT_TITLE}`; c.textAlign = 'center'; c.fillStyle = fg;
        c.fillText(texts.title || `EVERY CRUSH = ×${o.copies}`, P(360), P(240));
      }
      c.save(); c.translate(P(360), P(o.text === 'title' ? 330 : 300)); c.scale(pulse, pulse);
      c.font = `800 ${P(84)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillStyle = fg;
      c.fillText(n.toLocaleString('en-US'), 0, 0); c.restore();
    }
    if (brand) { c.globalAlpha = 0.55; c.fillStyle = fg; c.font = `800 ${P(20)}px ${FONT_NUM}`; c.textAlign = 'center'; c.fillText(brand, P(360), P(1120)); c.globalAlpha = 1; }
    // Ending card.
    if (burstT >= 0 && o.text !== 'none') {
      const k = clamp((t - burstT - 0.5) / 0.5);
      const be = st.events.find((e) => e.type === 'burst');
      if (k > 0 && be) { const pk = easeOutBack(k); c.save(); c.translate(P(360), P(1020)); c.scale(pk, pk); sticker(c, s, `${be.n.toLocaleString('en-US')} BALLS!`, 0, 0, 64, '#ffffff', '#000000'); c.restore(); }
    }
  }

  // ---------- Sound: crush pops (thinned when dense), a machine knock and the burst.
  function audio(srate = 44100) {
    ensure(Infinity);
    const dur = est(), mx = new Mixer(dur, srate);
    const pv = popVoice(o.sound, srate);
    let lastT = -1, k = 0;
    for (const e of sim.st.events) {
      if (e.type === 'burst') {
        mx.add(e.t, thud(srate), 0, 1); mx.add(e.t, crunch(srate), 0, 0.8); mx.add(e.t, whoosh(srate, 1.4), 0, 0.7); mx.add(e.t + 0.4, chime(1046.5, srate), 0, 0.45);
        continue;
      }
      if (!pv || e.t - lastT < 0.03) continue;
      lastT = e.t; k++;
      const pan = clamp((e.x - C.x) / 320, -1, 1) * 0.7;
      mx.add(e.t, pv(k), pan, 0.5);
    }
    const bt = sim.st.burstT >= 0 ? sim.st.burstT : dur;
    for (let tt = sim.period * 0.28; tt < bt; tt += sim.period) mx.add(tt, clack(srate), 0, 0.18);
    return mx.finish();
  }

  return {
    get duration() { return est(); },
    // Export calls this first so the length is exact before frames are counted.
    async prepare(onProgress) { while (!run.finished) { run.advance(40); if (onProgress) onProgress(Math.min(1, (run.frames.length * FDT) / est())); await new Promise((r) => setTimeout(r, 0)); } },
    draw, audio,
    info: { answer: 'burst' },
  };
}

function lastCrush(ev, t) { for (let k = ev.length - 1; k >= 0; k--) if (ev[k].t <= t && ev[k].type === 'crush') return ev[k].t; return -1; }

// ---------- Sprites.
function ballSprite(style, col, r, k) {
  const cv = document.createElement('canvas'); cv.width = cv.height = r * 2 + 4;
  const c = cv.getContext('2d'), x = r + 2, y = r + 2;
  const circle = (rr = r, cx = x, cy = y) => { c.beginPath(); c.arc(cx, cy, rr, 0, TAU); };
  switch (style) {
    case 'neon': c.shadowColor = col; c.shadowBlur = 3; circle(r - 1); c.strokeStyle = col; c.lineWidth = Math.max(1.5, r * 0.3); c.stroke(); c.shadowBlur = 0; circle(r * 0.35); c.fillStyle = '#ffffff'; c.fill(); break;
    case 'glass': circle(); c.fillStyle = col + '55'; c.fill(); c.strokeStyle = col; c.lineWidth = Math.max(1, r * 0.15); c.stroke(); circle(r * 0.25, x - r * 0.3, y - r * 0.3); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill(); break;
    case 'marble': { const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, '#000000'); circle(); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = Math.max(1, r * 0.12); c.beginPath(); c.arc(x, y, r * 0.55, 0.3 + k, 2.2 + k); c.stroke(); break; }
    case 'pixel': c.fillStyle = col; c.fillRect(2, 2, r * 2, r * 2); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(2, 2, r * 2, Math.max(1, r * 0.4)); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(2, 2 + r * 1.6, r * 2, r * 0.4); break;
    case 'ring': circle(r - Math.max(1, r * 0.2)); c.strokeStyle = col; c.lineWidth = Math.max(1.5, r * 0.4); c.stroke(); break;
    case 'bubble': circle(r - 0.5); c.fillStyle = col + '30'; c.fill(); c.strokeStyle = col; c.lineWidth = 1; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.4, r * 0.25, r * 0.15, -0.6, 0, TAU); c.fill(); break;
    case 'face': circle(); c.fillStyle = col; c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.15, r * 0.14, 0, TAU); c.arc(x + r * 0.35, y - r * 0.15, r * 0.14, 0, TAU); c.fill(); c.strokeStyle = '#111'; c.lineWidth = Math.max(1, r * 0.12); c.beginPath(); c.arc(x, y + r * 0.05, r * 0.4, 0.3, Math.PI - 0.3); c.stroke(); break;
    case 'metal': { const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, col); g.addColorStop(0.55, '#222'); g.addColorStop(1, col); circle(); c.fillStyle = g; c.fill(); break; }
    default: { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, col); g.addColorStop(1, shade(col, -0.35)); circle(); c.fillStyle = g; c.fill(); } // glossy
  }
  return cv;
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function ramPattern(kind, s) {
  if (typeof document === 'undefined') return { fill: '#888', edge: '#444' };
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.max(8, Math.round(24 * s));
  const c = cv.getContext('2d'), N = cv.width;
  let edge = '#333';
  if (kind === 'wood') { c.fillStyle = '#b07a3e'; c.fillRect(0, 0, N, N); c.strokeStyle = '#8a5a2b'; c.lineWidth = N / 10; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, ((k + 0.5) * N) / 4); c.bezierCurveTo(N / 3, ((k + 0.2) * N) / 4, (2 * N) / 3, ((k + 0.8) * N) / 4, N, ((k + 0.5) * N) / 4); c.stroke(); } edge = '#5a3818'; }
  else if (kind === 'carbon') { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#2b2e33' : '#15171a'; c.fillRect((x * N) / 4, (y * N) / 4, N / 4, N / 4); } edge = '#050505'; }
  else if (kind === 'granite') { c.fillStyle = '#8b8d90'; c.fillRect(0, 0, N, N); for (let k = 0; k < 40; k++) { c.fillStyle = ['#5d5f62', '#c4c6c9', '#3a3b3d'][k % 3]; c.fillRect(h01(k) * N, h01(k + 99) * N, N / 12, N / 12); } edge = '#444649'; }
  else if (kind === 'candy') { c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N); c.fillStyle = '#e8243c'; for (let k = -2; k < 3; k++) { c.beginPath(); c.moveTo((k * N) / 2, N); c.lineTo((k * N) / 2 + N / 4, N); c.lineTo((k * N) / 2 + N / 4 + N, 0); c.lineTo((k * N) / 2 + N, 0); c.fill(); } edge = '#a3122a'; }
  else { c.fillStyle = '#888'; c.fillRect(0, 0, N, N); }
  return { fill: c.createPattern(cv, 'repeat'), edge };
}

// ---------- Crush effects. a: 0..1 age.
function effect(c, kind, x, y, a, k, col, s) {
  const P = (v) => v * s, fade = 1 - a;
  c.globalAlpha = fade;
  switch (kind) {
    case 'sparks': c.strokeStyle = '#fff3b0'; c.lineWidth = P(2); c.beginPath(); for (let q = 0; q < 7; q++) { const ang = h01(k * 7 + q) * TAU, d0 = P(6 + a * 40), d1 = d0 + P(10); c.moveTo(x + Math.cos(ang) * d0, y + Math.sin(ang) * d0); c.lineTo(x + Math.cos(ang) * d1, y + Math.sin(ang) * d1); } c.stroke(); break;
    case 'confetti': for (let q = 0; q < 6; q++) { const ang = h01(k * 5 + q) * TAU, d = P(8 + a * 45); c.fillStyle = ['#ff3b5c', '#ffd60a', '#19d3ff', '#2ee66b', '#ff4fd8'][q % 5]; c.save(); c.translate(x + Math.cos(ang) * d, y + Math.sin(ang) * d + P(a * a * 30)); c.rotate(a * 8 + q); c.fillRect(-P(3), -P(1.5), P(6), P(3)); c.restore(); } break;
    case 'shockwave': c.strokeStyle = col; c.lineWidth = P(3 * fade + 0.5); c.beginPath(); c.arc(x, y, P(6 + a * 40), 0, TAU); c.stroke(); break;
    case 'bubbles': c.strokeStyle = '#bfefff'; c.lineWidth = P(1.5); c.beginPath(); for (let q = 0; q < 4; q++) { const bx = x + P((h01(k + q * 3) - 0.5) * 30), by = y - P(a * 40 + q * 6), r = P(2 + q); c.moveTo(bx + r, by); c.arc(bx, by, r, 0, TAU); } c.stroke(); break;
    case 'flash': { const r = P(10 + a * 30), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); break; }
    case 'pixels': c.fillStyle = col; for (let q = 0; q < 6; q++) { const ang = h01(k * 3 + q) * TAU, d = P(5 + a * 35); c.fillRect(x + Math.cos(ang) * d - P(2.5), y + Math.sin(ang) * d - P(2.5), P(5), P(5)); } break;
    case 'stars': c.fillStyle = '#ffe14a'; for (let q = 0; q < 3; q++) { const ang = h01(k * 11 + q) * TAU, d = P(8 + a * 34); star(c, x + Math.cos(ang) * d, y + Math.sin(ang) * d, P(5 * fade + 1), a * 4); } break;
  }
  c.globalAlpha = 1;
}
function star(c, x, y, r, rot) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * TAU, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }

// ---------- Pop voices. k is the crush number (pitch walks a scale for the musical ones).
const memoV = new Map();
function voice(key, sr, len, fn) {
  const id = key + sr;
  if (memoV.has(id)) return memoV.get(id);
  const n = Math.round(sr * len), out = new Float32Array(n);
  let seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  fn(out, n, sr, rnd); memoV.set(id, out); return out;
}
function popVoice(kind, sr) {
  const steps = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2];
  switch (kind) {
    case 'none': return null;
    case 'marimba': return (k) => marimba(scaleFreq(steps[k % steps.length]), sr, 0.35);
    case 'cork': return () => voice('cork', sr, 0.12, (o, n, sr, rnd) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += (TAU * (420 + 900 * Math.exp(-t * 60))) / sr; o[i] = (Math.sin(ph) * 0.7 + rnd() * 0.5 * Math.exp(-t * 200)) * Math.exp(-t / 0.03); } });
    case 'glass': return (k) => voice('glass' + (k % 4), sr, 0.4, (o, n, sr, rnd) => { const f = 2400 + (k % 4) * 350; for (let i = 0; i < n; i++) { const t = i / sr; o[i] = (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2.76 * t) + rnd() * 0.6 * Math.exp(-t * 300)) * Math.exp(-t / 0.08) * 0.6; } });
    case 'egg': return () => voice('egg', sr, 0.15, (o, n, sr, rnd) => { let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, crack = t < 0.01 || (t > 0.03 && t < 0.04) || (t > 0.07 && t < 0.075) ? 1 : 0.15; lp += (rnd() - lp) * 0.5; o[i] = lp * crack * Math.exp(-t / 0.06); } });
    case 'bubble': return (k) => voice('bub' + (k % 5), sr, 0.15, (o, n, sr) => { let ph = 0; const f0 = 500 + (k % 5) * 90; for (let i = 0; i < n; i++) { const t = i / sr; ph += (TAU * f0 * (1 + (2.5 * t) / 0.15)) / sr; o[i] = Math.sin(ph) * Math.exp(-t / 0.04) * Math.min(1, t / 0.002); } });
    case 'click': return () => clack(sr);
    case 'drop': return (k) => voice('drop' + (k % 5), sr, 0.25, (o, n, sr) => { let ph = 0; const f0 = 900 + (k % 5) * 120; for (let i = 0; i < n; i++) { const t = i / sr; ph += (TAU * f0 * (1 + 1.2 * Math.min(1, t / 0.05))) / sr; o[i] = Math.sin(ph) * Math.exp(-t / 0.05) * Math.min(1, t / 0.003); } });
    case 'boing': return () => voice('boing', sr, 0.4, (o, n, sr) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += (TAU * (180 + 90 * Math.sin(t * 45) * Math.exp(-t * 6))) / sr; o[i] = Math.sin(ph) * Math.exp(-t / 0.12) * 0.8; } });
    default: return (k) => pop(sr, 700 + (k % 6) * 110); // pop
  }
}
