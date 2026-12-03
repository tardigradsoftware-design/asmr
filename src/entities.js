// Contestants: colours, flags, football players and viewer names.
// Every badge is drawn in code. Players get name, number and national colours only:
// no photos, faces or club logos, which carry image and trademark rights.

export const RAINBOW = [
  { id: 'red', name: 'RED', color: '#ff3b3b' },
  { id: 'orange', name: 'ORANGE', color: '#ff8a1f' },
  { id: 'yellow', name: 'YELLOW', color: '#ffd60a' },
  { id: 'green', name: 'GREEN', color: '#2ee66b' },
  { id: 'cyan', name: 'CYAN', color: '#19d3ff' },
  { id: 'blue', name: 'BLUE', color: '#3b6bff' },
  { id: 'purple', name: 'PURPLE', color: '#a64dff' },
  { id: 'pink', name: 'PINK', color: '#ff4fd8' },
];

// h/v: equal stripes. r: stripe ratios. line: colour of the team's lines and labels.
export const FLAGS = {
  TR: { name: 'TÜRKİYE', line: '#e30a17', draw: 'tr' },
  BR: { name: 'BRAZIL', line: '#ffdf00', draw: 'br' },
  AR: { name: 'ARGENTINA', line: '#74acdf', h: ['#74acdf', '#ffffff', '#74acdf'], dot: '#f6b40e' },
  DE: { name: 'GERMANY', line: '#ffce00', h: ['#000000', '#dd0000', '#ffce00'] },
  FR: { name: 'FRANCE', line: '#2f6fd6', v: ['#0055a4', '#ffffff', '#ef4135'] },
  IT: { name: 'ITALY', line: '#20b35a', v: ['#009246', '#ffffff', '#ce2b37'] },
  ES: { name: 'SPAIN', line: '#f1bf00', h: ['#aa151b', '#f1bf00', '#aa151b'], r: [1, 2, 1] },
  PT: { name: 'PORTUGAL', line: '#ff2b2b', v: ['#006600', '#ff0000'], r: [2, 3], dot: '#ffe000' },
  EN: { name: 'ENGLAND', line: '#ff3040', draw: 'en' },
  NL: { name: 'NETHERLANDS', line: '#ff7a00', h: ['#ae1c28', '#ffffff', '#21468b'] },
  BE: { name: 'BELGIUM', line: '#fdda24', v: ['#000000', '#fdda24', '#ef3340'] },
  MX: { name: 'MEXICO', line: '#1fbf6a', v: ['#006847', '#ffffff', '#ce1126'], dot: '#8a5a2b' },
  US: { name: 'USA', line: '#4a7dff', draw: 'us' },
  JP: { name: 'JAPAN', line: '#ff3355', draw: 'jp' },
  KR: { name: 'KOREA', line: '#3d7bff', draw: 'kr' },
  IN: { name: 'INDIA', line: '#ff9933', h: ['#ff9933', '#ffffff', '#138808'], dot: '#000080' },
  NG: { name: 'NIGERIA', line: '#18c46c', v: ['#008751', '#ffffff', '#008751'] },
  EG: { name: 'EGYPT', line: '#ff3040', h: ['#ce1126', '#ffffff', '#000000'] },
  MA: { name: 'MOROCCO', line: '#e8323c', draw: 'ma' },
  PL: { name: 'POLAND', line: '#ff2f5a', h: ['#ffffff', '#dc143c'] },
  UA: { name: 'UKRAINE', line: '#ffd700', h: ['#0057b7', '#ffd700'] },
  SE: { name: 'SWEDEN', line: '#fecc00', nordic: ['#006aa7', '#fecc00'] },
  NO: { name: 'NORWAY', line: '#ff4050', nordic: ['#ba0c2f', '#ffffff', '#00205b'] },
  CO: { name: 'COLOMBIA', line: '#fcd116', h: ['#fcd116', '#003893', '#ce1126'], r: [2, 1, 1] },
  HR: { name: 'CROATIA', line: '#ff3030', h: ['#ff0000', '#ffffff', '#171796'] },
  GR: { name: 'GREECE', line: '#2d7fff', draw: 'gr' },
};

export const PLAYERS_DEFAULT = [
  'Messi, 10, AR', 'Ronaldo, 7, PT', 'Mbappé, 10, FR', 'Haaland, 9, NO', 'Vinícius, 7, BR', 'Kane, 9, EN',
  'Yamal, 19, ES', 'Arda Güler, 8, TR', 'Salah, 10, EG', 'Musiala, 10, DE', 'Son, 7, KR', 'Bellingham, 10, EN',
].join('\n');

