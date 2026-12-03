import { fft, ifft, type Samples, series, TAU } from './fft';

/** Doubling in-band positive frequencies gives the analytic signal for Hilbert phase and envelope. */
export function analyticBand(x: Samples, fs: number, lo: number, hi: number) {
  const z = fft(x);
  const n = x.length;
  for (let k = 0; k < n; k++) {
    const f = (k * fs) / n;
    let gain = 2;
    if (k > n / 2 || f < lo || f > hi) {
      gain = 0;
    } else if (k === 0 || k === n / 2) {
      gain = 1;
    }
    z.re[k] *= gain;
    z.im[k] *= gain;
  }
  return ifft(z.re, z.im);
}
/** Tort MI compares phase-binned mean amplitudes to a uniform distribution using normalized KL divergence. */
export function tortMI(phase: Samples, envelope: Samples, bins = 18) {
  const means = new Float64Array(bins);
  const counts = new Uint32Array(bins);
  for (let i = 0; i < phase.length; i++) {
    const j = Math.min(bins - 1, Math.floor(((phase[i] + Math.PI) / TAU) * bins));
    means[j] += envelope[i];
    counts[j]++;
  }
  let sum = 0;
  for (let j = 0; j < bins; j++) {
    if (counts[j]) {
      means[j] /= counts[j];
    }
    sum += means[j];
  }
  const distribution = means.map((v) => (sum ? v / sum : 1 / bins));
  const divergence = distribution.reduce((acc, p) => acc + (p > 0 ? p * Math.log(p * bins) : 0), 0);
  return { distribution, mi: Math.max(0, divergence / Math.log(bins)) };
}
export function pac(sharpness: number, coupling: number) {
  const fs = 256;
  const signal = series(4096, (i) => {
    const t = i / fs;
    const phase = TAU * 6 * t - 4 * Math.cos(TAU * 0.25 * t);
    let sharp = 0;
    for (let k = 2; k <= 20; k++) {
      sharp += Math.sin(k * phase) / k;
    }
    const envelope = 0.065 + coupling * (1 + Math.cos(phase)) ** 2 * 0.24;
    return Math.sin(phase) + sharpness * sharp + envelope * Math.cos(TAU * 45 * t);
  });
  const slow = analyticBand(signal, fs, 3, 9);
  const fast = analyticBand(signal, fs, 30, 70);
  const phase = series(signal.length, (i) => Math.atan2(slow.im[i], slow.re[i]));
  const envelope = series(signal.length, (i) => Math.hypot(fast.re[i], fast.im[i]));
  return { signal, phase, envelope, ...tortMI(phase, envelope) };
}
function generator(seed: number) {
  let s = seed >>> 0;
  function uniform() {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return (s + 0.5) / 4294967296;
  }
  return () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(TAU * uniform());
}
export function generatePair(regime: 'drive' | 'shared', strength = 1, mixing = 1, length = 4096) {
  const noise = generator(8041);
  const burn = 160;
  const n = length + burn;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  let hidden = 0;
  for (let i = 2; i < n; i++) {
    const ex = noise();
    const ey = noise();
    const source = noise();
    if (regime === 'drive') {
      x[i] = 0.72 * x[i - 1] - 0.21 * x[i - 2] + ex;
      y[i] =
        0.38 * y[i - 1] - 0.14 * y[i - 2] + strength * (0.82 * x[i - 1] + 0.26 * x[i - 2]) + ey;
    } else {
      hidden = 0.87 * hidden + source;
      x[i] = hidden + 0.12 * ex;
      y[i] = hidden + (0.12 + 1.4 * mixing) * ey;
    }
  }
  return { x: x.slice(burn), y: y.slice(burn) };
}
// Modified Gram–Schmidt projects both targets on the same lag columns with intercept.
function basis(columns: Float64Array[]) {
  const q: Float64Array[] = [];
  for (const original of columns) {
    const v = original.slice();
    for (const u of q) {
      const dot = v.reduce((a, x, i) => a + x * u[i], 0);
      for (let i = 0; i < v.length; i++) {
        v[i] -= dot * u[i];
      }
    }
    const norm = Math.sqrt(v.reduce((a, x) => a + x * x, 0));
    if (norm > 1e-10) {
      q.push(v.map((x) => x / norm));
    }
  }
  return q;
}
function rss(target: Float64Array, q: Float64Array[]) {
  const residual = target.slice();
  for (const u of q) {
    const dot = residual.reduce((a, x, i) => a + x * u[i], 0);
    for (let i = 0; i < residual.length; i++) {
      residual[i] -= dot * u[i];
    }
  }
  return residual.reduce((a, x) => a + x * x, 0);
}
export function granger(x: Float64Array, y: Float64Array) {
  if (x.length !== y.length || x.length < 8) {
    throw new RangeError('VAR(2) requires equal series and sufficient samples');
  }
  const n = x.length - 2;
  const one = series(n, () => 1);
  const lags = (s: Float64Array) => [s.slice(1, -1), s.slice(0, -2)];
  const lx = lags(x);
  const ly = lags(y);
  const full = basis([one, ...lx, ...ly]);
  const targetX = x.slice(2);
  const targetY = y.slice(2);
  const xy = Math.log(rss(targetY, basis([one, ...ly])) / rss(targetY, full));
  const yx = Math.log(rss(targetX, basis([one, ...lx])) / rss(targetX, full));
  return { xy, yx, net: xy - yx };
}
/** The shared driver here is simultaneous. A lagged common source can mimic directed prediction even under reversal. */
export function trgt(regime: 'drive' | 'shared', strength = 1, mixing = 1) {
  const { x, y } = generatePair(regime, strength, mixing);
  return { x, y, fwd: granger(x, y), rev: granger(x.slice().reverse(), y.slice().reverse()) };
}
