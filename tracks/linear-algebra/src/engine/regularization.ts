import { dot, norm, transpose, type Vec2 } from './linalg';
import { randomStream } from './samples';
export function design(rho: number) {
  if (rho < 0 || rho > 0.92) {
    throw RangeError('Expected correlation in [0, 0.92]');
  }
  const n = 80;
  const { normal } = randomStream(3017);
  const centered = () => {
    const v = Array.from({ length: n }, normal);
    const mean = v.reduce((s, x) => s + x) / n;
    return v.map((x) => x - mean);
  };
  const standardize = (v: number[]) => {
    const sd = norm(v) / Math.sqrt(n);
    return v.map((x) => x / sd);
  };
  const first = standardize(centered());
  const raw = centered();
  const slope = dot(first, raw) / n;
  const orth = standardize(raw.map((x, i) => x - slope * first[i]));
  const second = first.map((x, i) => rho * x + Math.sqrt(1 - rho * rho) * orth[i]);
  const noise = centered();
  const X = transpose([first, second]);
  const y = X.map(([a, b], i) => 1.1 * a + 0.35 * b + 0.035 * noise[i]);
  const G = [
    [dot(first, first) / n, dot(first, second) / n],
    [dot(first, second) / n, dot(second, second) / n],
  ];
  const z: Vec2 = [dot(first, y) / n, dot(second, y) / n];
  return { X, y, G, z };
}
export type Design = ReturnType<typeof design>;
export function ridge({ G, z }: Design, lambda: number): Vec2 {
  const a = G[0][0] + lambda;
  const b = G[0][1];
  const c = G[1][1] + lambda;
  const det = a * c - b * b;
  return [(c * z[0] - b * z[1]) / det, (a * z[1] - b * z[0]) / det];
}
/** Soft thresholding solves the one-coordinate KKT condition. The second update uses the new first coefficient. */
export function lasso({ G, z }: Design, lambda: number): Vec2 {
  let b1 = 0;
  let b2 = 0;
  const soft = (x: number) => Math.sign(x) * Math.max(0, Math.abs(x) - lambda) || 0;
  for (let i = 0; i < 10000; i++) {
    const next1 = soft(z[0] - G[0][1] * b2) / G[0][0];
    const next2 = soft(z[1] - G[1][0] * next1) / G[1][1];
    if (Math.max(Math.abs(next1 - b1), Math.abs(next2 - b2)) < 1e-14) {
      return [next1, next2];
    }
    b1 = next1;
    b2 = next2;
  }
  throw Error('Lasso coordinate descent failed to converge');
}
