import { invNormCDF, mean, quantileSorted } from './mathUtils';

export { invNormCDF };
export function rankNormalize(chains: number[][]) {
  const values = chains.flat().sort((a, b) => a - b);
  const z = new Map<number, number>();
  for (let i = 0; i < values.length; ) {
    let end = i + 1;
    while (end < values.length && values[end] === values[i]) {
      end++;
    }
    const rank = (i + 1 + end) / 2;
    z.set(values[i], invNormCDF((rank - 0.375) / (values.length + 0.25)));
    i = end;
  }
  return chains.map((xs) => xs.map((x) => z.get(x)!));
}
export function splitChains(chains: number[][]) {
  if (!chains.length) {
    return [];
  }
  const n = Math.min(...chains.map((c) => c.length));
  const h = Math.floor(n / 2);
  return h < 2 ? [] : chains.flatMap((c) => [c.slice(0, h), c.slice(n - h, n)]);
}
const sumSq = (xs: number[], m: number) => xs.reduce((s, x) => s + (x - m) ** 2, 0);
function moments(chains: number[][]) {
  const n = chains[0].length;
  const means = chains.map(mean);
  const grand = mean(means);
  const within = mean(chains.map((c, i) => sumSq(c, means[i]) / (n - 1)));
  const variance = (1 - 1 / n) * within + sumSq(means, grand) / (chains.length - 1);
  return { within, variance, means };
}
function rhat(split: number[][]) {
  if (split.length < 2) {
    return null;
  }
  const { within, variance } = moments(split);
  return variance > 0 ? Math.sqrt(variance / within) : null;
}
export function computeSplitRhat(chains: number[][]) {
  return chains.length < 2 ? null : rhat(splitChains(chains));
}
export function computeRankSplitRhat(chains: number[][]) {
  if (chains.length < 2) {
    return null;
  }
  const split = splitChains(chains);
  if (!split.length) {
    return null;
  }
  const median = quantileSorted(
    split.flat().sort((a, b) => a - b),
    0.5,
  );
  const bulk = rhat(rankNormalize(split));
  const tail = rhat(rankNormalize(split.map((c) => c.map((x) => Math.abs(x - median)))));
  return bulk === null ? tail : tail === null ? bulk : Math.max(bulk, tail);
}
// Radix-2 FFT of a zero-padded chain gives all non-circular autocovariances in O(N log N).
function fft(re: Float64Array, im: Float64Array, inverse: boolean) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) {
      j ^= bit;
    }
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let length = 2; length <= n; length *= 2) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / length;
    const wr = Math.cos(angle);
    const wi = Math.sin(angle);
    for (let i = 0; i < n; i += length) {
      let r = 1;
      let s = 0;
      for (let j = i; j < i + length / 2; j++) {
        const k = j + length / 2;
        const u = re[k] * r - im[k] * s;
        const v = re[k] * s + im[k] * r;
        re[k] = re[j] - u;
        im[k] = im[j] - v;
        re[j] += u;
        im[j] += v;
        const next = r * wr - s * wi;
        s = r * wi + s * wr;
        r = next;
      }
    }
  }
}
function autocov(xs: number[], m: number) {
  const size = 2 ** Math.ceil(Math.log2(2 * xs.length));
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  xs.forEach((x, i) => {
    re[i] = x - m;
  });
  fft(re, im, false);
  for (let i = 0; i < size; i++) {
    re[i] = re[i] ** 2 + im[i] ** 2;
    im[i] = 0;
  }
  fft(re, im, true);
  return re.subarray(0, xs.length).map((v) => v / (size * xs.length));
}
function effective(split: number[][]) {
  const n = split[0]?.length ?? 0;
  if (n < 2) {
    return null;
  }
  const N = n * split.length;
  const { within, variance, means } = moments(split);
  if (split.every((c) => c.every((x) => x === split[0][0]))) {
    return N;
  }
  const covs = split.map((c, i) => autocov(c, means[i]));
  const rho = (lag: number) => 1 - (within - mean(covs.map((c) => c[lag]))) / variance;
  // Geyer pairs (rho[0]+rho[1]), (rho[2]+rho[3]), ...; retain final positive even lag.
  let even = 1;
  let pair = 1 + rho(1);
  let previous = Infinity;
  let sum = 0;
  let t = 1;
  while (t < n - 3 && pair > 0) {
    previous = Math.min(pair, previous);
    sum += previous;
    even = rho(t + 1);
    pair = even + rho(t + 2);
    t += 2;
  }
  const extra = pair >= 0 ? even : Math.max(0, even);
  const tau = Math.max(1 / Math.log10(N), -1 + 2 * sum + extra);
  return N / tau;
}
export function computeESS(chains: number[][]) {
  const split = splitChains(chains);
  if (!split.length) {
    return { bulkEss: null, tailEss: null, tau: null };
  }
  const sorted = chains.flat().sort((a, b) => a - b);
  const bulkEss = effective(rankNormalize(split));
  const tail = [0.05, 0.95].map((p) => {
    const cut = quantileSorted(sorted, p);
    return effective(split.map((c) => c.map((x) => Number(x <= cut))));
  });
  const tailEss = tail[0] === null || tail[1] === null ? null : Math.min(tail[0], tail[1]);
  return {
    bulkEss,
    tailEss,
    tau: bulkEss === null ? null : (split.length * split[0].length) / bulkEss,
  };
}
export function computeACF(chains: number[][], maxLag = 30) {
  const rows = chains.filter((c) => c.length > 1);
  if (!rows.length) {
    return [];
  }
  const means = rows.map(mean);
  const den = rows.reduce((s, c, i) => s + sumSq(c, means[i]), 0);
  if (!den) {
    return [];
  }
  const lags = Math.min(maxLag, ...rows.map((c) => c.length - 1));
  return Array.from({ length: lags + 1 }, (_, lag) => {
    let num = 0;
    rows.forEach((c, i) => {
      for (let t = lag; t < c.length; t++) {
        num += (c[t] - means[i]) * (c[t - lag] - means[i]);
      }
    });
    return num / den;
  });
}
export function computeEBFMI(chains: number[][]) {
  const values: number[] = [];
  for (const c of chains) {
    if (c.length < 2) {
      continue;
    }
    const den = sumSq(c, mean(c));
    if (den > 0) {
      values.push(c.slice(1).reduce((s, x, i) => s + (x - c[i]) ** 2, 0) / den);
    }
  }
  return values.length ? mean(values) : null;
}
