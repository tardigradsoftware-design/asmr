// Pictures for the guessing modes: the code-drawn fruits and the flags.
// Ids look like "fruit:kiwi" or "flag:TR".

import { ARTS, makeArtCanvas } from '../art.js';
import { FLAGS, drawFlag } from '../entities.js';

export function pictureIds() {
  return Object.keys(ARTS).map((k) => 'fruit:' + k).concat(Object.keys(FLAGS).map((k) => 'flag:' + k));
}

export function pictureInfo(id) {
  const [kind, key] = id.split(':');
  if (kind === 'flag') return { kind, key, word: FLAGS[key].name, ask: 'GUESS THE FLAG!', label: FLAGS[key].name };
  return { kind, key, word: ARTS[key].en, ask: 'GUESS THE FRUIT!', label: ARTS[key].tr };
}

// Square canvas of the picture. base fills the background behind a fruit.
export function pictureCanvas(id, S, base) {
  const { kind, key } = pictureInfo(id);
  if (kind === 'fruit') return makeArtCanvas(key, S, base);
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  drawFlag(cv.getContext('2d'), key, 0, 0, S);
  return cv;
}

// Picks a picture: the chosen id, or one from the seed when "random".
export function resolvePicture(id, seed, filter) {
  if (id && id !== 'random' && id.includes(':')) return id;
  const all = pictureIds().filter((p) => !filter || p.startsWith(filter));
  return all[(seed * 7 + 3) % all.length];
}

// Pixel colours of the picture on an n x n grid, as [r,g,b] arrays.
export function pictureGrid(id, n, base) {
  const big = pictureCanvas(id, 512, base);
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high';
  c.drawImage(big, 0, 0, n, n);
  const d = c.getImageData(0, 0, n, n).data;
  const out = [];
  for (let i = 0; i < n * n; i++) out.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]]);
  return out;
}
