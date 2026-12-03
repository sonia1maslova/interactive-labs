import { clamp, lerp, smootherstep } from './easing';
import {
  add,
  apply2,
  col,
  dot,
  I2,
  type Mat2,
  mul2,
  rotation,
  scale,
  sub,
  transpose2,
  type Vec2,
} from './mat2';
export function mulberry32(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let z = Math.imul(state ^ (state >>> 15), 1 | state);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
export function statistics(points: Vec2[]) {
  if (points.length < 2) {
    throw new RangeError('样本协方差至少需要两个样本');
  }
  const mean = scale(points.reduce(add, [0, 0]), 1 / points.length);
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const p of points) {
    const [x, y] = sub(p, mean);
    xx += x * x;
    xy += x * y;
    yy += y * y;
  }
  const d = points.length - 1;
  const cov: Mat2 = [xx / d, xy / d, xy / d, yy / d];
  return { mean, cov };
}
export function principal([a, b, , d]: Mat2) {
  const angle = 0.5 * Math.atan2(2 * b, a - d);
  const Q = rotation(angle);
  const high = (a + d + Math.hypot(a - d, 2 * b)) / 2;
  const values: Vec2 = [Math.max(0, high), high ? Math.max(0, (a * d - b * b) / high) : 0];
  return { angle, Q, values };
}
export function whitening(cov: Mat2, kind: 'pca' | 'zca', t: number): Mat2 {
  if (t <= 0) {
    return I2;
  }
  const { Q, angle, values } = principal(cov);
  const u = clamp(t);
  const f = smootherstep(kind === 'pca' ? 2 * u - 1 : u);
  // The pseudoinverse leaves zero-variance directions at zero.
  const factors = values.map((x) => (x > 0 ? 1 / Math.sqrt(x) : 0));
  const D: Mat2 = [lerp(1, factors[0], f), 0, 0, lerp(1, factors[1], f)];
  if (kind === 'pca') {
    return mul2(D, rotation(-angle * smootherstep(2 * u)));
  }
  return mul2(Q, mul2(D, transpose2(Q)));
}
export function generateCloud(
  n = 150,
  seed = 71,
  sx = 1.4,
  sy = 0.8,
  rho = 0.68,
  angle = 0,
): Vec2[] {
  const random = mulberry32(seed);
  const raw: Vec2[] = Array.from({ length: n }, () => {
    const radius = Math.sqrt(-2 * Math.log(1 - random()));
    const phi = 2 * Math.PI * random();
    return [radius * Math.cos(phi), radius * Math.sin(phi)];
  });
  // Standardize the finite sample so that the sliders describe its actual covariance.
  const { mean, cov } = statistics(raw);
  const base = whitening(cov, 'zca', 1);
  const orient = rotation(angle);
  const yx = sx * sy * rho;
  const covTarget = mul2(orient, mul2([sx * sx, yx, yx, sy * sy], transpose2(orient)));
  // The unique symmetric square root prevents samples from spinning when a handle
  // re-expresses an unchanged covariance in its principal-axis coordinates.
  const { Q, values } = principal(covTarget);
  const shape = mul2(
    Q,
    mul2([Math.sqrt(values[0]), 0, 0, Math.sqrt(values[1])], mul2(transpose2(Q), base)),
  );
  return raw.map((p) => apply2(shape, sub(p, mean)));
}
export function pc1Projection(points: Vec2[]) {
  const { mean, cov } = statistics(points);
  const axis = col(principal(cov).Q, 0);
  const projected = points.map((p) => add(mean, scale(axis, dot(sub(p, mean), axis))));
  return {
    projected,
    sse: points.reduce((sum, p, i) => sum + Math.hypot(...sub(p, projected[i])) ** 2, 0),
  };
}
