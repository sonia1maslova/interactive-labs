export type Matrix = number[][];
export type Vec2 = [number, number];
export type Mat2 = [Vec2, Vec2];
export const matrix = (m: number, n: number, f: (i: number, j: number) => number): Matrix =>
  Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j)));
export const eye = (n: number) => matrix(n, n, (i, j) => Number(i === j));
export const transpose = (a: Matrix) => matrix(a[0].length, a.length, (i, j) => a[j][i]);
export const dot = (x: number[], y: number[]) => x.reduce((s, v, i) => s + v * y[i], 0);
export const norm = (x: number[]) => Math.sqrt(dot(x, x));
export const mul = (a: Matrix, b: Matrix) => {
  const cols = transpose(b);
  return a.map((row) => cols.map((col) => dot(row, col)));
};
export const mv = (a: Matrix, x: number[]) => a.map((row) => dot(row, x));
export const det2 = (a: Matrix) => a[0][0] * a[1][1] - a[0][1] * a[1][0];
export const apply2 = (a: Matrix, x: Vec2): Vec2 => [dot(a[0], x), dot(a[1], x)];
export const rotation = (theta: number): Mat2 => [
  [Math.cos(theta), -Math.sin(theta)],
  [Math.sin(theta), Math.cos(theta)],
];
/** The traceless part squares to delta times the identity. Its sign selects hyperbolic growth, oscillation, or the linear limit. */
export function matrixExp2(a: Matrix, t: number): Mat2 {
  const mu = (a[0][0] + a[1][1]) / 2;
  const b = (a[0][0] - a[1][1]) / 2;
  const delta = b * b + a[0][1] * a[1][0];
  const s = Math.sqrt(Math.abs(delta));
  const z = s * t;
  const scale = Math.exp(mu * t);
  let c = scale;
  let k = scale * t;
  if (delta > 0 && Math.abs(z) > 20) {
    const p = Math.exp((mu + s) * t);
    const q = Math.exp((mu - s) * t);
    c = (p + q) / 2;
    k = (p - q) / (2 * s);
  } else if (delta > 0) {
    c *= Math.cosh(z);
    k = (scale * Math.sinh(z)) / s;
  } else if (delta < 0) {
    c *= Math.cos(z);
    k = (scale * Math.sin(z)) / s;
  }
  return [
    [c + k * b, k * a[0][1]],
    [k * a[1][0], c - k * b],
  ];
}

