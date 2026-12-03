import { expect, it } from 'vitest';
import { eigen2, field, orbit } from '../eigen2';
import { apply2, det2, type Mat2, trace2, type Vec2 } from '../mat2';
import { near } from './checks';

const cases: [Mat2, string][] = [
  [[2, 1, 0, -0.5], 'real-distinct'],
  [[1, 1, 0, 1], 'repeated-defective'],
  [[3, 0, 0, 3], 'repeated-scalar'],
  [[0, -1, 1, 0], 'complex'],
  [[0.8, -0.4, 0.7, 0.6], 'complex'],
  [[1, 1e-9, 0, 1], 'repeated-defective'],
  [[1, 0, 0, 1 + 1e-8], 'real-distinct'],
  [[3, 1, -1 + 2 ** -52, 1], 'real-distinct'],
  [[3, 1, -1 - 2 ** -52, 1], 'complex'],
];
it.each(cases)('roots and eigenspaces of %j', (A, kind) => {
  const d = eigen2(A);
  const [a, b] = d.values;
  expect(d.kind).toBe(kind);
  near(
    [a[0] + b[0], a[1] + b[1], a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    [trace2(A), 0, det2(A), 0],
  );
  expect(d.vectors.length).toBe(kind === 'complex' ? 0 : kind === 'repeated-defective' ? 1 : 2);
  d.vectors.forEach((v, i) => {
    near(
      apply2(A, v),
      v.map((x) => x * d.values[i][0]),
    );
    near([Math.hypot(...v)], [1]);
  });
  d.complexVectors.forEach(([re, im], i) => {
    const [r, s] = d.values[i];
    near(
      apply2(A, re),
      re.map((x, j) => r * x - s * im[j]),
    );
    near(
      apply2(A, im),
      re.map((x, j) => s * x + r * im[j]),
    );
  });
});
it('discrete iterates and displacement field', () => {
  const A: Mat2 = [0, -1, 1, 0];
  const x: Vec2 = [2, 0];
  near(orbit(A, x, 8)[8], x);
  near(field(A, x), [-2, 2]);
});