export const NAMES_DEFAULT = ['Ayşe', 'Mehmet', 'Lucas', 'Sofia', 'Kenji', 'Amara', 'Liam', 'Zeynep'].join('\n');

function stripes(c, x, y, s, cols, ratio, vertical) {
  const r = ratio || cols.map(() => 1);
  const sum = r.reduce((a, b) => a + b, 0);
  let o = 0;
  cols.forEach((col, i) => {
    const w = (r[i] / sum) * s;
    c.fillStyle = col;
    if (vertical) c.fillRect(x + o, y, w + 0.5, s); else c.fillRect(x, y + o, s, w + 0.5);
    o += w;
  });
}

function star(c, cx, cy, R, rot) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? R * 0.42 : R;
    const a = rot + (i * Math.PI) / 5;
    c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
}

const CUSTOM = {
  tr(c, x, y, s) {
    c.fillStyle = '#e30a17'; c.fillRect(x, y, s, s);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * 0.4, y + s / 2, s * 0.25, 0, 7); c.fill();
    c.fillStyle = '#e30a17'; c.beginPath(); c.arc(x + s * 0.46, y + s / 2, s * 0.2, 0, 7); c.fill();
    c.fillStyle = '#fff'; star(c, x + s * 0.66, y + s / 2, s * 0.11, Math.PI);
  },
  br(c, x, y, s) {
    c.fillStyle = '#009c3b'; c.fillRect(x, y, s, s);
    c.fillStyle = '#ffdf00'; c.beginPath();
    c.moveTo(x + s / 2, y + s * 0.12); c.lineTo(x + s * 0.94, y + s / 2); c.lineTo(x + s / 2, y + s * 0.88); c.lineTo(x + s * 0.06, y + s / 2); c.fill();
    c.fillStyle = '#002776'; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.2, 0, 7); c.fill();
  },
  en(c, x, y, s) {
    c.fillStyle = '#fff'; c.fillRect(x, y, s, s);
    c.fillStyle = '#ce1124'; c.fillRect(x + s * 0.42, y, s * 0.16, s); c.fillRect(x, y + s * 0.42, s, s * 0.16);
  },
  us(c, x, y, s) {
    for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#fff' : '#b22234'; c.fillRect(x, y + (i * s) / 13, s, s / 13 + 0.5); }
    c.fillStyle = '#3c3b6e'; c.fillRect(x, y, s * 0.5, s * 0.54);
    c.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) star(c, x + s * (0.09 + i * 0.16), y + s * (0.1 + j * 0.16), s * 0.035, -Math.PI / 2);
  },
  jp(c, x, y, s) {
    c.fillStyle = '#fff'; c.fillRect(x, y, s, s);
    c.fillStyle = '#bc002d'; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.24, 0, 7); c.fill();
  },
  kr(c, x, y, s) {
    c.fillStyle = '#fff'; c.fillRect(x, y, s, s);
    c.fillStyle = '#cd2e3a'; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.22, Math.PI, 0); c.fill();
    c.fillStyle = '#0047a0'; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.22, 0, Math.PI); c.fill();
    c.fillStyle = '#000';
    for (const [dx, dy] of [[0.18, 0.2], [0.82, 0.2], [0.18, 0.8], [0.82, 0.8]]) c.fillRect(x + s * dx - s * 0.06, y + s * dy - s * 0.05, s * 0.12, s * 0.1);
  },
  ma(c, x, y, s) {
    c.fillStyle = '#c1272d'; c.fillRect(x, y, s, s);
    c.strokeStyle = '#006233'; c.lineWidth = s * 0.05;
    c.beginPath();
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; c.lineTo(x + s / 2 + Math.cos(a) * s * 0.24, y + s / 2 + Math.sin(a) * s * 0.24); }
    c.stroke();
  },
  gr(c, x, y, s) {
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#fff' : '#0d5eaf'; c.fillRect(x, y + (i * s) / 9, s, s / 9 + 0.5); }
    c.fillStyle = '#0d5eaf'; c.fillRect(x, y, s * 0.42, s * 0.42);
    c.fillStyle = '#fff'; c.fillRect(x + s * 0.17, y, s * 0.08, s * 0.42); c.fillRect(x, y + s * 0.17, s * 0.42, s * 0.08);
  },
};

