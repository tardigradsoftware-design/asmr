// Sound made from scratch: every chop is synthesized, so the audio has no third-party rights.
// Returns stereo Float32Arrays timed to the cut plan.

import { rng } from './plan.js';

function biquad(x, type, f, Q, sr) {
  const w = (2 * Math.PI * f) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * Q);
  let b0, b1, b2;
  if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
  else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
  else { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
  const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

function noise(n, r) {
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = r() * 2 - 1;
  return a;
}

// One knife chop: whoosh before impact, crisp click, crunchy texture, wooden knock.
function chop(sr, r, gapBefore, pitch) {
  const pre = Math.round(sr * Math.min(0.12, gapBefore * 0.5));
  const post = Math.round(sr * 0.32);
  const out = new Float32Array(pre + post);
  const whoosh = biquad(noise(pre, r), 'bp', 2600 * pitch, 0.7, sr);
  const wAmp = 0.1 * Math.min(1, gapBefore / 0.35);
  for (let i = 0; i < pre; i++) out[i] += whoosh[i] * wAmp * (i / pre) ** 2;

  const click = biquad(noise(post, r), 'hp', 3500, 0.7, sr);
  const crunch = biquad(noise(post, r), 'bp', 1900 * pitch, 1.1, sr);
  let grain = 1, gi = 0;
  for (let i = 0; i < post; i++) {
    const tau = i / sr;
    if (i >= gi) { grain = 0.45 + r() * 0.55; gi = i + Math.round(sr * (0.0012 + r() * 0.002)); }
    let v = click[i] * 0.55 * Math.exp(-tau / 0.0022);
    v += crunch[i] * 0.5 * grain * Math.exp(-tau / 0.028);
    v += 0.5 * Math.sin(2 * Math.PI * 160 * pitch * tau * (1 - tau * 0.6)) * Math.exp(-tau / 0.06);
    v += 0.22 * Math.sin(2 * Math.PI * 395 * pitch * tau) * Math.exp(-tau / 0.03);
    v += 0.1 * Math.sin(2 * Math.PI * 930 * pitch * tau) * Math.exp(-tau / 0.014);
    out[pre + i] += v;
  }
  return { data: out, pre };
}

function chime(sr) {
  const n = Math.round(sr * 1.6);
  const out = new Float32Array(n);
  [[784, 0], [1175, 0.07], [1568, 0.14]].forEach(([f, d]) => {
    const o = Math.round(d * sr);
    for (let i = 0; i + o < n; i++) {
      const tau = i / sr;
      const e = Math.exp(-tau / 0.5) * Math.min(1, tau / 0.004);
      out[i + o] += 0.16 * e * (Math.sin(2 * Math.PI * f * tau) + 0.25 * Math.sin(4 * Math.PI * f * tau));
    }
  });
  return out;
}

export function synthTrack(plan, sr = 44100) {
  const N = Math.ceil((plan.duration + 0.3) * sr);
  const L = new Float32Array(N), R = new Float32Array(N);
  const r = rng(plan.seed * 7919 + 13);
  const put = (start, arr, pan) => {
    const a = ((pan + 1) * Math.PI) / 4, gl = Math.cos(a), gr = Math.sin(a);
    for (let i = 0; i < arr.length; i++) {
      const k = start + i;
      if (k >= 0 && k < N) { L[k] += arr[i] * gl; R[k] += arr[i] * gr; }
    }
  };
  plan.cuts.forEach((c, i) => {
    const gap = i ? c.t - plan.cuts[i - 1].t : 0.6;
    const s = chop(sr, r, gap, 0.88 + r() * 0.26);
    // Pan follows the blade: cuts on the left sound on the left.
    const pan = c.axis === 'x' ? (c.pos - 0.5) * 1.3 : (r() - 0.5) * 0.3;
    put(Math.round(c.t * sr) - s.pre, s.data, pan);
  });
  put(Math.round(plan.revealT * sr), chime(sr), 0);

  let peak = 1e-6;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.89 / peak;
  for (let i = 0; i < N; i++) { L[i] *= g; R[i] *= g; }
  return { L, R, sampleRate: sr };
}
