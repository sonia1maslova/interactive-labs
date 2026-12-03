import { clamp, lerp, smootherstep } from './easing';
import {
  apply2,
  col,
  det2,
  fromCols,
  I2,
  type Mat2,
  mul2,
  perp,
  rotation,
  scale,
  transpose2,
  unit,
  type Vec2,
} from './mat2';
export interface Svd2 {
  A: Mat2;
  U: Mat2;
  V: Mat2;
  s: Vec2;
}
export function svd2(A: Mat2): Svd2 {
  const largest = Math.max(...A.map(Math.abs));
  if (!largest) {
    return { A, U: I2, V: I2, s: [0, 0] };
  }
  // Binary scaling preserves the original significands, including nearly parallel columns.
  const magnitude = 2 ** Math.min(1023, Math.floor(Math.log2(largest)));
  const B = A.map((n) => n / magnitude) as Mat2;
  const [a, b, c, d] = B;
  const angle = 0.5 * Math.atan2(2 * (a * b + c * d), (a - b) * (a + b) + (c - d) * (c + d));
  const V = rotation(angle);
  const image = apply2(B, col(V, 0));
  const s1 = Math.hypot(...image);
  const first = unit(image);
  const determinant = det2(B);
  const U = fromCols(first, scale(perp(first), determinant < 0 ? -1 : 1));
  // Recover the small singular value from the product to avoid subtracting nearby eigenvalues.
  const s2 = Math.min(s1, Math.abs(determinant) / s1);
  return { A, U, V, s: [s1 * magnitude, s2 * magnitude] };
}
export function svdStepMatrix({ A, U, V, s: [a, b] }: Svd2, t: number): Mat2 {
  const u = clamp(t) * 3;
  if (u === 0) {
    return I2;
  }
  if (u === 3) {
    return A;
  }
  const vt = transpose2(V);
  if (u <= 1) {
    return rotation(-Math.atan2(V[2], V[0]) * smootherstep(u));
  }
  if (u <= 2) {
    const f = smootherstep(u - 1);
    return mul2([lerp(1, a, f), 0, 0, lerp(1, b, f)], vt);
  }
  const f = smootherstep(u - 2);
  const flip = det2(U) < 0 ? Math.cos(Math.PI * f) : 1;
  return mul2(rotation(Math.atan2(U[2], U[0]) * f), mul2([a, 0, 0, b * flip], vt));
}
