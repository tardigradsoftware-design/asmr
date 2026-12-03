// Themes, background and on-screen text. Drawn with Canvas 2D on top of the 3D frame.
// Layout is designed at 720x1280 and scaled to the output size.

export const THEMES = {
  midnight: { label: 'Gece', bg: ['#14434a', '#061619'], glow: 'rgba(90,230,205,0.20)', plate: '#1d5157', groove: '#0a2226', slab: '#f3ead8', text: '#fff6e5', accent: '#ffb547', ink: '#03191c' },
  bubblegum: { label: 'Şeker', bg: ['#ff9cc5', '#f2508f'], glow: 'rgba(255,255,255,0.35)', plate: '#ffd1e3', groove: '#b52f68', slab: '#fff4f8', text: '#ffffff', accent: '#fff26b', ink: '#8c0f45', light: true },
  lime: { label: 'Neon', bg: ['#2b2b2b', '#0e0e0e'], glow: 'rgba(198,255,61,0.16)', plate: '#353535', groove: '#121212', slab: '#f2f2ea', text: '#f4f4f4', accent: '#c6ff3d', ink: '#000000' },
  sky: { label: 'Gökyüzü', bg: ['#93d6ff', '#3487dc'], glow: 'rgba(255,255,255,0.30)', plate: '#e8f5ff', groove: '#1b5ba3', slab: '#ffffff', text: '#ffffff', accent: '#ffe04a', ink: '#0f3a6e', light: true },
  void: { label: 'Gece Yarısı', bg: ['#0a0a0a', '#000000'], glow: 'rgba(255,255,255,0.06)', plate: '#1a1a1a', groove: '#050505', slab: '#f5f5f5', text: '#ffffff', accent: '#ff3b5c', ink: '#000000' },
  sunset: { label: 'Gün Batımı', bg: ['#ff8a5c', '#5b2a86'], glow: 'rgba(255,220,150,0.30)', plate: '#ffd3b0', groove: '#4a1f6e', slab: '#fff6ea', text: '#ffffff', accent: '#ffe066', ink: '#3a0f52' },
};

export const TEXT = {
  en: { q1: 'GUESS THE', q2: 'FRUIT?', cuts: 'CUTS', pixels: 'PIXELS', a1: (art) => `IT'S ${art.article}`, a2: (art) => art.en + '!', bar: 'REVEAL' },
  tr: { q1: 'MEYVEYİ', q2: 'TAHMİN ET!', cuts: 'KESİK', pixels: 'PİKSEL', a1: () => 'CEVAP', a2: (art) => art.tr + '!', bar: 'CEVAP' },
};

export const FONT_TITLE = '"Baloo 2", "Arial Black", sans-serif';
export const FONT_NUM = '"Rubik", "Arial Black", sans-serif';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOutBack = (x) => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

export function drawBackground(c, W, H, th) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, th.bg[0]);
  g.addColorStop(1, th.bg[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W / 2, H * 0.47, 0, W / 2, H * 0.47, W * 0.75);
  r.addColorStop(0, th.glow);
  r.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = r;
  c.fillRect(0, 0, W, H);
}

// Text with a solid offset shadow, like a printed sticker.
export function sticker(c, s, text, x, y, size, fill, ink) {
  c.font = `800 ${size * s}px ${FONT_TITLE}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  c.fillStyle = ink;
  c.fillText(text, x, y + size * 0.09 * s);
  c.lineWidth = size * 0.14 * s;
  c.strokeStyle = ink;
  c.strokeText(text, x, y);
  c.fillStyle = fill;
  c.fillText(text, x, y);
}

export function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function counter(c, s, x, y, value, label, th, locale) {
  const w = 250 * s, h = 112 * s;
  c.fillStyle = 'rgba(0,0,0,0.28)';
  roundRect(c, x - w / 2, y, w, h, 30 * s);
  c.fill();
  c.textAlign = 'center';
  c.fillStyle = th.text;
  c.font = `800 ${58 * s}px ${FONT_NUM}`;
  c.fillText(value.toLocaleString(locale), x, y + 64 * s);
  c.fillStyle = th.accent;
  c.font = `800 ${22 * s}px ${FONT_NUM}`;
  c.fillText(label, x, y + 96 * s);
}

// info: { t, cuts, pixels, plan, art, lang, brand, theme }
export function drawHUD(c, W, H, info) {
  const s = W / 720;
  const th = info.theme;
  const tx = TEXT[info.lang] || TEXT.en;
  const { plan, t } = info;
  const rv = clamp((t - plan.revealT) / 0.5);
  const intro = easeOutBack(clamp(t / 0.45));

  if (info.brand) {
    c.globalAlpha = 0.8;
    c.fillStyle = th.text;
    c.font = `800 ${22 * s}px ${FONT_NUM}`;
    c.textAlign = 'center';
    c.fillText(info.brand, W / 2, 118 * s);
    c.globalAlpha = 1;
  }

  c.save();
  if (rv < 1) {
    const k = (1 - rv) * intro;
    c.translate(W / 2, 230 * s);
    c.scale(k, k);
    sticker(c, s, tx.q1, 0, -10 * s, 62, th.text, th.ink);
    sticker(c, s, tx.q2, 0, 78 * s, 92, th.accent, th.ink);
  }
  c.restore();
  if (rv > 0) {
    const k = easeOutBack(rv);
    c.save();
    c.translate(W / 2, 230 * s);
    c.scale(k, k);
    sticker(c, s, tx.a1(info.art), 0, -10 * s, 62, th.text, th.ink);
    const name = tx.a2(info.art);
    const size = name.length > 10 ? 80 : 92;
    sticker(c, s, name, 0, 78 * s, size, th.accent, th.ink);
    c.restore();
  }

  // Progress to the reveal keeps people watching to the end.
  const bw = 360 * s, bh = 14 * s, bx = W / 2 - bw / 2, by = 352 * s;
  const prog = clamp((t - plan.intro) / (plan.revealT - plan.intro));
  c.globalAlpha = 1 - rv * 0.6;
  c.fillStyle = 'rgba(0,0,0,0.28)';
  roundRect(c, bx, by, bw, bh, bh / 2);
  c.fill();
  c.fillStyle = th.accent;
  roundRect(c, bx, by, Math.max(bh, bw * prog), bh, bh / 2);
  c.fill();
  c.globalAlpha = 1;

  const locale = info.lang === 'tr' ? 'tr-TR' : 'en-US';
  counter(c, s, W / 2 - 140 * s, 960 * s, info.cuts, tx.cuts, th, locale);
  counter(c, s, W / 2 + 140 * s, 960 * s, info.pixels, tx.pixels, th, locale);
}

// Shows where the YouTube Shorts buttons and caption sit, to keep text clear of them.
export function drawSafeZones(c, W, H) {
  const s = W / 720;
  c.fillStyle = 'rgba(255,0,80,0.22)';
  c.fillRect(W - 110 * s, 560 * s, 110 * s, 560 * s);
  c.fillRect(0, H - 190 * s, W, 190 * s);
  c.fillRect(0, 0, W, 80 * s);
}