function dimensions(a: Matrix) {
  if (
    !a.length ||
    !a[0].length ||
    a.some((row) => row.length !== a[0].length || row.some((x) => !Number.isFinite(x)))
  ) {
    throw RangeError('Expected a finite nonempty rectangular matrix');
  }
  return [a.length, a[0].length];
}
function jacobiRotation(a: number, b: number, off: number) {
  const tau = (b - a) / (2 * off);
  const t = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.hypot(1, tau));
  const c = 1 / Math.hypot(1, t);
  return { c, s: t * c, t };
}
function rotateColumns(a: Matrix, p: number, q: number, c: number, s: number) {
  for (const row of a) {
    const x = row[p];
    const y = row[q];
    row[p] = c * x - s * y;
    row[q] = s * x + c * y;
  }
}
export function symmetricEigen(input: Matrix) {
  const [n, m] = dimensions(input);
  if (n !== m) {
    throw RangeError('Expected a square symmetric matrix');
  }
  const a = input.map((row) => row.slice());
  const vectors = eye(n);
  const scale = Math.max(...a.map((row) => Math.max(...row.map(Math.abs))));
  const tol = 2 * Number.EPSILON * scale;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (Math.abs(a[i][j] - a[j][i]) > 8 * tol) {
        throw RangeError('Expected symmetric entries');
      }
    }
  }
  for (let sweep = 0; sweep < 100; sweep++) {
    let changed = false;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const off = a[p][q];
        if (Math.abs(off) <= tol) {
          continue;
        }
        changed = true;
        const { c, s, t } = jacobiRotation(a[p][p], a[q][q], off);
        for (let i = 0; i < n; i++) {
          if (i !== p && i !== q) {
            const x = a[i][p];
            const y = a[i][q];
            a[i][p] = a[p][i] = c * x - s * y;
            a[i][q] = a[q][i] = s * x + c * y;
          }
        }
        a[p][p] -= t * off;
        a[q][q] += t * off;
        a[p][q] = a[q][p] = 0;
        rotateColumns(vectors, p, q, c, s);
      }
    }
    if (!changed) {
      const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
      return {
        values: order.map((i) => a[i][i]),
        vectors: vectors.map((row) => order.map((i) => row[i])),
      };
    }
  }
  throw Error('Symmetric Jacobi iteration failed to converge');
}
export interface SVD {
  U: Matrix;
  S: number[];
  V: Matrix;
}
export function svd(a: Matrix): SVD {
  const [m, n] = dimensions(a);
  if (m < n) {
    const { U, S, V } = svd(transpose(a));
    return { U: V, S, V: U };
  }
  // One-sided Jacobi diagonalizes the Gram matrix implicitly. Keeping the
  // working columns avoids squaring the condition number in small singular values.
  const scale = Math.max(...a.map((row) => Math.max(...row.map(Math.abs)))) || 1;
  const b = a.map((row) => row.map((x) => x / scale));
  const v = eye(n);
  for (let sweep = 0; sweep < 100; sweep++) {
    let changed = false;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        let pp = 0;
        let qq = 0;
        let pq = 0;
        for (const row of b) {
          pp += row[p] ** 2;
          qq += row[q] ** 2;
          pq += row[p] * row[q];
        }
        if (Math.abs(pq) <= 4 * Number.EPSILON * Math.sqrt(pp) * Math.sqrt(qq)) {
          continue;
        }
        const { c, s } = jacobiRotation(pp, qq, pq);
        rotateColumns(b, p, q, c, s);
        rotateColumns(v, p, q, c, s);
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
    if (sweep === 99) {
      throw Error('One-sided Jacobi iteration failed to converge');
    }
  }
  const cols = transpose(b);
  const lengths = cols.map(norm);
  const order = lengths.map((_, i) => i).sort((i, j) => lengths[j] - lengths[i]);
  const S = order.map((i) => lengths[i] * scale);
  const basis: number[][] = [];
  for (const j of order) {
    if (lengths[j] > Number.EPSILON * Math.max(m, n) * lengths[order[0]]) {
      basis.push(cols[j].map((x) => x / lengths[j]));
      continue;
    }
    // Complete an orthonormal thin factor even when A is rank deficient.
    let best: number[] = [];
    let bestLength = -1;
    for (let k = 0; k < m; k++) {
      const x = Array.from({ length: m }, (_, i) => Number(k === i));
      for (let pass = 0; pass < 2; pass++) {
        for (const u of basis) {
          const f = dot(u, x);
          for (let i = 0; i < m; i++) {
            x[i] -= f * u[i];
          }
        }
      }
      const l = norm(x);
      if (l > bestLength) {
        best = x;
        bestLength = l;
      }
    }
    basis.push(best.map((x) => x / bestLength));
  }
  return { U: transpose(basis), S, V: v.map((row) => order.map((i) => row[i])) };
}
export function reconstruct({ U, S, V }: SVD, k = S.length): Matrix {
  return matrix(U.length, V.length, (i, j) => {
    let sum = 0;
    for (let r = 0; r < Math.min(k, S.length); r++) {
      sum += U[i][r] * S[r] * V[j][r];
    }
    return sum;
  });
}
export function project(a: Matrix, y: number[]) {
  const { U, S, V } = svd(a);
  const cutoff = S[0] * Number.EPSILON * Math.max(a.length, a[0].length);
  const scores = mv(transpose(U), y).map((x, i) => (S[i] > cutoff ? x / S[i] : 0));
  const coefficients = mv(V, scores);
  const fitted = mv(a, coefficients);
  return { coefficients, fitted, residual: y.map((x, i) => x - fitted[i]) };
}
export function lineProjection(y: Vec2, a: Vec2, t: number) {
  const foot = dot(a, y) / dot(a, a);
  const candidate: Vec2 = [t * a[0], t * a[1]];
  const residual: Vec2 = [y[0] - candidate[0], y[1] - candidate[1]];
  return { foot, candidate, residual, error: dot(residual, residual) };
}
