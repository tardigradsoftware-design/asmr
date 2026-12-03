// Cut plan: where each cut lands and when. Pure functions, no DOM, no three.js.
// The same plan drives the picture, the counters and the sound, so they stay in sync.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function widestGap(arr) {
  let best = { a: 0, size: -1 };
  for (let i = 0; i < arr.length - 1; i++) {
    const size = arr[i + 1] - arr[i];
    if (size > best.size + 1e-9) best = { a: arr[i], size };
  }
  return best;
}

// cuts: number of cuts. seed: changes cut positions and sound variation.
// intro: seconds before the first cut. first/last: seconds between cuts at start and end.
// accel: share of the cuts over which the pace speeds up. hold: seconds the reveal stays on screen.
export function planCuts({ cuts = 90, seed = 1, intro = 1.2, first = 0.62, last = 0.1, accel = 0.72, hold = 3.6 } = {}) {
  const r = rng(seed);
  const xs = [0, 1];
  const zs = [0, 1];
  const list = [];
  let t = intro;
  let lastAxis = 'z';
  for (let i = 0; i < cuts; i++) {
    const gx = widestGap(xs);
    const gz = widestGap(zs);
    let axis;
    if (Math.abs(gx.size - gz.size) < 1e-6) axis = lastAxis === 'x' ? 'z' : 'x';
    else axis = gx.size > gz.size ? 'x' : 'z';
    const g = axis === 'x' ? gx : gz;
    const arr = axis === 'x' ? xs : zs;
    const pos = g.a + g.size * (0.5 + (r() - 0.5) * 0.24);
    arr.push(pos);
    arr.sort((a, b) => a - b);
    list.push({ axis, pos, t });
    const p = Math.min(1, i / Math.max(1, cuts * accel));
    t += first * Math.pow(last / first, p);
    lastAxis = axis;
  }
  const lastT = list.length ? list[list.length - 1].t : intro;
  const revealT = lastT + 0.7;
  return { cuts: list, seed, intro, revealT, duration: revealT + hold };
}

// Number of cuts that have landed at time t.
export function cutsDone(plan, t) {
  let k = 0;
  while (k < plan.cuts.length && plan.cuts[k].t <= t) k++;
  return k;
}

// Grid boundaries after the first k cuts.
export function gridAt(plan, k) {
  const xs = [0, 1];
  const zs = [0, 1];
  for (let i = 0; i < k; i++) {
    const c = plan.cuts[i];
    (c.axis === 'x' ? xs : zs).push(c.pos);
  }
  xs.sort((a, b) => a - b);
  zs.sort((a, b) => a - b);
  return { xs, zs };
}

export function pixelCount(plan, k) {
  const { xs, zs } = gridAt(plan, k);
  return (xs.length - 1) * (zs.length - 1);
}

export function maxCells(plan) {
  return pixelCount(plan, plan.cuts.length);
}
