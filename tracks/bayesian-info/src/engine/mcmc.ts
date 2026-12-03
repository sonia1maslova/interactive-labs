import { mean, random, sum } from './numeric';
export type Point = [number, number];
export type Target = 'canyon' | 'banana';
const rho = 0.92;
const v = 1 - rho * rho;
export function logP(target: Target, [x, y]: Point) {
  if (target === 'canyon') {
    return -(x * x - 2 * rho * x * y + y * y) / (2 * v);
  }
  const error = y - 0.55 * (x * x - 1);
  return -0.5 * ((x / 1.15) ** 2 + (error / 0.34) ** 2);
}
export function gradLogP(target: Target, [x, y]: Point): Point {
  if (target === 'canyon') {
    return [-(x - rho * y) / v, -(y - rho * x) / v];
  }
  const error = (y - 0.55 * (x * x - 1)) / 0.34 ** 2;
  return [-x / 1.15 ** 2 + 1.1 * x * error, -error];
}
export interface Move {
  point: Point;
  proposal: Point;
  accepted: boolean;
  path: Point[];
}
export interface Chain {
  moves: Move[];
  acceptance: number;
  ess: number;
}
export function ess(xs: number[]) {
  const n = xs.length;
  if (n < 2) {
    return n;
  }
  const m = mean(xs);
  const centered = xs.map((v) => v - m);
  const v = sum(centered.map((x) => x * x)) / n;
  if (v === 0) {
    return 0;
  }
  function corr(lag: number) {
    let covariance = 0;
    for (let i = 0; i < n - lag; i++) {
      covariance += centered[i] * centered[i + lag];
    }
    return covariance / (n * v);
  }
  // Geyer's initial-positive sequence pairs lags (0,1), (2,3), …
  let total = 0;
  for (let lag = 0; lag + 1 < n; lag += 2) {
    const pair = corr(lag) + corr(lag + 1);
    if (pair <= 0) {
      break;
    }
    total += pair;
  }
  const time = 2 * total - 1;
  return time > 0 ? n / time : n;
}
function sample(target: Target, n: number, step: number, seed: number, leaps: number): Chain {
  const rng = random(seed);
  const moves: Move[] = [];
  let q: Point = [0, 0];
  let count = 0;
  for (let i = 0; i < n; i++) {
    const p: Point = [rng.normal(), rng.normal()];
    const initialK = (p[0] ** 2 + p[1] ** 2) / 2;
    let candidate: Point = [...q];
    let logRatio: number;
    const path: Point[] = [q];
    if (leaps) {
      let grad = gradLogP(target, candidate);
      // Symmetric half momentum steps make each leapfrog proposal reversible.
      for (let l = 0; l < leaps; l++) {
        p[0] += 0.5 * step * grad[0];
        p[1] += 0.5 * step * grad[1];
        candidate = [candidate[0] + step * p[0], candidate[1] + step * p[1]];
        path.push(candidate);
        grad = gradLogP(target, candidate);
        p[0] += 0.5 * step * grad[0];
        p[1] += 0.5 * step * grad[1];
      }
      logRatio = logP(target, candidate) - logP(target, q) + initialK - (p[0] ** 2 + p[1] ** 2) / 2;
    } else {
      candidate = [q[0] + step * p[0], q[1] + step * p[1]];
      path.push(candidate);
      logRatio = logP(target, candidate) - logP(target, q);
    }
    const accepted = Math.log(rng.uniform()) < logRatio;
    if (accepted) {
      q = candidate;
      count++;
    }
    moves.push({ point: q, proposal: candidate, accepted, path });
  }
  return { moves, acceptance: count / n, ess: ess(moves.map((s) => s.point[0])) };
}
export const runRWMH = (target: Target, n = 600, step = 0.85, seed = 702) =>
  sample(target, n, step, seed, 0);
export const runHMC = (target: Target, n = 600, step = 0.19, seed = 907) =>
  sample(target, n, step, seed, 12);
