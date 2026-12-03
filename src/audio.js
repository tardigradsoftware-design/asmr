// Shared sound kit for the 2D modes. Every sound is synthesized here, so the channel
// owns all audio. A Mixer collects sounds on a timeline and returns stereo buffers.

const TAU = Math.PI * 2;

export class Mixer {
  constructor(duration, sr = 44100) {
    this.sr = sr;
    this.N = Math.ceil((duration + 0.5) * sr);
    this.L = new Float32Array(this.N);
    this.R = new Float32Array(this.N);
  }
  // pan: -1 left .. 1 right.
  add(t, data, pan = 0, gain = 1) {
    const a = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4;
    const gl = Math.cos(a) * gain, gr = Math.sin(a) * gain;
    const o = Math.round(t * this.sr);
    for (let i = 0; i < data.length; i++) {
      const k = o + i;
      if (k >= 0 && k < this.N) { this.L[k] += data[i] * gl; this.R[k] += data[i] * gr; }
    }
  }
  // Soft limiter, then peak at 0.89.
  finish() {
    let peak = 1e-6;
    for (let i = 0; i < this.N; i++) {
      this.L[i] = Math.tanh(this.L[i] * 1.1);
      this.R[i] = Math.tanh(this.R[i] * 1.1);
      peak = Math.max(peak, Math.abs(this.L[i]), Math.abs(this.R[i]));
    }
    const g = 0.89 / peak;
    for (let i = 0; i < this.N; i++) { this.L[i] *= g; this.R[i] *= g; }
    return { L: this.L, R: this.R, sampleRate: this.sr };
  }
}

// Notes of a major pentatonic scale, so any mix of bounces sounds musical.
export function scaleFreq(step, base = 392) {
  const pent = [0, 2, 4, 7, 9];
  const oct = Math.floor(step / 5);
  return base * 2 ** ((pent[((step % 5) + 5) % 5] + 12 * oct) / 12);
}

const cache = new Map();
function memo(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

export function marimba(f, sr = 44100, len = 0.45) {
  return memo(`m${f.toFixed(1)}${sr}`, () => {
    const n = Math.round(sr * len), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const att = Math.min(1, t / 0.002);
      out[i] = att * (Math.sin(TAU * f * t) * Math.exp(-t / 0.18) + 0.35 * Math.sin(TAU * f * 4 * t) * Math.exp(-t / 0.03) + 0.12 * Math.sin(TAU * f * 10 * t) * Math.exp(-t / 0.008));
    }
    return out;
  });
}

function noiseBurst(n, seed) {
  let s = seed | 0;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) | 0; out[i] = s / 2147483648; }
  return out;
}

// Short bright scissor-like snip.
export function snip(sr = 44100, variant = 0) {
  return memo(`s${variant}${sr}`, () => {
    const n = Math.round(sr * 0.06), nz = noiseBurst(n, 99 + variant), out = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const hp = nz[i] - prev; prev = nz[i];
      out[i] = hp * 0.6 * Math.exp(-t / 0.006) + 0.25 * Math.sin(TAU * (3200 + variant * 300) * t) * Math.exp(-t / 0.01);
    }
    return out;
  });
}

// Soft wooden click for ball-on-ball contact.
export function clack(sr = 44100) {
  return memo(`c${sr}`, () => {
    const n = Math.round(sr * 0.08), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] = 0.7 * Math.sin(TAU * 1250 * t) * Math.exp(-t / 0.012) + 0.4 * Math.sin(TAU * 620 * t) * Math.exp(-t / 0.02);
    }
    return out;
  });
}

// Bubble pop with a falling pitch.
export function pop(sr = 44100, f0 = 900) {
  return memo(`p${f0}${sr}`, () => {
    const n = Math.round(sr * 0.25), out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const f = f0 * Math.exp(-t * 9) + 120;
      ph += (TAU * f) / sr;
      out[i] = Math.sin(ph) * Math.exp(-t / 0.07) * Math.min(1, t / 0.001);
    }
    return out;
  });
}

