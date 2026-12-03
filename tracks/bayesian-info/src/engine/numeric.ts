export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
export const mean = (values: number[]) => sum(values) / values.length;
export const dot = (a: number[], b: number[]) => a.reduce((v, x, i) => v + x * b[i], 0);
export const series = <T>(n: number, fn: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => fn(i));
export const logSumExp = (a: number[]) => {
  const peak = Math.max(...a);
  return peak + Math.log(sum(a.map((x) => Math.exp(x - peak))));
};
export const normalLog = (x: number, m: number, variance: number) =>
  -(Math.log(2 * Math.PI * variance) + (x - m) ** 2 / variance) / 2;

export function random(seed: number) {
  let state = seed >>> 0;
  function uniform() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296;
  }
  let spare: number | undefined;
  function normal(): number {
    if (spare !== undefined) {
      const z = spare;
      spare = undefined;
      return z;
    }
    const radius = Math.sqrt(-2 * Math.log(uniform()));
    const angle = 2 * Math.PI * uniform();
    spare = radius * Math.sin(angle);
    return radius * Math.cos(angle);
  }
  return { uniform, normal };
}

// Lower triangular L with A = L Lᵀ. No matrix inverse is needed for a solve.
export function cholesky(a: number[][]) {
  const l = a.map((row) => row.map(() => 0));
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j <= i; j++) {
      let v = a[i][j];
      for (let k = 0; k < j; k++) {
        v -= l[i][k] * l[j][k];
      }
      if (i === j && !(v > 0)) {
        throw Error('Matrix must be positive definite');
      }
      l[i][j] = i === j ? Math.sqrt(v) : v / l[j][j];
    }
  }
  return l;
}
export function forward(l: number[][], b: number[]) {
  const x = [...b];
  for (let i = 0; i < x.length; i++) {
    for (let k = 0; k < i; k++) {
      x[i] -= l[i][k] * x[k];
    }
    x[i] /= l[i][i];
  }
  return x;
}
export function solve(l: number[][], b: number[]) {
  const x = forward(l, b);
  for (let i = x.length - 1; i >= 0; i--) {
    for (let k = i + 1; k < x.length; k++) {
      x[i] -= l[k][i] * x[k];
    }
    x[i] /= l[i][i];
  }
  return x;
}
export function maximize(f: (x: number) => number, lo: number, hi: number) {
  const ratio = (Math.sqrt(5) - 1) / 2;
  let a = hi - ratio * (hi - lo);
  let b = lo + ratio * (hi - lo);
  let fa = f(a);
  let fb = f(b);
  for (let i = 0; i < 85; i++) {
    if (fa > fb) {
      hi = b;
      b = a;
      fb = fa;
      a = hi - ratio * (hi - lo);
      fa = f(a);
    } else {
      lo = a;
      a = b;
      fa = fb;
      b = lo + ratio * (hi - lo);
      fb = f(b);
    }
  }
  return (lo + hi) / 2;
}
