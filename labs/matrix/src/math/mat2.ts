import { lerp, smootherstep } from './easing';
// Row-major matrices act on column vectors.
export type Vec2 = [number, number];
export type Mat2 = [number, number, number, number];
export const I2: Mat2 = [1, 0, 0, 1];
export const add = (a: Vec2, b: Vec2): Vec2 => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];
export const scale = (a: Vec2, k: number): Vec2 => [a[0] * k, a[1] * k];
export const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];
export const perp = (a: Vec2): Vec2 => [-a[1], a[0]];
export const unit = (a: Vec2): Vec2 => {
  const n = Math.hypot(...a);
  return n ? [a[0] / n, a[1] / n] : [0, 0];
};
export const col = (A: Mat2, i: number): Vec2 => [A[i], A[i + 2]];
export const fromCols = (a: Vec2, b: Vec2): Mat2 => [a[0], b[0], a[1], b[1]];
export const apply2 = ([a, b, c, d]: Mat2, [x, y]: Vec2): Vec2 => [a * x + b * y, c * x + d * y];
export const mul2 = (A: Mat2, B: Mat2): Mat2 =>
  fromCols(apply2(A, col(B, 0)), apply2(A, col(B, 1)));
export const transpose2 = ([a, b, c, d]: Mat2): Mat2 => [a, c, b, d];
export const rotation = (angle: number): Mat2 => [
  Math.cos(angle),
  -Math.sin(angle),
  Math.sin(angle),
  Math.cos(angle),
];
// Dekker's split recovers the rounding error of a binary64 product.
function productError(a: number, b: number, product: number) {
  const sa = 134217729 * a;
  const sb = 134217729 * b;
  const ah = sa - (sa - a);
  const bh = sb - (sb - b);
  const al = a - ah;
  const bl = b - bh;
  return ah * bh - product + ah * bl + al * bh + al * bl;
}
export function det2([a, b, c, d]: Mat2) {
  const p = a * d;
  const q = b * c;
  const difference = p - q;
  if (
    !p ||
    !q ||
    !Number.isFinite(difference) ||
    Math.abs(difference) > Math.max(Math.abs(p), Math.abs(q)) * 0.01
  ) {
    return difference;
  }
  return difference + (productError(a, d, p) - productError(b, c, q));
}
export const trace2 = (A: Mat2) => A[0] + A[3];
export const frobeniusNorm2 = (A: Mat2) => Math.hypot(...A);
export function rank2(A: Mat2) {
  const m = Math.max(...A.map(Math.abs));
  if (!m) {
    return 0;
  }
  return Math.abs(det2(A.map((x) => x / m) as Mat2)) > 8 * Number.EPSILON ? 2 : 1;
}
export function columnSpace2(A: Mat2): Vec2[] {
  const a = col(A, 0);
  const b = col(A, 1);
  switch (rank2(A)) {
    case 0:
      return [];
    case 1:
      return [unit(Math.hypot(...a) >= Math.hypot(...b) ? a : b)];
    default:
      return [unit(a), unit(b)];
  }
}
export function nullSpace2(A: Mat2): Vec2[] {
  switch (rank2(A)) {
    case 2:
      return [];
    case 1:
      return [perp(columnSpace2(transpose2(A))[0])];
    default:
      return [
        [1, 0],
        [0, 1],
      ];
  }
}
export const mix2 = (A: Mat2, B: Mat2, t: number) => A.map((x, i) => lerp(x, B[i], t)) as Mat2;
export const transformAt = (A: Mat2, t: number) => mix2(I2, A, smootherstep(t));
