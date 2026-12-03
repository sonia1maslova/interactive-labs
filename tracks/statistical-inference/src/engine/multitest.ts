import { random, tail } from './math';
export const width = 32;
export const height = 16;
export const count = width * height;
const kernel = Array.from({ length: 11 }, (_, k) => Math.exp(-0.5 * ((k - 5) / 1.4) ** 2));
const norm = Math.sqrt(kernel.reduce((s, x) => s + x * x, 0));
function smooth(raw: ArrayLike<number>) {
  const pass = new Float64Array(count);
  const out = new Float64Array(count);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < kernel.length; k++) {
        pass[y * width + x] += (kernel[k] * raw[y * width + ((x + k - 5 + width) % width)]) / norm;
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < kernel.length; k++) {
        out[y * width + x] +=
          (kernel[k] * pass[((y + k - 5 + height) % height) * width + x]) / norm;
      }
    }
  }
  return out;
}
const neighbors = Array.from({ length: count }, (_, i) =>
  [i % width > 0 ? i - 1 : -1, i % width < width - 1 ? i + 1 : -1, i - width, i + width].filter(
    (j) => j >= 0 && j < count,
  ),
);
// Opposite signs never form a single cluster. Edges of the displayed patch
// are boundaries for inference, even though noise generation is stationary.
export function components(z: ArrayLike<number>, h: number) {
  const seen = new Uint8Array(count);
  const groups: number[][] = [];
  for (let i = 0; i < count; i++) {
    if (seen[i] || Math.abs(z[i]) < h) {
      continue;
    }
    const queue = [i];
    const sign = Math.sign(z[i]);
    seen[i] = 1;
    for (let k = 0; k < queue.length; k++) {
      for (const j of neighbors[queue[k]]) {
        if (!seen[j] && sign * z[j] >= h) {
          queue.push(j);
          seen[j] = 1;
        }
      }
    }
    groups.push(queue);
  }
  return groups;
}
export function tfce(z: ArrayLike<number>) {
  const out = new Float64Array(count);
  const dh = Math.max(...Array.from(z, Math.abs)) / 30;
  if (!dh) {
    return out;
  }
  for (let k = 0; k < 30; k++) {
    const h = (k + 0.5) * dh;
    for (const group of components(z, h)) {
      const score = Math.sqrt(group.length) * h * h * dh;
      for (const j of group) {
        out[j] += score;
      }
    }
  }
  return out;
}
// Step up to the largest qualifying rank, then reject every p-value at or below its cutoff.
export function bh(p: number[], q = 0.05) {
  const sorted = p.slice().sort((a, b) => a - b);
  let limit = -1;
  sorted.forEach((v, i) => {
    if (v <= (q * (i + 1)) / p.length) {
      limit = v;
    }
  });
  return p.map((v) => v <= limit);
}
function white(seed: number) {
  const rng = random(seed);
  return Array.from({ length: count }, () => rng.normal());
}
export function patch(seed = 129) {
  const raw = white(seed);
  const noise = smooth(raw);
  const truth: number[] = [];
  const z = Array.from(noise, (v, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    const a = Math.hypot(x - 7, y - 6);
    const b = Math.hypot(x - 23, y - 8);
    let label = 0;
    let signal = 0;
    if (a <= 3.5) {
      label = 1;
      signal = 4.6 * Math.exp(-0.5 * (a / 1.4) ** 2);
    } else if (b <= 5.3) {
      label = 2;
      signal = 3.1 * Math.exp(-0.5 * (b / 3.4) ** 4);
    }
    truth.push(label);
    return v + signal;
  });
  return { z, truth, raw };
}
// Smooth each shuffled field like the observed field to retain spatial dependence in the maxima.
function nullBank(raw: number[]) {
  const rng = random(202603);
  const fields: Float64Array[] = [];
  const maxima: number[] = [];
  for (let i = 0; i < 200; i++) {
    const perm = raw.slice();
    for (let j = count - 1; j > 0; j--) {
      const k = Math.floor(rng.uniform() * (j + 1));
      [perm[k], perm[j]] = [perm[j], perm[k]];
    }
    const z = smooth(perm);
    fields.push(z);
    maxima.push(Math.max(...tfce(z)));
  }
  return { fields, tfceCut: cutoff(maxima) };
}
// Strictly exceeding order statistic 191 out of 200 gives a plus-one
// permutation p <= .05, including ties conservatively.
const cutoff = (values: number[]) => values.sort((a, b) => a - b)[190];
export function calibrate(seed = 129) {
  const { z, truth, raw } = patch(seed);
  const bank = nullBank(raw);
  const scores = tfce(z);
  const p = z.map((v) => 2 * tail(Math.abs(v)));
  const fixed = [p.map((v) => v < 0.05), p.map((v) => v < 0.05 / count), bh(p)];
  const enhanced = Array.from(scores, (v) => v > bank.tfceCut);
  const cache = new Map<number, number>();
  function maps(u: number) {
    if (!cache.has(u)) {
      cache.set(
        u,
        cutoff(bank.fields.map((f) => Math.max(0, ...components(f, u).map((g) => g.length)))),
      );
    }
    const clusterCut = cache.get(u)!;
    const cluster = Array<boolean>(count).fill(false);
    for (const g of components(z, u)) {
      if (g.length > clusterCut) {
        for (const i of g) {
          cluster[i] = true;
        }
      }
    }
    const methods = [...fixed, cluster, enhanced].map((mask) => {
      const indices = mask.flatMap((v, i) => (v ? [i] : []));
      const fp = indices.filter((i) => truth[i] === 0).length;
      return {
        mask,
        detected: indices.length,
        tp: indices.length - fp,
        fp,
        fdp: indices.length ? fp / indices.length : 0,
      };
    });
    return { methods, clusterCut };
  }
  return { z, truth, scores, tfceCut: bank.tfceCut, maps };
}