export function drawFlag(c, code, x, y, s) {
  const f = FLAGS[code];
  if (!f) return;
  if (f.draw) { CUSTOM[f.draw](c, x, y, s); return; }
  if (f.nordic) {
    c.fillStyle = f.nordic[0]; c.fillRect(x, y, s, s);
    c.fillStyle = f.nordic[1]; c.fillRect(x + s * 0.28, y, s * 0.18, s); c.fillRect(x, y + s * 0.41, s, s * 0.18);
    if (f.nordic[2]) { c.fillStyle = f.nordic[2]; c.fillRect(x + s * 0.32, y, s * 0.1, s); c.fillRect(x, y + s * 0.45, s, s * 0.1); }
    return;
  }
  stripes(c, x, y, s, f.h || f.v, f.r, !!f.v);
  if (f.dot) { c.fillStyle = f.dot; c.beginPath(); c.arc(x + s * (f.v && f.r ? 0.4 : 0.5), y + s / 2, s * 0.12, 0, 7); c.fill(); }
}

function parseLines(text) {
  return String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
}

// Builds the list of contestants. kind: color | flag | player | name.
// shuffle: seeded shuffle, so each video gets a different line-up.
export function buildEntities(kind, count, opts = {}, shuffle = (a) => a) {
  let list = [];
  if (kind === 'color') {
    list = RAINBOW.map((r) => ({ kind, name: r.name, color: r.color }));
  } else if (kind === 'flag') {
    const codes = opts.flags && opts.flags.length ? opts.flags : Object.keys(FLAGS);
    list = codes.filter((k) => FLAGS[k]).map((k) => ({ kind, code: k, name: FLAGS[k].name, color: FLAGS[k].line }));
  } else if (kind === 'player') {
    list = parseLines(opts.players || PLAYERS_DEFAULT).map((l) => {
      const [name, num, code] = l.split(',').map((x) => (x || '').trim());
      const f = FLAGS[(code || '').toUpperCase()];
      return { kind, name: name.toUpperCase(), number: num || '', code: f ? code.toUpperCase() : null, color: f ? f.line : '#ffffff' };
    });
  } else {
    list = parseLines(opts.names || NAMES_DEFAULT).map((n, i) => ({ kind: 'name', name: n.slice(0, 16), color: RAINBOW[i % RAINBOW.length].color }));
  }
  if (!opts.keepOrder) list = shuffle(list);
  return distinctColors(list.slice(0, Math.max(1, count)));
}

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function dist(a, b) {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}
const near = (a, b) => dist(a, b) < 80;

// Two contestants with near-identical colours are hard to tell apart on screen:
// the later one gets the rainbow colour farthest from those already on screen.
function distinctColors(list) {
  const used = [];
  return list.map((e) => {
    let color = e.color;
    // Plain colours are already distinct and their names must match what is shown.
    if (e.kind !== 'color' && used.some((u) => near(u, color))) {
      let best = -1;
      for (const r of RAINBOW) {
        const d = Math.min(...used.map((u) => dist(u, r.color)));
        if (d > best) { best = d; color = r.color; }
      }
    }
    used.push(color);
    return color === e.color ? e : { ...e, color };
  });
}

function initials(name) {
  const p = name.trim().split(/\s+/);
  return (p.length > 1 ? p[0][0] + p[1][0] : name.slice(0, 2)).toUpperCase();
}

// Round badge centred at x,y with radius r.
export function drawBadge(c, e, x, y, r, font = 'sans-serif') {
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  if (e.kind === 'flag') {
    drawFlag(c, e.code, x - r, y - r, r * 2);
  } else if (e.kind === 'player') {
    if (e.code) drawFlag(c, e.code, x - r, y - r, r * 2); else { c.fillStyle = e.color; c.fillRect(x - r, y - r, r * 2, r * 2); }
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(x - r, y - r, r * 2, r * 2);
  } else {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, e.color);
    g.addColorStop(1, e.color);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.restore();
  if (e.kind === 'player' || e.kind === 'name') {
    const txt = e.kind === 'player' ? e.number || initials(e.name) : initials(e.name);
    c.font = `800 ${r * (txt.length > 2 ? 0.7 : 0.95)}px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = r * 0.16;
    c.strokeStyle = 'rgba(0,0,0,0.6)';
    c.strokeText(txt, x, y + r * 0.04);
    c.fillStyle = '#fff';
    c.fillText(txt, x, y + r * 0.04);
    c.textBaseline = 'alphabetic';
  }
  // The ring carries the team colour, so badge and lines read as one team.
  c.lineWidth = Math.max(1.5, r * (e.kind === 'color' ? 0.12 : 0.16));
  c.strokeStyle = e.kind === 'color' ? '#ffffff' : e.color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
}
