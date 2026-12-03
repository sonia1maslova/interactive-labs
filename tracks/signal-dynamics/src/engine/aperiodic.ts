import { fft, type Samples, series, TAU } from './fft';
export const frequencies = series(93, (i) => 2 + i / 2);
const median = (a: Samples) => {
  const s = Array.from(a).sort((x, y) => x - y);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
const logF = frequencies.map((f) => Math.log10(f / 20));
function welchLogResidual() {
  // At 128 Hz, 256-sample Hann segments put every requested frequency on a bin.
  const length = 256;
  const hop = 128;
  const segments = 768;
  let state = 7031;
  function uniform() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state + 0.5) / 4294967296;
  }
  const white = series(
    (segments - 1) * hop + length,
    () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(TAU * uniform()),
  );
  const window = series(length, (i) => (1 - Math.cos((TAU * i) / (length - 1))) / 2);
  const energy = window.reduce((sum, v) => sum + v * v, 0);
  const power = new Float64Array(frequencies.length);
  for (let s = 0; s < segments; s++) {
    const z = fft(window.map((v, i) => v * white[s * hop + i]));
    frequencies.forEach((f, i) => {
      const k = 2 * f;
      power[i] += z.re[k] ** 2 + z.im[k] ** 2;
    });
  }
  return power.map((p) => Math.log10(p / (segments * energy)));
}
const variability = welchLogResidual();
/** Huber reweighting limits outliers. Later iterations exclude large positive peaks from the 1/f fit. */
export function robustBaseline(logPower: Samples) {
  if (logPower.length !== logF.length) {
    throw new RangeError('Expected the fixed 2–48 Hz grid');
  }
  let weights = series(logF.length, () => 1);
  let intercept = 0;
  let slope = 0;
  for (let iteration = 0; iteration < 30; iteration++) {
    let sw = 0;
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let sxy = 0;
    weights.forEach((w, i) => {
      const x = logF[i];
      const y = logPower[i];
      sw += w;
      sx += w * x;
      sy += w * y;
      sxx += w * x * x;
      sxy += w * x * y;
    });
    slope = (sw * sxy - sx * sy) / (sw * sxx - sx * sx);
    intercept = (sy - slope * sx) / sw;
    const residual = series(logF.length, (i) => logPower[i] - intercept - slope * logF[i]);
    const center = median(residual);
    const scale = Math.max(1e-10, 1.4826 * median(residual.map((r) => Math.abs(r - center))));
    weights = residual.map((r) =>
      iteration >= 2 && r - center > 1.5 * scale
        ? 0
        : Math.min(1, (1.345 * scale) / Math.max(1e-12, Math.abs(r - center))),
    );
  }
  return { chi: -slope, baseline: logF.map((x) => intercept + slope * x) };
}
export function spectrum(chi: number, alpha: number) {
  // A fixed realization of spectral variability permits paired slope comparisons.
  const logPower = frequencies.map(
    (f, i) =>
      -0.4 - chi * logF[i] + alpha * Math.exp(-0.5 * ((f - 10) / 1.6) ** 2) + variability[i],
  );
  const fit = robustBaseline(logPower);
  const flat = logPower.map((v, i) => v - fit.baseline[i]);
  let total = 0;
  let peak = -Infinity;
  for (let i = 0; i < frequencies.length; i++) {
    const f = frequencies[i];
    if (f >= 8 && f <= 12) {
      peak = Math.max(peak, flat[i]);
      total += (f === 8 || f === 12 ? 0.25 : 0.5) * 10 ** logPower[i];
    }
  }
  return { logPower, flat, ...fit, total, peak };
}
