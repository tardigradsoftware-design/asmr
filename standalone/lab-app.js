// Machine Lab as a single page: preview on top, a bottom tab menu (side menu on wide
// screens) and MP4 download. Built into one HTML file by standalone/build.mjs.

import { createLab, LAB_OPTIONS, LAB_DEFAULTS, PALETTES } from '../src/modes/lab.js';
import { encodeMp4 } from '../src/export.js';
import * as Mp4Muxer from 'mp4-muxer';

const $ = (id) => document.getElementById(id);
const KEY = 'makine-lab';
const DEF = { ...LAB_DEFAULTS, seed: 1, title: '', brand: '@RainbowASMR001', quality: '1080', tab: 'machine' };
let cfg = { ...DEF };
try { cfg = { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {} };

const RANGES = {
  copies: ['Her ezilmede kopya', 2, 5, 1],
  start: ['Başlangıç topu', 1, 20, 1],
  burst: ['Patlama: top sayısı', 300, 5000, 100],
  maxTime: ['Patlama: en geç (sn)', 15, 60, 1],
  speed: ['Top hızı', 200, 700, 20],
  mspeed: ['Makine hızı', 0.5, 2, 0.1],
};
const ICONS = {
  machine: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  look: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7h2A5.6 5.6 0 0 0 22 11c0-5-4.5-9-10-9z"/>',
  sound: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  rules: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  video: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
};
const TABS = [
  { id: 'machine', label: 'Makine', groups: [['machine', 'Makine'], ['arena', 'Arena']] },
  { id: 'look', label: 'Görünüm', groups: [['palette', 'Renkler'], ['ball', 'Top stili'], ['ram', 'Makine görünümü'], ['effect', 'Ezilme efekti'], ['bg', 'Arka plan'], ['size', 'Top boyu']] },
  { id: 'sound', label: 'Ses', groups: [['sound', 'Ezilme sesi']] },
  { id: 'rules', label: 'Kurallar', ranges: ['copies', 'start', 'burst', 'maxTime', 'speed', 'mspeed'], groups: [['text', 'Ekrandaki yazı']], inputs: true },
  { id: 'video', label: 'Video', video: true },
];

// ---------- Menu.
const tabsEl = $('tabs'), panel = $('panel');
for (const tb of TABS) {
  const b = document.createElement('button');
  b.role = 'tab'; b.dataset.tab = tb.id;
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[tb.id]}</svg>${tb.label}`;
  b.addEventListener('click', () => { cfg.tab = tb.id; save(); paintTabs(); panel.scrollTop = 0; });
  tabsEl.appendChild(b);
  const sec = document.createElement('section'); sec.className = 'sec'; sec.id = 'sec_' + tb.id; panel.appendChild(sec);
  for (const [key, title] of tb.groups || []) {
    const g = document.createElement('div'); g.className = 'g';
    g.innerHTML = `<h3>${title}</h3><div class="chips" data-key="${key}"></div>`;
    sec.appendChild(g);
    const box = g.querySelector('.chips');
    for (const [v, label] of LAB_OPTIONS[key]) {
      const c = document.createElement('button'); c.className = 'chip'; c.dataset.v = v;
      if (key === 'palette') c.innerHTML = `<span class="sw" style="background:linear-gradient(90deg,${PALETTES[v].join(',')})"></span>${label}`;
      else c.textContent = label;
      c.addEventListener('click', () => { cfg[key] = v; save(); paintChips(); rebuild(); });
      box.appendChild(c);
    }
  }
  for (const key of tb.ranges || []) {
    const [label, mn, mx, st] = RANGES[key];
    const r = document.createElement('div'); r.className = 'rng';
    r.innerHTML = `<label for="r_${key}">${label}<b id="rv_${key}"></b></label><input id="r_${key}" type="range" min="${mn}" max="${mx}" step="${st}">`;
    sec.appendChild(r);
    const inp = r.querySelector('input');
    inp.addEventListener('input', () => { $('rv_' + key).textContent = inp.value; });
    inp.addEventListener('change', () => { cfg[key] = Number(inp.value); save(); rebuild(); });
  }
  if (tb.inputs) {
    const g = document.createElement('div'); g.className = 'g';
    g.innerHTML = '<h3>Başlık (yazı: başlık + sayaç)</h3><input class="txt" id="i_title" maxlength="26" placeholder="EVERY CRUSH = ×3"><h3 style="margin-top:14px">Kanal adı</h3><input class="txt" id="i_brand" maxlength="28">';
    sec.appendChild(g);
    for (const k of ['title', 'brand']) $('i_' + k).addEventListener('change', (e) => { cfg[k] = e.target.value; save(); rebuild(); });
  }
  if (tb.video) {
    sec.innerHTML = `
      <div class="g"><h3>Kalite</h3><div class="chips" data-key="quality"><button class="chip" data-v="1080">1080×1920 (Shorts)</button><button class="chip" data-v="720">720×1280 (hızlı)</button></div></div>
      <button class="big" id="export">MP4 indir</button>
      <div class="bar" id="barBox" hidden><i id="bar"></i></div>
      <p class="note" id="exportMsg">Video, ayarladığın her şeyle, sesli olarak kaydedilir. Kayıt bitince dosya kendiliğinden iner.</p>
      <button class="ghost" id="cancel" hidden>İptal</button>
      <video id="result" controls playsinline hidden></video>
      <button class="ghost" id="again" hidden>Tekrar indir</button>
      <button class="ghost" id="share" hidden>Paylaş / Kaydet</button>`;
    sec.querySelectorAll('[data-key=quality] .chip').forEach((c) => c.addEventListener('click', () => { cfg.quality = c.dataset.v; save(); paintChips(); }));
  }
}
function paintTabs() {
  tabsEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === cfg.tab)));
  panel.querySelectorAll('.sec').forEach((s) => s.classList.toggle('on', s.id === 'sec_' + cfg.tab));
}
function paintChips() {
  panel.querySelectorAll('.chips').forEach((box) => { const k = box.dataset.key; box.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(String(cfg[k]) === c.dataset.v))); });
}
function paintAll() {
  paintTabs(); paintChips();
  for (const k of Object.keys(RANGES)) { const i = $('r_' + k); if (i) { i.value = String(cfg[k]); $('rv_' + k).textContent = String(cfg[k]); } }
  $('i_title').value = cfg.title; $('i_brand').value = cfg.brand;
}

// ---------- Preview and sound.
const view = $('view'), ctx = view.getContext('2d');
let game = null, t = 0, playing = false, last = 0;
let actx = null, src = null, audioBuf = null, audioFor = null, preparing = null;
const make = (W, H) => createLab({ W, H, seed: cfg.seed, brand: cfg.brand, texts: { title: cfg.title || undefined }, lab: cfg });
function rebuild() {
  stopAudio(); audioBuf = null;
  game = make(view.width, view.height);
  t = Math.min(t, 0); draw();
  if (playing) startAudio();
}
function draw() {
  game.draw(ctx, Math.min(t, game.duration));
  const d = game.duration;
  $('scrub').value = String(Math.round((t / d) * 1000));
  $('time').textContent = `${t.toFixed(1)} / ${d.toFixed(1)}`;
}
function badge(text) { const b = $('badge'); b.hidden = !text; b.textContent = text || ''; }
function stopAudio() { if (src) { try { src.stop(); } catch {} src = null; } }
async function startAudio() {
  const g = game;
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') await actx.resume();
  if (!audioBuf || audioFor !== g) {
    if (!preparing) preparing = g.prepare((k) => badge(`Ses hazırlanıyor %${Math.round(k * 100)}`)).then(() => { preparing = null; });
    await preparing; badge('');
    if (g !== game) return;
    const tr = g.audio(actx.sampleRate);
    audioBuf = actx.createBuffer(2, tr.L.length, tr.sampleRate); audioBuf.copyToChannel(tr.L, 0); audioBuf.copyToChannel(tr.R, 1); audioFor = g;
  }
  if (!playing || g !== game) return;
  stopAudio();
  src = actx.createBufferSource(); src.buffer = audioBuf; src.connect(actx.destination); src.start(0, Math.min(t, audioBuf.duration));
}
function frame(now) {
  if (playing) {
    t += Math.min(0.1, (now - last) / 1000);
    if (t >= game.duration) { t = 0; stopAudio(); startAudio(); }
  }
  last = now; draw();
  requestAnimationFrame(frame);
}
$('play').addEventListener('click', () => {
  playing = !playing; $('play').textContent = playing ? '❚❚' : '▶'; $('play').setAttribute('aria-label', playing ? 'Durdur' : 'Oynat');
  if (playing) { if (t >= game.duration - 0.05) t = 0; startAudio(); } else stopAudio();
});
$('scrub').addEventListener('input', () => { t = (Number($('scrub').value) / 1000) * game.duration; if (playing) { stopAudio(); startAudio(); } });
$('seed').addEventListener('click', () => { cfg.seed = (cfg.seed % 99999) + 1; save(); t = 0; rebuild(); });
$('rand').addEventListener('click', () => {
  const pick = (k, skipNone) => { const l = LAB_OPTIONS[k].filter(([v]) => !(skipNone && v === 'none')); return l[Math.floor(Math.random() * l.length)][0]; };
  for (const k of ['machine', 'arena', 'ram', 'ball', 'palette', 'effect', 'bg']) cfg[k] = pick(k, true);
  cfg.sound = pick('sound', true);
  cfg.copies = 2 + Math.floor(Math.random() * 3);
  cfg.seed = 1 + Math.floor(Math.random() * 99999);
  save(); paintAll(); t = 0; rebuild();
});

// ---------- MP4 download.
let cancel = false, lastBlob = null, lastName = '';
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('export').addEventListener('click', async () => {
  const btn = $('export'), msg = $('exportMsg');
  if (!('VideoEncoder' in window)) { msg.textContent = 'Bu tarayıcı video kaydedemiyor. Telefonda Chrome, bilgisayarda Chrome veya Edge ile aç.'; return; }
  const W = cfg.quality === '720' ? 720 : 1080, H = W === 720 ? 1280 : 1920;
  btn.disabled = true; cancel = false; $('cancel').hidden = false; $('barBox').hidden = false; $('bar').style.width = '0%';
  $('result').hidden = true; $('again').hidden = true; $('share').hidden = true;
  const wasPlaying = playing; if (playing) $('play').click();
  let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch {}
  try {
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const g = make(W, H);
    msg.textContent = 'Fizik hesaplanıyor…';
    await g.prepare((k) => { $('bar').style.width = `${Math.round(k * 20)}%`; });
    msg.textContent = 'Video kaydediliyor… Ekranı kapatma.';
    const res = await encodeMp4({ game: g, canvas: out, muxerLib: Mp4Muxer, isCancelled: () => cancel, onProgress: (k) => { $('bar').style.width = `${Math.round(20 + k * 80)}%`; } });
    lastBlob = res.blob; lastName = `makine-lab-${cfg.machine}-${cfg.seed}.mp4`;
    download(lastBlob, lastName);
    const v = $('result'); v.src = URL.createObjectURL(lastBlob); v.hidden = false;
    $('again').hidden = false;
    $('share').hidden = !(navigator.canShare && navigator.canShare({ files: [new File([lastBlob], lastName, { type: 'video/mp4' })] }));
    msg.textContent = `Hazır: ${(lastBlob.size / 1048576).toFixed(1)} MB${res.hasAudio ? ', sesli' : ', sessiz (bu tarayıcı ses kodlayamıyor)'}. İnmediyse "Tekrar indir"e bas.`;
  } catch (e) {
    msg.textContent = cancel ? 'İptal edildi.' : 'Kayıt olmadı: ' + (e && e.message || e);
  } finally {
    btn.disabled = false; $('cancel').hidden = true; $('barBox').hidden = true;
    try { await lock?.release(); } catch {}
  }
});
$('cancel').addEventListener('click', () => { cancel = true; });
$('again').addEventListener('click', () => { if (lastBlob) download(lastBlob, lastName); });
$('share').addEventListener('click', async () => { try { await navigator.share({ files: [new File([lastBlob], lastName, { type: 'video/mp4' })], title: 'Makine Lab' }); } catch {} });

// ---------- Start.
try { await Promise.all([document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('800 40px Rubik', '0123')]); } catch {}
paintAll();
rebuild();
requestAnimationFrame((n) => { last = n; frame(n); });
window.__lab = { cfg, get game() { return game; }, setTime(x) { t = x < 0 ? game.duration + x : x; draw(); } };
