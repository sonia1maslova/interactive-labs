export type Vector = ArrayLike<number>;
export type Matrix = ArrayLike<Vector>;
export const matrix = (n: number, m = n) => Array.from({ length: n }, () => new Float64Array(m));
export function dot(x: Vector, y: Vector) {
  let s = 0;
  for (let i = 0; i < x.length; i++) {
    s += x[i] * y[i];
  }
  return s;
}
export function sum(x: Vector) {
  let s = 0;
  for (let i = 0; i < x.length; i++) {
    s += x[i];
  }
  return s;
}
export function cholesky(a: Matrix, jitter = 0) {
  const n = a.length;
  const l = matrix(n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = a[i][j];
      for (let k = 0; k < j; k++) {
        s -= l[i][k] * l[j][k];
      }
      if (i === j) {
        if (!(s + jitter > 0)) {
          return null;
        }
        l[i][j] = Math.sqrt(s + jitter);
      } else {
        l[i][j] = s / l[j][j];
      }
    }
  }
  return l;
}
export function solveLower(l: Matrix, b: Vector) {
  const x = Float64Array.from(b);
  for (let i = 0; i < x.length; i++) {
    for (let j = 0; j < i; j++) {
      x[i] -= l[i][j] * x[j];
    }
    x[i] /= l[i][i];
  }
  return x;
}
export function solveUpperT(l: Matrix, b: Vector) {
  const x = Float64Array.from(b);
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = i + 1; j < x.length; j++) {
      x[i] -= l[j][i] * x[j];
    }
    x[i] /= l[i][i];
  }
  return x;
}
export function solveSPD(a: Matrix, b: Vector) {
  const l = cholesky(a);
  if (!l) {
    throw Error('Matrix is not positive definite');
  }
  return solveUpperT(l, solveLower(l, b));
}
export function jacobiEigen(input: Matrix, maxIter = 200, tol = 1e-12) {
  const n = input.length;
  const a = Array.from(input, (row) => Float64Array.from(row));
  const v = matrix(n);
  for (let i = 0; i < n; i++) {
    v[i][i] = 1;
  }
  for (let sweep = 0; sweep < maxIter; sweep++) {
    let changed = false;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const off = a[p][q];
        if (Math.abs(off) < tol / Math.max(1, n)) {
          continue;
        }
        changed = true;
        const tau = (a[q][q] - a[p][p]) / (2 * off);
        const t = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.hypot(1, tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        a[p][p] -= t * off;
        a[q][q] += t * off;
        a[p][q] = a[q][p] = 0;
        for (let k = 0; k < n; k++) {
          if (k !== p && k !== q) {
            const u = a[k][p];
            const w = a[k][q];
            a[k][p] = a[p][k] = c * u - s * w;
            a[k][q] = a[q][k] = s * u + c * w;
          }
          const u = v[k][p];
          const w = v[k][q];
          v[k][p] = c * u - s * w;
          v[k][q] = s * u + c * w;
        }
      }
    }
    if (!changed) {
      break;
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
  return {
    values: order.map((i) => a[i][i]),
    vectors: v.map((row) => Float64Array.from(order, (i) => row[i])),
  };
}
const lanczos = [
  676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
];
function lgamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
  }
  z--;
  let x = 0.99999999999980993;
  for (let i = 0; i < lanczos.length; i++) {
    x += lanczos[i] / (z + i + 1);
  }
  const t = z + 7.5;
  return 0.9189385332046727 + (z + 0.5) * Math.log(t) - t + Math.log(x);
}
function betaFraction(a: number, b: number, x: number) {
  const tiny = (v: number) => (Math.abs(v) < 1e-300 ? 1e-300 : v);
  let c = 1;
  let d = 1 / tiny(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; m <= 250; m++) {
    const m2 = 2 * m;
    let step = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 / tiny(1 + step * d);
    c = tiny(1 + step / c);
    h *= d * c;
    step = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 / tiny(1 + step * d);
    c = tiny(1 + step / c);
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 3e-14) {
      break;
    }
  }
  return h;
}
export function incompleteBeta(x: number, a: number, b: number) {
  if (x <= 0) {
    return 0;
  }
  if (x >= 1) {
    return 1;
  }
  const base = Math.exp(
    lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log1p(-x),
  );
  return x < (a + 1) / (a + b + 2)
    ? (base * betaFraction(a, b, x)) / a
    : 1 - (base * betaFraction(b, a, 1 - x)) / b;
}
export const studentTPValue = (t: number, df: number) =>
  incompleteBeta(df / (df + t * t), df / 2, 0.5);
