import { mean, random, sd, ss } from './math';
export const K = 120;
function ring(sigma: number, seed: number) {
  const rng = random(seed);
  const raw = Array.from({ length: K }, () => rng.normal());
  const weights = raw.map((_, k) => Math.exp(-0.5 * (Math.min(k, K - k) / sigma) ** 2));
  const filtered = raw.map((_, i) => raw.reduce((s, x, k) => s + x * weights[(k - i + K) % K], 0));
  const center = mean(filtered);
  const norm = Math.sqrt(ss(filtered) / K);
  return filtered.map((x) => (x - center) / norm);
}
export function spatial(sigma: number, seed = 18) {
  const x = ring(sigma, seed);
  const y = ring(sigma, seed + 10531);
  const rng = random(seed + 909);
  // All cyclic shifts preserve neighboring values and include the observed alignment.
  const spin = x.map((_, k) => x.reduce((s, v, i) => s + v * y[(i + k) % K], 0) / K);
  const naive = Array.from({ length: 999 }, () => {
    const perm = y.slice();
    for (let j = K - 1; j > 0; j--) {
      const k = Math.floor(rng.uniform() * (j + 1));
      [perm[k], perm[j]] = [perm[j], perm[k]];
    }
    return x.reduce((s, v, i) => s + v * perm[i], 0) / K;
  });
  const observed = spin[0];
  const extreme = (v: number) => Math.abs(v) >= Math.abs(observed) - 1e-14;
  return {
    x,
    y,
    spin,
    naive,
    observed,
    pSpin: spin.filter(extreme).length / K,
    // The Phipson-Smyth correction counts the observed arrangement alongside the random shuffles.
    pNaive: (1 + naive.filter(extreme).length) / 1000,
    sdSpin: sd(spin),
    sdNaive: sd(naive),
  };
}
