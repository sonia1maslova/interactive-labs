import { cholesky, dot, jacobiEigen, pearsonR, sum, type Vector } from './linalg';
import { SeededRng } from './rng';
import { range, resamplingP, type SpatialParams } from './types';

const N = 160;
const B = 120;
export type Point = [number, number, number];
export const points: Point[] = range(N).map((i) => {
  const z = 1 - (2 * (i + 0.5)) / N;
  const a = i * Math.PI * (3 - Math.sqrt(5));
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), r * Math.sin(a), z];
});
const distances = points.map((p, i) =>
  Float64Array.from(points, (q, j) =>
    i === j ? 0 : Math.acos(Math.max(-1, Math.min(1, dot(p, q)))),
  ),
);
export function quaternion(rng: SeededRng) {
  const u = rng.uniform();
  const a = 2 * Math.PI * rng.uniform();
  const b = 2 * Math.PI * rng.uniform();
  return [
    Math.sqrt(1 - u) * Math.sin(a),
    Math.sqrt(1 - u) * Math.cos(a),
    Math.sqrt(u) * Math.sin(b),
    Math.sqrt(u) * Math.cos(b),
  ];
}
export function rotation(q: number[]) {
  const [x, y, z, w] = q;
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
}
function spinMap(a: number[][]) {
  const index = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const p = points[i];
    const x = dot(a[0], p);
    const y = dot(a[1], p);
    const z = dot(a[2], p);
    let best = -Infinity;
    for (let j = 0; j < N; j++) {
      const u = points[j];
      const v = x * u[0] + y * u[1] + z * u[2];
      if (v > best) {
        best = v;
        index[i] = j;
      }
    }
  }
  return index;
}
function prepare() {
  const w = distances.map((row, i) =>
    row.map((d, j) => (i === j ? 0 : Math.exp((-d * d) / (2 * 0.35 ** 2)))),
  );
  const deg = w.map((row) => Math.sqrt(sum(row)));
  w.forEach((row, i) => {
    row.forEach((v, j) => {
      row[j] = v / (deg[i] * deg[j]);
    });
  });
  const means = w.map((row) => sum(row) / N);
  const total = sum(means) / N;
  const omega = w.map((row, i) => row.map((v, j) => v - means[i] - means[j] + total));
  const eig = jacobiEigen(omega);
  const basis = eig.values.map((_, k) => Float64Array.from(eig.vectors, (row) => row[k]));
  const rng = new SeededRng(0x519ba);
  const rotations = range(B).map(() => quaternion(rng));
  const spin = rotations.map((q) => spinMap(rotation(q)));
  const shuffle = range(B).map(() => Uint8Array.from(rng.shuffle(range(N))));
  const signs = range(B).map(() =>
    Int8Array.from({ length: N }, () => (rng.uniform() < 0.5 ? -1 : 1)),
  );
  // Nearest-neighbour chain exposes local patches in a 48-vertex submatrix.
  const chain = [0];
  const used = new Set(chain);
  while (chain.length < 48) {
    const last = distances[chain[chain.length - 1]];
    let next = -1;
    for (let i = 0; i < N; i++) {
      if (!used.has(i) && (next < 0 || last[i] < last[next])) {
        next = i;
      }
    }
    chain.push(next);
    used.add(next);
  }
  return {
    w,
    wSum: N * N * total,
    basis,
    values: eig.values,
    spin,
    shuffle,
    signs,
    rotations,
    chain,
  };
}
let spatialBasis: ReturnType<typeof prepare> | undefined;
export function basis() {
  spatialBasis ??= prepare();
  return spatialBasis;
}
function kernel(length: number) {
  const cov = distances.map((r, i) =>
    r.map((d, j) => Math.exp((-d * d) / (2 * length * length)) + (i === j ? 1e-5 : 0)),
  );
  const l = cholesky(cov);
  if (!l) {
    throw Error('空间协方差矩阵无法进行 Cholesky 分解');
  }
  const means = cov.map((r) => sum(r) / N);
  const grand = sum(means) / N;
  let trace = 0;
  let frob = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const v = cov[i][j] - means[i] - means[j] + grand;
      frob += v * v;
      if (i === j) {
        trace += v;
      }
    }
  }
  const indices = basis().chain;
  const fingerprint = indices.map((i) => Float64Array.from(indices, (j) => cov[i][j] / cov[i][i]));
  return { l, effective: 1 + (trace * trace) / frob, fingerprint };
}
const kernels = new Map<number, ReturnType<typeof kernel>>();
export function spatialKernel(length: number) {
  let k = kernels.get(length);
  if (!k) {
    k = kernel(length);
    kernels.set(length, k);
  }
  return k;
}
function standardize(v: Float64Array) {
  const mean = sum(v) / N;
  let ss = 0;
  for (let i = 0; i < N; i++) {
    v[i] -= mean;
    ss += v[i] * v[i];
  }
  const scale = Math.sqrt((N - 1) / ss);
  for (let i = 0; i < N; i++) {
    v[i] *= scale;
  }
  return v;
}
export function fields(p: SpatialParams, rng: SeededRng) {
  const k = spatialKernel(p.length);
  const a = new Float64Array(N);
  const b = new Float64Array(N);
  const x = new Float64Array(N);
  const y = new Float64Array(N);
  const independent = Math.sqrt(1 - p.rho ** 2);
  for (let i = 0; i < N; i++) {
    a[i] = rng.normal();
    b[i] = p.rho * a[i] + independent * rng.normal();
    const row = k.l[i];
    let s = 0;
    let t = 0;
    for (let j = 0; j <= i; j++) {
      s += row[j] * a[j];
      t += row[j] * b[j];
    }
    x[i] = s;
    y[i] = t;
  }
  return { x: standardize(x), y: standardize(y) };
}
export function moran(x: Vector) {
  const m = sum(x) / N;
  const c = Float64Array.from(x, (v) => v - m);
  const b = basis();
  let q = 0;
  for (let i = 0; i < N; i++) {
    q += c[i] * dot(b.w[i], c);
  }
  return (N * q) / (b.wSum * dot(c, c));
}
export function variogram(x: Vector) {
  const bins = new Float64Array(10);
  const counts = new Uint16Array(10);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < i; j++) {
      const k = Math.min(9, Math.floor((10 * distances[i][j]) / Math.PI));
      bins[k] += (x[i] - x[j]) ** 2;
      counts[k]++;
    }
  }
  return bins.map((v, i) => v / (2 * counts[i]));
}
export function spatialSurrogate(x: Vector, method: SpatialParams['method'], step: number) {
  const b = basis();
  const i = step % B;
  if (method !== 'msr') {
    return Float64Array.from(method === 'spin' ? b.spin[i] : b.shuffle[i], (j) => x[j]);
  }
  const ret = new Float64Array(N);
  const m = sum(x) / N;
  const c = Float64Array.from(x, (v) => v - m);
  ret.fill(m);
  b.basis.forEach((u, k) => {
    const v = dot(u, c) * b.signs[i][k];
    for (let j = 0; j < N; j++) {
      ret[j] += v * u[j];
    }
  });
  return ret;
}
export function spatialFrame(x: Float64Array, method: SpatialParams['method'], frame: number) {
  const step = Math.floor(frame);
  const t = frame - step;
  const b = basis();
  if (method === 'spin') {
    const rotation = frameRotation(step, t);
    return { field: Float64Array.from(spinMap(rotation), (i) => x[i]), rotation };
  }
  if (method === 'naive') {
    return { field: frame < 1 ? x : spatialSurrogate(x, method, step - 1), rotation: undefined };
  }
  // Advance one eigenmode at a time. Every intermediate sign vector preserves Moran's I.
  const count = Math.floor(t * N);
  const previous = step === 0 ? null : b.signs[(step - 1) % B];
  const next = b.signs[step % B];
  const field = new Float64Array(N);
  b.basis.forEach((u, k) => {
    const coeff = dot(x, u) * (k < count ? next[k] : (previous?.[k] ?? 1));
    for (let i = 0; i < N; i++) {
      field[i] += coeff * u[i];
    }
  });
  return { field, rotation: undefined };
}
function nulls(x: Float64Array, y: Float64Array, includeSpin: boolean, includeMsr: boolean) {
  const b = basis();
  const naive = new Float64Array(B);
  const spin = new Float64Array(B);
  const msr = new Float64Array(B);
  const co = includeMsr
    ? Float64Array.from(b.basis, (u) => dot(u, x) * dot(u, y))
    : new Float64Array(0);
  for (let k = 0; k < B; k++) {
    const perm = b.shuffle[k];
    const idx = b.spin[k];
    let shuffled = 0;
    let xy = 0;
    let sx = 0;
    let xx = 0;
    for (let j = 0; j < N; j++) {
      shuffled += x[perm[j]] * y[j];
    }
    naive[k] = shuffled / (N - 1);
    if (includeSpin) {
      for (let j = 0; j < N; j++) {
        const v = x[idx[j]];
        xy += v * y[j];
        sx += v;
        xx += v * v;
      }
      spin[k] = xy / Math.sqrt((N - 1) * (xx - (sx * sx) / N));
    }
    if (includeMsr) {
      msr[k] = dot(b.signs[k], co) / (N - 1);
    }
  }
  return { naive, spin, msr };
}
export function spatialSample(p: SpatialParams, seed: number) {
  const { x, y } = fields(p, new SeededRng(seed));
  const r = pearsonR(x, y);
  const surrogates = nulls(x, y, true, true);
  const ps = {
    naive: resamplingP(r, surrogates.naive),
    spin: resamplingP(r, surrogates.spin),
    msr: resamplingP(r, surrogates.msr),
  };
  return {
    x,
    y,
    r,
    ps,
    surrogates,
    moran: moran(x),
    variogram: variogram(x),
    ...spatialKernel(p.length),
  };
}
export function spatialCalibration(p: SpatialParams, count: number, seed: number, all = false) {
  const rng = new SeededRng(seed);
  const naive: number[] = [];
  const spin: number[] = [];
  const msr: number[] = [];
  for (let i = 0; i < count; i++) {
    const { x, y } = fields(p, rng);
    const r = dot(x, y) / (N - 1);
    const s = nulls(x, y, all || p.method !== 'msr', all || p.method === 'msr');
    naive.push(resamplingP(r, s.naive));
    if (all || p.method !== 'msr') {
      spin.push(resamplingP(r, s.spin));
    }
    if (all || p.method === 'msr') {
      msr.push(resamplingP(r, s.msr));
    }
  }
  return { naive, correct: p.method === 'msr' ? msr : spin, spin, msr };
}
export function frameRotation(index: number, t: number) {
  const q0 = index === 0 ? [0, 0, 0, 1] : basis().rotations[(index - 1) % B];
  const q1 = basis().rotations[index % B];
  const d = dot(q0, q1);
  const sign = d < 0 ? -1 : 1;
  const angle = Math.acos(Math.min(1, Math.abs(d)));
  const s = Math.sin(angle);
  if (s < 1e-10) {
    return rotation(q0);
  }
  const a = Math.sin((1 - t) * angle) / s;
  const b = (sign * Math.sin(t * angle)) / s;
  return rotation(q0.map((v, i) => a * v + b * q1[i]));
}