// Deep thud for heavy impacts such as the press.
export function thud(sr = 44100) {
  return memo(`t${sr}`, () => {
    const n = Math.round(sr * 0.5), nz = noiseBurst(n, 7), out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      lp += (nz[i] - lp) * 0.05;
      out[i] = Math.sin(TAU * (55 + 60 * Math.exp(-t * 20)) * t) * Math.exp(-t / 0.18) + lp * 1.5 * Math.exp(-t / 0.05);
    }
    return out;
  });
}

// Rising arpeggio for a win or a reveal.
export function fanfare(sr = 44100) {
  return memo(`f${sr}`, () => {
    const n = Math.round(sr * 2.2), out = new Float32Array(n);
    [0, 4, 7, 12, 16].forEach((semi, k) => {
      const f = 523.25 * 2 ** (semi / 12), o = Math.round(k * 0.09 * sr);
      for (let i = 0; i + o < n; i++) {
        const t = i / sr;
        out[i + o] += 0.22 * Math.min(1, t / 0.005) * Math.exp(-t / 0.6) * (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t) + 0.1 * Math.sin(TAU * 3 * f * t));
      }
    });
    return out;
  });
}

// Metal crunch for a crushed ball.
export function crunch(sr = 44100) {
  return memo(`k${sr}`, () => {
    const n = Math.round(sr * 0.35), nz = noiseBurst(n, 31), out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      lp += (nz[i] - lp) * 0.3;
      const grit = (Math.floor(t * 180) % 2 ? 1 : 0.4);
      out[i] = lp * grit * Math.exp(-t / 0.09) + 0.5 * Math.sin(TAU * (90 + 200 * Math.exp(-t * 30)) * t) * Math.exp(-t / 0.08);
    }
    return out;
  });
}

// Hydraulic hiss: filtered noise that swells then fades.
export function hiss(sr = 44100, len = 0.5) {
  return memo(`h${len}${sr}`, () => {
    const n = Math.round(sr * len), nz = noiseBurst(n, 17), out = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = t / len;
      const hp = nz[i] - prev; prev = nz[i];
      out[i] = hp * 0.35 * Math.sin(Math.PI * k) ** 2;
    }
    return out;
  });
}

// Soft sand tick: tiny high noise grain.
export function grain(sr = 44100, v = 0) {
  return memo(`g${v}${sr}`, () => {
    const n = Math.round(sr * 0.02), nz = noiseBurst(n, 300 + v), out = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; const hp = nz[i] - prev; prev = nz[i]; out[i] = hp * Math.exp(-t / 0.004); }
    return out;
  });
}

// Bright bell chime for a finished goal (a sorted tube, a broken ring).
export function chime(f = 1046.5, sr = 44100) {
  return memo(`ch${f.toFixed(1)}${sr}`, () => {
    const n = Math.round(sr * 1.2), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] = Math.min(1, t / 0.002) * (0.5 * Math.sin(TAU * f * t) * Math.exp(-t / 0.4) + 0.25 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / 0.15) + 0.1 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t / 0.05));
    }
    return out;
  });
}

// Airy whoosh for zooms and transitions.
export function whoosh(sr = 44100, len = 0.8) {
  return memo(`w${len}${sr}`, () => {
    const n = Math.round(sr * len), nz = noiseBurst(n, 5), out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = t / len;
      const a = 0.02 + 0.25 * k;
      lp += (nz[i] - lp) * a;
      out[i] = lp * Math.sin(Math.PI * k) ** 2 * 0.8;
    }
    return out;
  });
}

// Plucked tone for melodies: warmer than the marimba, with a soft tail.
export function pluck(f, sr = 44100, len = 0.7) {
  return memo(`pl${f.toFixed(1)}${sr}${len}`, () => {
    const n = Math.round(sr * len), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] = Math.min(1, t / 0.003) * Math.exp(-t / 0.28) * (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * 2 * f * t) * Math.exp(-t / 0.12) + 0.2 * Math.sin(TAU * 3 * f * t) * Math.exp(-t / 0.06));
    }
    return out;
  });
}
