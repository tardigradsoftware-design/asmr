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

// cuts: number of cuts. seed: changes the sound variation only; cut positions are fixed.
// intro: seconds before the first cut. first/last: seconds between cuts at start and end.
// accel: share of the cuts over which the pace speeds up. hold: seconds the reveal stays on screen.
export function planCuts({ cuts = 90, seed = 1, intro = 1.2, first = 0.62, last = 0.1, accel = 0.72, hold = 3.6 } = {}) {
  const xs = [0, 1];
  const zs = [0, 1];
  const list = [];
  let t = intro;
  // Passes: one direction at a time. A pass cuts every piece along that direction in
  // half, left to right (or top to bottom). Then the next pass turns 90 degrees.
  let axis = 'z'; // the first cut goes across, like the reference
  let queue = [];
  for (let i = 0; i < cuts; i++) {
    if (!queue.length) {
      const arr = axis === 'x' ? xs : zs;
      for (let k = 0; k < arr.length - 1; k++) queue.push(arr[k] + (arr[k + 1] - arr[k]) / 2);
      queue = queue.map((pos) => ({ axis, pos }));
    }
    const { axis: ax, pos } = queue.shift();
    (ax === 'x' ? xs : zs).push(pos);
    list.push({ axis: ax, pos, t });
    const p = Math.min(1, i / Math.max(1, cuts * accel));
    t += first * Math.pow(last / first, p);
    if (!queue.length) { xs.sort((a, b) => a - b); zs.sort((a, b) => a - b); axis = axis === 'x' ? 'z' : 'x'; }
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
