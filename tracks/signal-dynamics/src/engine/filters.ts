import { type Samples, series, TAU } from './fft';
export type Order = 2 | 4 | 6;
/** Prewarp the cutoff before the bilinear transform so each Butterworth pole pair maps to a biquad. */
export function sections(order: Order, fc: number, fs: number) {
  if (!(fc > 0 && fc < fs / 2)) {
    throw new RangeError('Cutoff must lie below Nyquist');
  }
  const k = Math.tan((Math.PI * fc) / fs);
  return Array.from({ length: order / 2 }, (_, j) => {
    const damping = -2 * Math.cos((Math.PI * (2 * j + order + 1)) / (2 * order));
    const norm = 1 / (1 + damping * k + k * k);
    const b = k * k * norm;
    return {
      b0: b,
      b1: 2 * b,
      b2: b,
      a1: 2 * (k * k - 1) * norm,
      a2: (1 - damping * k + k * k) * norm,
    };
  });
}
function cascade(x: Samples, coefficients: ReturnType<typeof sections>, steady: boolean) {
  const y = Float64Array.from(x);
  for (const { b0, b1, b2, a1, a2 } of coefficients) {
    const initial = steady ? (y[0] ?? 0) : 0;
    let s1 = (1 - b0) * initial;
    let s2 = (b2 - a2) * initial;
    for (let i = 0; i < y.length; i++) {
      const v = y[i];
      const out = b0 * v + s1;
      s1 = b1 * v - a1 * out + s2;
      s2 = b2 * v - a2 * out;
      y[i] = out;
    }
  }
  return y;
}
export const filterCausal = (x: Samples, order: Order, fc: number, fs: number) =>
  cascade(x, sections(order, fc, fs), false);
/** Odd reflection limits endpoint transients. The reverse pass cancels phase and squares the gain. */
export function filterZeroPhase(x: Samples, order: Order, fc: number, fs: number) {
  if (!x.length) {
    return new Float64Array();
  }
  const pad = Math.min(x.length - 1, Math.max(3 * order, Math.ceil((2 * fs) / fc)));
  const extended = series(x.length + 2 * pad, (j) => {
    const i = j - pad;
    if (i < 0) {
      return 2 * x[0] - x[-i];
    }
    if (i >= x.length) {
      return 2 * x[x.length - 1] - x[2 * x.length - 2 - i];
    }
    return x[i];
  });
  const sos = sections(order, fc, fs);
  return cascade(cascade(extended, sos, true).reverse(), sos, true)
    .reverse()
    .slice(pad, pad + x.length);
}
export function response(f: number, order: Order, fc: number, fs: number) {
  // Below Nyquist (1+z^-1)^2 has phase -ω. Differentiate log H per section.
  const omega = (TAU * f) / fs;
  const c = Math.cos(omega);
  const s = Math.sin(omega);
  const c2 = Math.cos(2 * omega);
  const s2 = Math.sin(2 * omega);
  let phase = 0;
  let gain = 1;
  let delay = 0;
  for (const { a1, a2, b0 } of sections(order, fc, fs)) {
    const r = 1 + a1 * c + a2 * c2;
    const i = -a1 * s - a2 * s2;
    const den = r * r + i * i;
    const dr = -a1 * s - 2 * a2 * s2;
    const di = -a1 * c - 2 * a2 * c2;
    const arg = Math.atan2(i, r);
    // Each pole pair is continuous on [0,π] once numerator phase is included.
    let phi = -omega - arg;
    if (phi > 0) {
      phi -= TAU;
    }
    phase += phi;
    gain *= (2 * b0 * (1 + c)) / Math.sqrt(den);
    delay += 1 + (r * di - i * dr) / den;
  }
  const delayMs = (1000 * delay) / fs;
  const phaseDelayMs = f === 0 ? delayMs : (-1000 * phase) / (TAU * f);
  return {
    gain,
    phase,
    re: gain * Math.cos(phase),
    im: gain * Math.sin(phase),
    delayMs,
    phaseDelayMs,
  };
}
export function filterDemo(order: Order, fc: number) {
  const fs = 400;
  const n = 800;
  const pulse = Math.round(0.5 * fs);
  const step = Math.round(1.2 * fs);
  const unitStep = series(n, (i) => (i >= step ? 0.75 : 0));
  const raw = series(n, (i) => Math.exp(-0.5 * ((i - pulse) / (0.032 * fs)) ** 2) + unitStep[i]);
  const causal = filterCausal(raw, order, fc, fs);
  const zero = filterZeroPhase(raw, order, fc, fs);
  const lag = (y: Samples) => {
    let peak = pulse;
    for (let i = Math.round(0.3 * fs); i < 0.98 * fs; i++) {
      if (y[i] > y[peak]) {
        peak = i;
      }
    }
    return ((peak - pulse) * 1000) / fs;
  };
  // Isolate the step so the earlier ERP cannot contribute to pre-event energy.
  const zStep = filterZeroPhase(unitStep, order, fc, fs);
  const preEnergy = zStep.slice(0, step).reduce((acc, v) => acc + v * v, 0) / fs;
  return { fs, raw, causal, zero, causalLag: lag(causal), zeroLag: lag(zero), preEnergy };
}
