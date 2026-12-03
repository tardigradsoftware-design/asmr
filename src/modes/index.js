// Every game mode behind one interface:
// create(opts) -> { duration, draw(ctx, t), audio(sampleRate) -> {L, R, sampleRate}, info }

import { createPixelCut } from '../scene.js';
import { ARTS } from '../art.js';
import { drawBackground, drawHUD } from '../hud.js';
import { synthTrack } from '../sfx.js';
import { createLineWar } from './linewar.js';
import { createCrush } from './crush.js';
import { createMerge } from './merge.js';
import { createMelody } from './melody.js';
import { createEscape } from './escape.js';
import { createEvolution } from './evolution.js';
import { createSand } from './sand.js';
import { createZoom } from './zoom.js';
import { createSort } from './sort.js';
import { createLab } from './lab.js';

// One WebGL engine per output size (preview and export), reused across rebuilds:
// browsers allow only a few WebGL contexts at once.
const engines = new Map();

function createPixelMode({ W, H, theme, seed, art, cuts, brand }) {
  const key = `${W}x${H}`;
  if (!engines.has(key)) {
    const cv = document.createElement('canvas');
    engines.set(key, { cv, engine: createPixelCut(cv, { width: W, height: H, shadowSize: W > 600 ? 2048 : 1024 }) });
  }
  const { cv: pixelCanvas, engine: pixelEngine } = engines.get(key);
  const plan = pixelEngine.configure({ art, theme, cuts, seed });
  return {
    duration: plan.duration,
    draw(c, t) {
      if (pixelEngine.plan !== plan) pixelEngine.configure({ art, theme, cuts, seed });
      const st = pixelEngine.render(t);
      drawBackground(c, W, H, theme);
      c.drawImage(pixelCanvas, 0, 0);
      drawHUD(c, W, H, { t, cuts: st.cuts, pixels: st.pixels, plan, art: ARTS[art], lang: 'en', brand, theme });
    },
    audio: (sr) => synthTrack(plan, sr),
    info: { answer: ARTS[art].en },
  };
}

export const MODES = {
  lab: { label: 'Makine Lab', subjects: 'lab', create: createLab },
  pixelcut: { label: 'Piksel Kesim', subjects: 'fruit', create: createPixelMode },
  linewar: { label: 'Çizgi Savaşı', subjects: 'teams', min: 2, max: 8, create: createLineWar },
  press: { label: 'Pres (1 → 3 bölünme)', subjects: 'none', create: createCrush },
  escape: { label: 'Kaçış', subjects: 'teams', min: 1, max: 4, create: createEscape },
  melody: { label: 'Melodi Halkaları', subjects: 'teams', min: 1, max: 4, song: true, create: createMelody },
  sort: { label: 'Renk Sıralama', subjects: 'teams', min: 3, max: 8, create: createSort },
  merge: { label: 'Gökkuşağı Birleştirme', subjects: 'none', create: createMerge },
  sand: { label: 'Kum Resmi', subjects: 'picture', create: createSand },
  zoom: { label: 'Sonsuz Zoom', subjects: 'zoom', create: createZoom },
  evolution: { label: 'Evrim', subjects: 'none', create: createEvolution },
};
