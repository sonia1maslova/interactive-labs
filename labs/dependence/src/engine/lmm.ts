import { cholesky, dot, jacobiEigen, matrix, solveLower, studentTPValue } from './linalg';
import { SeededRng } from './rng';
import { type Calibration, type LmmParams, range } from './types';

export interface Group {
  x: number[];
  y: number[];
}
export interface Stats {
  n: number;
  x: number;
  xx: number;
  y: number;
  xy: number;
  yy: number;
}
export const summarize = (groups: Group[]): Stats[] =>
  groups.map(({ x, y }) => {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < x.length; i++) {
      sx += x[i];
      sy += y[i];
    }
    return { n: x.length, x: sx, xx: dot(x, x), y: sy, xy: dot(x, y), yy: dot(y, y) };
  });
export function sampleLmm(p: LmmParams, rng: SeededRng): Group[] {
  return range(p.groups).map((g) => {
    const level = (g / (p.groups - 1) - 0.5) * 4.6;
    const n = p.confoundShift
      ? Math.max(6, Math.round(p.perGroup + (g / (p.groups - 1) - 0.5) * 16))
      : p.perGroup;
    const mean = p.confoundShift ? level : rng.normal(0, Math.SQRT1_2);
    const u0 = p.confoundShift
      ? 1.8 * level + rng.normal(0, 0.13)
      : rng.normal(0, Math.sqrt(p.icc));
    const slope = p.trueSlope + rng.normal(0, p.slopeSd);
    const x = [];
    const y = [];
    for (let i = 0; i < n; i++) {
      const z = mean + rng.normal(0, Math.SQRT1_2);
      x.push(z);
      y.push(u0 + slope * z + rng.normal(0, Math.sqrt(1 - p.icc)));
    }
    return { x, y };
  });
}
interface Profile {
  score: number;
  rss: number;
  ld: number;
  inv11: number;
  b0: number;
  b1: number;
  scale: number;
  n: number;
}
// B = L(I + L' S L)^(-1)L'. The 2x2 determinant is expanded as a
// sum of nonnegative terms to avoid cancellation for nearly rank-one D.
function woodbury(s: Stats, a: number, b: number, c: number) {
  const d00 = a * a;
  const d01 = a * b;
  const d11 = b * b + c * c;
  const dd = (a * c) ** 2;
  const det = 1 + d00 * s.n + 2 * d01 * s.x + d11 * s.xx + dd * (s.n * s.xx - s.x * s.x);
  return [(d00 + dd * s.xx) / det, (d01 - dd * s.x) / det, (d11 + dd * s.n) / det, det];
}
export function profile(stats: Stats[], theta: number[]): Profile {
  const ri = theta.length === 1;
  const a = theta[0];
  const b = theta[1] ?? 0;
  const c = theta[2] ?? 0;
  const d00 = a * a;
  const d01 = a * b;
  const d11 = b * b + c * c;
  const dd = (a * c) ** 2;
  let aa = 0;
  let ab = 0;
  let bb = 0;
  let ay = 0;
  let by = 0;
  let yy = 0;
  let ld = 0;
  let n = 0;
  for (let i = 0; i < stats.length; i++) {
    const s = stats[i];
    const detS = s.n * s.xx - s.x * s.x;
    const det = ri ? 1 + d00 * s.n : 1 + d00 * s.n + 2 * d01 * s.x + d11 * s.xx + dd * detS;
    const id = 1 / det;
    // (I+SD)^(-1) S and (I+SD)^(-1) Z'y, by the 2x2 adjugate.
    aa += (s.n + d11 * detS) * id;
    ab += (s.x - d01 * detS) * id;
    bb += (s.xx + d00 * detS) * id;
    ay += ((1 + d01 * s.x + d11 * s.xx) * s.y - (d01 * s.n + d11 * s.x) * s.xy) * id;
    by += ((1 + d00 * s.n + d01 * s.x) * s.xy - (d00 * s.x + d01 * s.xx) * s.y) * id;
    yy +=
      s.yy -
      ((d00 + dd * s.xx) * s.y * s.y +
        2 * (d01 - dd * s.x) * s.xy * s.y +
        (d11 + dd * s.n) * s.xy * s.xy) *
        id;
    ld += Math.log(det);
    n += s.n;
  }
  const determinant = aa * bb - ab * ab;
  const b0 = (bb * ay - ab * by) / determinant;
  const b1 = (aa * by - ab * ay) / determinant;
  const rss = yy - b0 * ay - b1 * by;
  const scale = rss / (n - 2);
  ld += Math.log(determinant);
  return {
    score: 0.5 * ((n - 2) * Math.log(scale) + ld),
    rss,
    ld,
    inv11: aa / determinant,
    b0,
    b1,
    scale,
    n,
  };
}
function interceptFit(stats: Stats[]) {
  const f = (z: number) => profile(stats, [Math.sqrt(Math.expm1(z))]).score;
  let lo = 0;
  let hi = 2;
  while (hi < 26 && f(hi) < f(hi / 2)) {
    hi *= 2;
  }
  const k = 0.6180339887498949;
  let l = hi - k * (hi - lo);
  let r = lo + k * (hi - lo);
  let fl = f(l);
  let fr = f(r);
  for (let i = 0; i < 46; i++) {
    if (fl < fr) {
      hi = r;
      r = l;
      fr = fl;
      l = hi - k * (hi - lo);
      fl = f(l);
    } else {
      lo = l;
      l = r;
      fl = fr;
      r = lo + k * (hi - lo);
      fr = f(r);
    }
  }
  const z = (lo + hi) / 2;
  return [f(0) <= f(z) + 1e-12 ? 0 : Math.sqrt(Math.expm1(z))];
}
function simplex(stats: Stats[], start: number[], step: number) {
  type Vertex = { t: number[]; f: number };
  const vertex = (t: number[]): Vertex => {
    t[0] = Math.abs(t[0]);
    t[2] = Math.abs(t[2]);
    return { t, f: profile(stats, t).score };
  };
  const v = [
    vertex([...start]),
    ...range(3).map((j) => vertex(start.map((x, k) => x + (j === k ? step : 0)))),
  ];
  for (let it = 0; it < 240; it++) {
    v.sort((u, w) => u.f - w.f);
    if (v[3].f - v[0].f < 1e-10 && it > 22) {
      break;
    }
    const mid = v[0].t.map((x, k) => (x + v[1].t[k] + v[2].t[k]) / 3);
    const trial = (k: number) => vertex(mid.map((x, j) => x + k * (x - v[3].t[j])));
    const r = trial(1);
    if (r.f < v[0].f) {
      const e = trial(2);
      v[3] = e.f < r.f ? e : r;
    } else if (r.f < v[2].f) {
      v[3] = r;
    } else {
      const inside = r.f >= v[3].f;
      const t = trial(inside ? -0.5 : 0.5);
      if (t.f < (inside ? v[3].f : r.f)) {
        v[3] = t;
      } else {
        for (let i = 1; i < 4; i++) {
          v[i] = vertex(v[i].t.map((x, k) => (x + v[0].t[k]) / 2));
        }
      }
    }
  }
  return v.sort((u, w) => u.f - w.f)[0];
}
function slopeFit(stats: Stats[], ri: number[]) {
  const start = [Math.max(0.15, ri[0]), 0, 0.7];
  let best = simplex(stats, start, 0.35);
  const boundary = best.t.some((v, i) => i !== 1 && v < 0.002);
  if (boundary) {
    const restart = simplex(stats, best.t, 0.12);
    if (restart.f < best.f) {
      best = restart;
    }
  }
  return best.t.map((x, k) => (k !== 1 && x < 1e-5 ? 0 : x));
}
// Local coordinates are theta and log(residual variance). The scale curvature
// and cross derivatives follow from the full REML likelihood, before profiling.
function slopeDf(stats: Stats[], theta: number[], p: Profile) {
  const active = range(theta.length).filter((i) => i === 1 || theta[i] > 2e-5);
  const k = active.length;
  const n = p.n - 2;
  const v = p.inv11 * p.scale;
  const J = matrix(k + 1);
  const g = new Float64Array(k + 1);
  J[k][k] = 0.5 * n;
  g[k] = v;
  const h = active.map((i) => 0.00045 * (1 + Math.abs(theta[i])));
  const full = (q: Profile) => 0.5 * (q.ld + q.rss / p.scale);
  const at = (i: number, si: number, j = -1, sj = 0) => {
    const t = theta.slice();
    t[active[i]] += si * h[i];
    if (j >= 0) {
      t[active[j]] += sj * h[j];
    }
    return profile(stats, t);
  };
  for (let i = 0; i < k; i++) {
    const hi = at(i, 1);
    const lo = at(i, -1);
    g[i] = (p.scale * (hi.inv11 - lo.inv11)) / (2 * h[i]);
    J[i][i] = (full(hi) + full(lo) - 2 * full(p)) / (h[i] * h[i]);
    J[i][k] = J[k][i] = -(hi.rss - lo.rss) / (4 * h[i] * p.scale);
    for (let j = 0; j < i; j++) {
      J[i][j] = J[j][i] =
        (full(at(i, 1, j, 1)) -
          full(at(i, 1, j, -1)) -
          full(at(i, -1, j, 1)) +
          full(at(i, -1, j, -1))) /
        (4 * h[i] * h[j]);
    }
  }
  const lower = cholesky(J);
  let denom = 0;
  if (lower && lower.every((row, i) => row[i] > 1e-5 * Math.sqrt(Math.max(1, J[i][i])))) {
    const z = solveLower(lower, g);
    denom = dot(z, z);
  } else {
    const e = jacobiEigen(J);
    e.values.forEach((lambda, j) => {
      if (lambda > 1e-8 * Math.max(1, e.values[0])) {
        let q = 0;
        for (let i = 0; i <= k; i++) {
          q += e.vectors[i][j] * g[i];
        }
        denom += (q * q) / lambda;
      }
    });
  }
  return Math.max(1, Math.min(n, (2 * v * v) / denom));
}
export function fitLmm(stats: Stats[], mode: 'ri' | 'ris', ri = interceptFit(stats)) {
  const theta = mode === 'ri' ? ri : slopeFit(stats, ri);
  const p = profile(stats, theta);
  const df = slopeDf(stats, theta, p);
  const se = Math.sqrt(p.scale * p.inv11);
  const sd0 = theta[0] * Math.sqrt(p.scale);
  const sd1 = Math.hypot(theta[1] ?? 0, theta[2] ?? 0) * Math.sqrt(p.scale);
  return {
    ...p,
    theta,
    df,
    se,
    pValue: studentTPValue(p.b1 / se, df),
    sd0,
    sd1,
    sdE: Math.sqrt(p.scale),
    rho: sd0 * sd1 > 0 ? (theta[0] * theta[1] * p.scale) / (sd0 * sd1) : 0,
    icc: sd0 ** 2 / (sd0 ** 2 + p.scale),
  };
}
export function groupBlups(stats: Stats[], fit: ReturnType<typeof fitLmm>) {
  return stats.map((s) => {
    const [a, b = 0, c = 0] = fit.theta;
    const [w00, w01, w11] = woodbury(s, a, b, c);
    const z0 = s.y - s.n * fit.b0 - s.x * fit.b1;
    const z1 = s.xy - s.x * fit.b0 - s.xx * fit.b1;
    const u0 = w00 * z0 + w01 * z1;
    const u1 = w01 * z0 + w11 * z1;
    const rawSlope = (s.n * s.xy - s.x * s.y) / (s.n * s.xx - s.x * s.x);
    return { u0, u1, rawSlope, rawIntercept: (s.y - rawSlope * s.x) / s.n, meanResidual: z0 / s.n };
  });
}
const naiveFit = (s: Stats[]) => {
  const p = profile(s, [0]);
  return { ...p, pValue: studentTPValue(p.b1 / Math.sqrt(p.scale * p.inv11), p.n - 2) };
};
export function lmmSample(p: LmmParams, seed: number) {
  const groups = sampleLmm(p, new SeededRng(seed));
  const s = summarize(groups);
  const ri = fitLmm(s, 'ri');
  const full = p.slopeSd > 0 || p.modelMode === 'ris' ? fitLmm(s, 'ris', ri.theta) : ri;
  const fit = p.modelMode === 'ri' ? ri : full;
  const n = fit.n;
  const effective = n / (1 + (n / groups.length - 1) * fit.icc);
  const blups = groupBlups(s, fit);
  const labels = groups.flatMap((gr, g) => gr.x.map((x) => ({ g, x })));
  const fingerprint = matrix(48);
  for (let i = 0; i < 48; i++) {
    for (let j = 0; j < 48; j++) {
      const a = labels[Math.floor((i * n) / 48)];
      const b = labels[Math.floor((j * n) / 48)];
      const cov = (x: number, y: number) =>
        fit.sd0 ** 2 + (x + y) * fit.rho * fit.sd0 * fit.sd1 + x * y * fit.sd1 ** 2;
      fingerprint[i][j] =
        i === j
          ? 1
          : a.g !== b.g
            ? 0
            : cov(a.x, b.x) / Math.sqrt((cov(a.x, a.x) + fit.scale) * (cov(b.x, b.x) + fit.scale));
    }
  }
  return { groups, fit, full, ri, blups, naive: naiveFit(s), n, effective, fingerprint };
}
export function lmmCalibration(p: LmmParams, count: number, seed: number): Calibration {
  const rng = new SeededRng(seed);
  const slopes = p.slopeSd > 0;
  const naive: number[] = [];
  const correct: number[] = [];
  const intercept = slopes ? ([] as number[]) : undefined;
  for (let i = 0; i < count; i++) {
    const stats = summarize(sampleLmm(p, rng));
    const ri = fitLmm(stats, 'ri');
    naive.push(naiveFit(stats).pValue);
    intercept?.push(ri.pValue);
    correct.push(
      slopes || p.modelMode === 'ris' ? fitLmm(stats, 'ris', ri.theta).pValue : ri.pValue,
    );
  }
  return { naive, correct, intercept };
}
