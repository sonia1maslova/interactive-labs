import { expect, it } from 'vitest';
import { mm, project, qr, regress, transpose } from '../qrProjection';
import { near } from './checks';

const matrices = [
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 1],
    [1, 2],
    [1, 4],
    [1, -1],
  ],
  [
    [1, 2],
    [2, 4],
    [0, 0],
  ],
  [
    [0, 1, 0],
    [0, 2, 1],
  ],
  [
    [1, 1],
    [1, 1 + 1e-7],
    [1, 1 - 1e-7],
  ],
];
it.each(matrices.map((A) => ({ A })))('compact QR and projection $A', ({ A }) => {
  const { Q, R } = qr(A);
  const r = R.length;
  near(mm(Q, R).flat(), A.flat());
  near(
    mm(transpose(Q), Q).flat(),
    Array.from({ length: r * r }, (_, i) => +(i % (r + 1) === 0)),
  );
  R.forEach((row, i) => {
    expect(row[i]).toBeGreaterThanOrEqual(0);
    row.slice(0, i).forEach((x) => {
      expect(Math.abs(x)).toBeLessThan(1e-12);
    });
  });
  const { P, e, bHat } = project(
    A,
    A.map((_, i) => i + 0.25),
  );
  near(mm(P, P).flat(), P.flat());
  near(transpose(P).flat(), P.flat());
  near(
    mm(
      transpose(A),
      e.map((x) => [x]),
    ).flat(),
    Array(A[0].length).fill(0),
  );
  near(
    bHat.map((x, i) => x + e[i]),
    A.map((_, i) => i + 0.25),
  );
});
it('zero subspace and least squares with intercept', () => {
  near(project([[0], [0]], [1, 2]).bHat, [0, 0]);
  const f = regress([
    [0, 1],
    [1, 3],
    [2, 5],
    [3, 7],
  ]);
  near([f.intercept, f.slope, f.r2, f.rmse], [1, 2, 1, 0]);
  const c = regress([
    [2, 1],
    [2, 3],
  ]);
  near([c.slope, c.intercept], [0, 2]);
});
