import { describe, expect, it } from 'vitest';
import {
  apply2,
  columnSpace2,
  det2,
  I2,
  type Mat2,
  mul2,
  nullSpace2,
  rank2,
  rotation,
  transpose2,
} from '../mat2';
import { svd2, svdStepMatrix } from '../svd2';
import { near } from './checks';

const cases: Record<string, Mat2> = {
  regular: [2, 1, -0.4, 1.3],
  singular: [1, 2, 2, 4],
  zero: [0, 0, 0, 0],
  reflection: [0, 1, 1, 0],
  scalar: [-2, 0, 0, -2],
  rotation: rotation(1.2),
  ill: mul2(rotation(0.7), mul2([2, 0, 0, 1e-7], rotation(-0.2))),
};
it('retains the small singular value when both rounded determinant products coincide', () => {
  const h = 2 ** -27;
  const A: Mat2 = [1 + h, 1, 1, 1 - h];
  const { U, V, s } = svd2(A);
  near([(s[0] * s[1]) / (h * h)], [1]);
  near(mul2(U, mul2([s[0], 0, 0, s[1]], transpose2(V))), A);
  expect(det2(U)).toBeLessThan(0);
});
describe.each(Object.entries(cases))('%s', (name, A) => {
  it('ordered factors and all three stage boundaries', () => {
    const d = svd2(A);
    const [a, b] = d.s;
    const vt = transpose2(d.V);
    const S: Mat2 = [a, 0, 0, b];
    near(mul2(d.U, mul2(S, vt)), A);
    for (const q of [d.U, d.V]) {
      near(mul2(transpose2(q), q), I2);
    }
    expect(a).toBeGreaterThanOrEqual(b);
    expect(b).toBeGreaterThanOrEqual(0);
    expect(det2(d.V)).toBeCloseTo(1, 12);
    if (name === 'ill') {
      expect(a / b).toBeGreaterThan(1e5);
    }
    expect(svdStepMatrix(d, 0)).toEqual(I2);
    near(svdStepMatrix(d, 1 / 3), vt);
    near(svdStepMatrix(d, 2 / 3), mul2(S, vt));
    near(svdStepMatrix(d, 1), A);
    for (const t of [1 / 3, 2 / 3, 1]) {
      near(svdStepMatrix(d, t - 1e-7), svdStepMatrix(d, t), 1e-10);
    }
  });
  it('rank, column and null space dimensions', () => {
    const rank = name === 'zero' ? 0 : name === 'singular' ? 1 : 2;
    expect(rank2(A)).toBe(rank);
    expect(columnSpace2(A)).toHaveLength(rank);
    expect(nullSpace2(A)).toHaveLength(2 - rank);
    for (const x of nullSpace2(A)) {
      near(apply2(A, x), [0, 0]);
    }
  });
});
