import { lerp } from './easing';
export type Vec3 = [number, number, number];
export type Mat3 = [number, number, number, number, number, number, number, number, number];
export const I3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const apply3 = (a: Mat3, [x, y, z]: Vec3): Vec3 => [
  a[0] * x + a[1] * y + a[2] * z,
  a[3] * x + a[4] * y + a[5] * z,
  a[6] * x + a[7] * y + a[8] * z,
];
export const det3 = ([a, b, c, d, e, f, g, h, i]: Mat3) =>
  a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
export const mix3 = (a: Mat3, b: Mat3, t: number) => a.map((x, i) => lerp(x, b[i], t)) as Mat3;
export const unit3 = (v: Vec3): Vec3 => {
  const n = Math.hypot(...v);
  return n ? (v.map((x) => x / n) as Vec3) : [0, 0, 0];
};
export function spaces3(A: Mat3) {
  const rows = [A.slice(0, 3), A.slice(3, 6), A.slice(6)];
  const pivots: number[] = [];
  const tol = 12 * Number.EPSILON * Math.max(...A.map(Math.abs));
  for (let j = 0; j < 3; j++) {
    const r = pivots.length;
    let p = r;
    for (let i = r + 1; i < 3; i++) {
      if (Math.abs(rows[i][j]) > Math.abs(rows[p][j])) {
        p = i;
      }
    }
    if (Math.abs(rows[p][j]) <= tol) {
      continue;
    }
    [rows[r], rows[p]] = [rows[p], rows[r]];
    const pivot = rows[r][j];
    rows[r] = rows[r].map((x) => x / pivot);
    for (let i = 0; i < 3; i++) {
      if (i === r) {
        continue;
      }
      const f = rows[i][j];
      rows[i] = rows[i].map((x, k) => x - f * rows[r][k]);
    }
    pivots.push(j);
  }
  const kernel: Vec3[] = [];
  for (let j = 0; j < 3; j++) {
    if (!pivots.includes(j)) {
      const v: Vec3 = [0, 0, 0];
      v[j] = 1;
      pivots.forEach((p, i) => {
        v[p] = -rows[i][j];
      });
      kernel.push(unit3(v));
    }
  }
  return {
    columns: pivots.map((j) => unit3([A[j], A[j + 3], A[j + 6]])),
    kernel,
    rank: pivots.length,
  };
}
export const rank3 = (A: Mat3) => spaces3(A).rank;
export interface Camera {
  yaw: number;
  pitch: number;
  distance: number;
}
export function project3([x, y, z]: Vec3, { yaw, pitch, distance }: Camera): Vec3 {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const front = x * s + y * c;
  const depth = front * Math.cos(pitch) + z * Math.sin(pitch);
  const factor = distance / Math.max(0.25, distance - depth);
  return [
    (x * c - y * s) * factor,
    (z * Math.cos(pitch) - front * Math.sin(pitch)) * factor,
    depth,
  ];
}
