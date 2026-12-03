import { dot, fft, ifft, matrix, pearsonTest, sum, type Vector } from './linalg';
import { SeededRng } from './rng';
import { range, resamplingP, type TemporalParams } from './types';
export function series(p: TemporalParams, rng: SeededRng) {
  const n = p.length;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const a = Math.sqrt(1 - p.phiX ** 2);
  const b = Math.sqrt(1 - p.phiY ** 2);
  const s = Math.sqrt(1 - p.rho ** 2);
  for (let i = 0; i < n; i++) {
    const u = rng.normal();
    const z = rng.normal();
    const v = p.rho * u + s * z;
    if (i === 0) {
      const initialR = (p.rho * a * b) / (1 - p.phiX * p.phiY);
      x[i] = u;
      y[i] = initialR * u + Math.sqrt(1 - initialR ** 2) * z;
    } else {
      x[i] = p.phiX * x[i - 1] + a * u;
      y[i] = p.phiY * y[i - 1] + b * v;
    }
  }
  return { x, y };
}
export function acf(x: Vector, kmax = 20) {
  const m = sum(x) / x.length;
  const c = Float64Array.from(x, (z) => z - m);
  const ss = dot(c, c);
  return Float64Array.from({ length: kmax + 1 }, (_, k) => {
    let a = 0;
    for (let i = k; i < c.length; i++) {
      a += c[i] * c[i - k];
    }
    return a / ss;
  });
}
export const whiten = (x: Float64Array, phi = acf(x, 1)[1]) =>
  x.slice(1).map((v, i) => v - phi * x[i]);