export const fPValue = (f: number, d1: number, d2: number) =>
  incompleteBeta(d2 / (d2 + f * d1), d2 / 2, d1 / 2);
export function pearsonR(x: Vector, y: Vector) {
  const mx = sum(x) / x.length;
  const my = sum(y) / x.length;
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (let i = 0; i < x.length; i++) {
    const u = x[i] - mx;
    const v = y[i] - my;
    xx += u * u;
    xy += u * v;
    yy += v * v;
  }
  return Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
}
export function pearsonTest(x: Vector, y: Vector) {
  const r = pearsonR(x, y);
  const df = x.length - 2;
  const tStat = r * Math.sqrt(df / (1 - r * r));
  return { r, df, tStat, pValue: studentTPValue(tStat, df) };
}
export function ols(x: Matrix, y: Vector) {
  const n = y.length;
  const p = x[0].length;
  const a = matrix(p);
  const b = new Float64Array(p);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      b[j] += x[i][j] * y[i];
      for (let k = 0; k < p; k++) {
        a[j][k] += x[i][j] * x[i][k];
      }
    }
  }
  const beta = solveSPD(a, b);
  const df = n - p;
  const mean = sum(y) / n;
  let rss = 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    rss += (y[i] - dot(x[i], beta)) ** 2;
    total += (y[i] - mean) ** 2;
  }
  const se = beta.map((_, j) => {
    const unit = new Float64Array(p);
    unit[j] = 1;
    return Math.sqrt((solveSPD(a, unit)[j] * rss) / df);
  });
  const tStat = beta.map((v, j) => v / se[j]);
  const pValue = tStat.map((v) => studentTPValue(v, df));
  return { beta, se, tStat, df, pValue, rSquared: 1 - rss / total };
}
const roots = new Map<number, [Float64Array, Float64Array]>();
export function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  if (!n || n & (n - 1) || im.length !== n) {
    throw Error('FFT requires equal power-of-two arrays');
  }
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const x = re[i];
      const y = im[i];
      re[i] = re[j];
      im[i] = im[j];
      re[j] = x;
      im[j] = y;
    }
  }
  for (let len = 2; len <= n; len *= 2) {
    if (!roots.has(len)) {
      const cos = Float64Array.from({ length: len / 2 }, (_, k) =>
        Math.cos((-2 * Math.PI * k) / len),
      );
      const sin = Float64Array.from({ length: len / 2 }, (_, k) =>
        Math.sin((-2 * Math.PI * k) / len),
      );
      roots.set(len, [cos, sin]);
    }
    const [cos, sin] = roots.get(len)!;
    for (let i = 0; i < n; i += len) {
      for (let j = i; j < i + len / 2; j++) {
        const c = cos[j - i];
        const s = sin[j - i];
        const k = j + len / 2;
        const a = re[k] * c - im[k] * s;
        const b = re[k] * s + im[k] * c;
        re[k] = re[j] - a;
        im[k] = im[j] - b;
        re[j] += a;
        im[j] += b;
      }
    }
  }
}
export function ifft(re: Float64Array, im: Float64Array) {
  for (let i = 0; i < im.length; i++) {
    im[i] = -im[i];
  }
  fft(re, im);
  for (let i = 0; i < im.length; i++) {
    re[i] /= re.length;
    im[i] /= -im.length;
  }
}
