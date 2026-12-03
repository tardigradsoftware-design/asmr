// Every game mode behind one interface:
// create(opts) -> { duration, draw(ctx, t), audio(sampleRate) -> {L, R, sampleRate}, info }

import { createPixelCut } from '../scene.js';
import { ARTS } from '../art.js';
import { drawBackground, drawHUD } from '../hud.js';
import { synthTrack } from '../sfx.js';
import { createLineWar } from './linewar.js';

let pixelEngine = null;
let pixelCanvas = null;

function createPixelMode({ W, H, theme, seed, art, cuts, brand }) {
  if (!pixelEngine || pixelCanvas.width !== W || pixelCanvas.height !== H) {
    pixelCanvas = document.createElement('canvas');
    pixelEngine = createPixelCut(pixelCanvas, { width: W, height: H, shadowSize: W > 600 ? 2048 : 1024 });
  }
  const plan = pixelEngine.configure({ art, theme, cuts, seed });
  return {
    duration: plan.duration,
    draw(c, t) {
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
