import { apply2, det2, type Mat2, sub, unit, type Vec2 } from './mat2';
export type EigenKind = 'real-distinct' | 'repeated-scalar' | 'repeated-defective' | 'complex';
export interface Eigen2 {
  kind: EigenKind;
  values: [Vec2, Vec2];
  vectors: Vec2[];
  complexVectors: [Vec2, Vec2][];
  discriminant: number;
}
export function eigen2(A: Mat2): Eigen2 {
  const [a, b, c, d] = A;
  const h = (a + d) / 2;
  const g = (a - d) / 2;
  // This discriminant retains small separations between large nearby eigenvalues.
  const delta = det2([g, -b, c, g]);
  const vector = (v: number): Vec2 =>
    unit(Math.hypot(b, v - a) > Math.hypot(v - d, c) ? [b, v - a] : [v - d, c]);
  if (delta < 0) {
    const im = Math.sqrt(-delta);
    const useB = Math.abs(b) >= Math.abs(c);
    const re: Vec2 = useB ? [b, h - a] : [h - d, c];
    const imaginary: Vec2 = useB ? [0, im] : [im, 0];
    const len = Math.hypot(...re, ...imaginary);
    const r: Vec2 = [re[0] / len, re[1] / len];
    const i: Vec2 = [imaginary[0] / len, imaginary[1] / len];
    return {
      kind: 'complex',
      values: [
        [h, im],
        [h, -im],
      ],
      vectors: [],
      complexVectors: [
        [r, i],
        [r, [-i[0], -i[1]]],
      ],
      discriminant: 4 * delta,
    };
  }
  let v1 = h;
  let v2 = h;
  if (delta > 0) {
    const root = Math.sqrt(delta);
    const far = h + (h >= 0 ? root : -root);
    const other = det2(A) / far;
    v1 = Math.max(far, other);
    v2 = Math.min(far, other);
  }
  const scalar = a === d && b === 0 && c === 0;
  return {
    kind: delta > 0 ? 'real-distinct' : scalar ? 'repeated-scalar' : 'repeated-defective',
    values: [
      [v1, 0],
      [v2, 0],
    ],
    vectors:
      delta > 0
        ? [vector(v1), vector(v2)]
        : scalar
          ? [
              [1, 0],
              [0, 1],
            ]
          : [vector(h)],
    complexVectors: [],
    discriminant: 4 * delta,
  };
}
export function orbit(A: Mat2, x: Vec2, steps = 8) {
  const path = [x];
  for (let k = 0; k < steps; k++) {
    path.push(apply2(A, path[k]));
  }
  return path;
}
export const field = (A: Mat2, x: Vec2) => sub(apply2(A, x), x);
