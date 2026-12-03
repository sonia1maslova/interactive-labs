import { describe, expect, it } from 'vitest';
import {
  dot,
  eye,
  type Matrix,
  matrix,
  matrixExp2,
  mul,
  norm,
  project,
  reconstruct,
  svd,
  symmetricEigen,
  transpose,
} from '../engine/linalg';

const error = (a: Matrix, b: Matrix) => norm(a.flatMap((r, i) => r.map((v, j) => v - b[i][j])));
const scale = (a: Matrix, s: number) => a.map((row) => row.map((v) => v * s));
function taylor16(a: Matrix, t: number) {
  const b = scale(a, t / 16);
  const sum = eye(2);
  let term = eye(2);
  for (let k = 1; k <= 16; k++) {
    term = scale(mul(term, b), 1 / k);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        sum[i][j] += term[i][j];
      }
    }
  }
  let result = sum;
  for (let i = 0; i < 4; i++) {
    result = mul(result, result);
  }
  return result;
}
describe('thin SVD', () => {
  const tall = matrix(9, 5, (i, j) => Math.sin(i * j + 0.3 * i + j) + Number(i === j));
  for (const [name, a] of Object.entries({
    tall,
    wide: transpose(tall),
    square: [
      [1, 3],
      [2, 4],
    ],
    dependent: [
      [1, 2, 3],
      [2, 4, 6],
      [3, 6, 9],
    ],
    zero: matrix(3, 4, () => 0),
    column: [[3], [4], [0]],
    row: [[0, -2, 0.8]],
    repeated: eye(4),
  })) {
    it(name, () => {
      const result = svd(a);
      const k = Math.min(a.length, a[0].length);
      expect(error(reconstruct(result), a)).toBeLessThan(1e-10);
      for (const factor of [result.U, result.V]) {
        expect(error(mul(transpose(factor), factor), eye(k))).toBeLessThan(1e-10);
      }
      expect(result.S).toEqual(result.S.slice().sort((x, y) => y - x));
    });
  }
});
it('Jacobi eigenvectors satisfy the symmetric eigenproblem', () => {
  const a = [
    [2, 1, 3],
    [1, -1, 4],
    [3, 4, 1],
  ];
  const { values, vectors } = symmetricEigen(a);
  expect(
    error(
      mul(a, vectors),
      vectors.map((row) => row.map((x, i) => x * values[i])),
    ),
  ).toBeLessThan(1e-12);
});
for (const [type, a] of Object.entries({
  real: [
    [-0.8, 0.4],
    [0.3, 0.5],
  ],
  jordan: [
    [-0.5, 1],
    [0, -0.5],
  ],
  spiral: [
    [-0.3, -1.7],
    [1.7, -0.3],
  ],
  nearJordan: [
    [1, 1],
    [1e-16, 1],
  ],
})) {
  it(`exponential ${type}`, () => {
    for (const t of [-0.7, 0, 0.31, 1.25]) {
      expect(error(matrixExp2(a, t), taylor16(a, t))).toBeLessThan(1e-13);
    }
  });
}
it('least-squares residual is perpendicular to each design column', () => {
  const A = [
    [1, -2],
    [1, 0],
    [1, 1],
    [1, 3],
  ];
  const { residual } = project(A, [3, 0, 2, 4]);
  for (const col of transpose(A)) {
    expect(Math.abs(dot(col, residual))).toBeLessThan(1e-12);
  }
});
