import { type Vec2 } from './mat2';
export type Matrix = number[][];
export const transpose = (a: Matrix): Matrix => (a[0] ?? []).map((_, j) => a.map((row) => row[j]));
export const inner = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);
export const mm = (a: Matrix, b: Matrix): Matrix => {
  const cols = transpose(b);
  return a.map((row) => cols.map((c) => inner(row, c)));
};
export function qr(A: Matrix) {
  const n = A[0]?.length ?? 0;
  if (A.some((row) => row.length !== n)) {
    throw new RangeError('矩阵每行必须等长');
  }
  const basis: Matrix = [];
  const R: Matrix = [];
  for (const [j, column] of transpose(A).entries()) {
    const v = [...column];
    // Reorthogonalization corrects loss of orthogonality for nearly dependent columns.
    for (let pass = 0; pass < 2; pass++) {
      basis.forEach((q, i) => {
        const r = inner(q, v);
        R[i][j] += r;
        for (let k = 0; k < v.length; k++) {
          v[k] -= r * q[k];
        }
      });
    }
    const length = Math.hypot(...v);
    if (length <= Number.EPSILON * Math.max(A.length, n) * Math.hypot(...column)) {
      continue;
    }
    basis.push(v.map((x) => x / length));
    const row = Array<number>(n).fill(0);
    row[j] = length;
    R.push(row);
  }
  const Q = A.map((_, i) => basis.map((q) => q[i]));
  return { Q, R };
}
export function project(A: Matrix, b: number[]) {
  if (A.length !== b.length) {
    throw new RangeError('向量与矩阵行数不一致');
  }
  const { Q } = qr(A);
  const P = Q.map((r) => Q.map((s) => inner(r, s)));
  const bHat = P.map((row) => inner(row, b));
  return { P, bHat, e: b.map((x, i) => x - bHat[i]) };
}
export function regress(points: Vec2[]) {
  if (!points.length) {
    throw new RangeError('至少需要一个数据点');
  }
  const n = points.length;
  const mx = points.reduce((s, p) => s + p[0], 0) / n;
  const my = points.reduce((s, p) => s + p[1], 0) / n;
  const xs = points.map((p) => p[0] - mx);
  const ys = points.map((p) => p[1] - my);
  const xx = inner(xs, xs);
  const slope = xx ? inner(xs, ys) / xx : 0;
  const intercept = my - slope * mx;
  const residuals = ys.map((y, i) => y - slope * xs[i]);
  const sse = inner(residuals, residuals);
  const total = inner(ys, ys);
  return {
    slope,
    intercept,
    residuals,
    sse,
    r2: total ? 1 - sse / total : 1,
    rmse: Math.sqrt(sse / n),
  };
}
