// Every game mode behind one interface:
// create(opts) -> { duration, draw(ctx, t), audio(sampleRate) -> {L, R, sampleRate}, info }

import { createPixelCut } from '../scene.js';
import { ARTS } from '../art.js';
import { drawBackground, drawHUD } from '../hud.js';
import { synthTrack } from '../sfx.js';
import { createLineWar } from './linewar.js';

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
  pixelcut: { label: 'Piksel Kesim', subjects: 'fruit', create: createPixelMode },
  linewar: { label: 'Çizgi Savaşı', subjects: 'teams', min: 2, max: 8, create: createLineWar },
  merge: { label: 'Gökkuşağı Birleştirme', soon: true },
  press: { label: 'Pres Bölünme', soon: true },
};