export function timeFingerprint(phi: number, estimate?: number) {
  const r = matrix(48);
  const a = estimate ?? 0;
  const d = 1 + a * a - 2 * a * phi;
  for (let i = 0; i < 48; i++) {
    for (let j = 0; j < 48; j++) {
      const k = Math.abs(i - j);
      r[i][j] = k === 0 ? 1 : ((1 + a * a) * phi ** k - a * (phi ** (k - 1) + phi ** (k + 1))) / d;
    }
  }
  return r;
}
function spectrum(x: Vector) {
  const m = sum(x) / x.length;
  const re = Float64Array.from(x, (v) => v - m);
  const im = new Float64Array(x.length);
  fft(re, im);
  return { re, im };
}
export const power = (x: Vector) => {
  const { re, im } = spectrum(x);
  return re.slice(0, x.length / 2 + 1).map((v, i) => (v * v + im[i] ** 2) / x.length);
};
export function phaseSurrogate(x: Vector, rng: SeededRng) {
  const { re, im } = spectrum(x);
  const m = sum(x) / x.length;
  const n = x.length;
  for (let i = 1; i < n / 2; i++) {
    const phase = 2 * Math.PI * rng.uniform();
    const amp = Math.hypot(re[i], im[i]);
    re[n - i] = re[i] = amp * Math.cos(phase);
    im[i] = amp * Math.sin(phase);
    im[n - i] = -im[i];
  }
  im[0] = im[n / 2] = 0;
  ifft(re, im);
  return re.map((z) => z + m);
}
export function circularNull(x: Float64Array, y: Float64Array) {
  const a = spectrum(x);
  const b = spectrum(y);
  const n = x.length;
  const ss =
    (Math.sqrt(dot(a.re, a.re) + dot(a.im, a.im)) * Math.sqrt(dot(b.re, b.re) + dot(b.im, b.im))) /
    n;
  for (let i = 0; i < n; i++) {
    const c = a.re[i] * b.re[i] + a.im[i] * b.im[i];
    const s = a.im[i] * b.re[i] - a.re[i] * b.im[i];
    a.re[i] = c;
    a.im[i] = s;
  }
  ifft(a.re, a.im);
  return a.re.map((v) => v / ss);
}
const phaseTables = new Map<number, { cos: Float64Array[]; sin: Float64Array[] }>();
function phaseTable(n: number) {
  let table = phaseTables.get(n);
  if (table) {
    return table;
  }
  const rng = new SeededRng(11003 + n);
  const cos = matrix(120, n / 2);
  const sin = matrix(120, n / 2);
  for (let b = 0; b < 120; b++) {
    for (let i = 1; i < n / 2; i++) {
      const t = 2 * Math.PI * rng.uniform();
      cos[b][i] = Math.cos(t);
      sin[b][i] = Math.sin(t);
    }
  }
  table = { cos, sin };
  phaseTables.set(n, table);
  return table;
}
// Parseval gives exactly the correlation with each inverse-transformed surrogate.
export function phaseNull(x: Float64Array, y: Float64Array) {
  const n = x.length;
  const a = spectrum(x);
  const b = spectrum(y);
  const half = n / 2;
  const t = phaseTable(n);
  const den = Math.sqrt((dot(a.re, a.re) + dot(a.im, a.im)) * (dot(b.re, b.re) + dot(b.im, b.im)));
  const re = new Float64Array(half);
  const im = new Float64Array(half);
  for (let i = 1; i < half; i++) {
    const amp = 2 * Math.hypot(a.re[i], a.im[i]);
    re[i] = amp * b.re[i];
    im[i] = amp * b.im[i];
  }
  return Float64Array.from(
    t.cos,
    (row, k) => (dot(row, re) + dot(t.sin[k], im) + a.re[half] * b.re[half]) / den,
  );
}
function tests(x: Float64Array, y: Float64Array, method: TemporalParams['method']) {
  const naive = pearsonTest(x, y);
  const whiteX = whiten(x);
  const whiteY = whiten(y);
  const white = pearsonTest(whiteX, whiteY);
  const nulls =
    method === 'phase'
      ? phaseNull(x, y)
      : method === 'circular'
        ? circularNull(x, y)
        : new Float64Array(0);
  const correct =
    method === 'prewhiten'
      ? white.pValue
      : method === 'phase'
        ? resamplingP(naive.r, nulls)
        : resamplingP(naive.r, nulls.subarray(1));
  return { naive, whiteX, whiteY, white, correct, nulls };
}
export function temporalSample(p: TemporalParams, seed: number) {
  const { x, y } = series(p, new SeededRng(seed));
  const ax = acf(x);
  const ay = acf(y);
  const fit = tests(x, y, p.method);
  // Pre-whitening view also shows the exact random cyclic-shift reference.
  const nulls = fit.nulls.length ? fit.nulls : circularNull(x, y);
  const effective = Math.min(
    x.length,
    Math.max(3, x.length / Math.max(1, 1 + 2 * dot(ax.subarray(1), ay.subarray(1)))),
  );
  return { x, y, ax, ay, ...fit, nulls, effective, whiteAcf: acf(fit.whiteX), power: power(x) };
}
export function temporalCalibration(p: TemporalParams, count: number, seed: number) {
  const naive: number[] = [];
  const correct: number[] = [];
  const rng = new SeededRng(seed);
  for (let i = 0; i < count; i++) {
    const { x, y } = series(p, rng);
    const v = tests(x, y, p.method);
    naive.push(v.naive.pValue);
    correct.push(v.correct);
  }
  return { naive, correct };
}
export function temporalSurrogate(x: Float64Array, method: TemporalParams['method'], step: number) {
  if (method === 'phase') {
    const n = x.length;
    const { re, im } = spectrum(x);
    const table = phaseTable(n);
    const row = step % table.cos.length;
    for (let k = 1; k < n / 2; k++) {
      const amp = Math.hypot(re[k], im[k]);
      re[k] = re[n - k] = amp * table.cos[row][k];
      im[k] = amp * table.sin[row][k];
      im[n - k] = -im[k];
    }
    im[0] = im[n / 2] = 0;
    ifft(re, im);
    const mean = sum(x) / n;
    return re.map((v) => v + mean);
  }
  if (method === 'circular') {
    return Float64Array.from(range(x.length), (i) => x[(i + step) % x.length]);
  }
  return whiten(x);
}
