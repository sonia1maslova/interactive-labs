import { randomStream } from './samples';
export function shellFraction(d: number, epsilon = 0.1) {
  if (!Number.isInteger(d) || d < 1 || epsilon < 0 || epsilon > 1) {
    throw RangeError('Invalid ball dimension or shell thickness');
  }
  return epsilon === 1 ? 1 : -Math.expm1(d * Math.log1p(-epsilon));
}
export interface DimensionStats {
  d: number;
  shell: number;
  histogram: Uint16Array;
  angleMean: number;
  angleSD: number;
  meanAbsCos: number;
  distanceRatio: number;
}
export function prepareGeometry() {
  const pairs = 300;
  const n = 80;
  const max = 500;
  const bins = 36;
  const { normal } = randomStream(7200);
  const { uniform } = randomStream(7280);
  const ua = new Float64Array(pairs);
  const va = new Float64Array(pairs);
  const uv = new Float64Array(pairs);
  const distances = new Float64Array((n * (n - 1)) / 2);
  const points = new Float64Array(n);
  const data: DimensionStats[] = [];
  // Prefix accumulators share coordinates across dimensions. Each interactive
  // frame subsequently reads one cached histogram and one pairwise extremum.
  for (let d = 1; d <= max; d++) {
    let sum = 0;
    let squares = 0;
    let absolute = 0;
    const histogram = new Uint16Array(bins);
    for (let i = 0; i < pairs; i++) {
      const u = normal();
      const v = normal();
      ua[i] += u * u;
      va[i] += v * v;
      uv[i] += u * v;
      const cosine = Math.max(-1, Math.min(1, uv[i] / Math.sqrt(ua[i] * va[i])));
      const angle = (Math.acos(cosine) * 180) / Math.PI;
      histogram[Math.min(bins - 1, Math.floor((angle / 180) * bins))]++;
      absolute += Math.abs(cosine);
      sum += angle;
      squares += angle * angle;
    }
    for (let i = 0; i < n; i++) {
      points[i] = 2 * uniform() - 1;
    }
    let min = Infinity;
    let maxDist = 0;
    let k = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++, k++) {
        distances[k] += (points[i] - points[j]) ** 2;
        min = Math.min(min, distances[k]);
        maxDist = Math.max(maxDist, distances[k]);
      }
    }
    const angleMean = sum / pairs;
    data[d] = {
      d,
      shell: shellFraction(d),
      histogram,
      angleMean,
      angleSD: Math.sqrt(Math.max(0, (squares - sum * angleMean) / (pairs - 1))),
      meanAbsCos: absolute / pairs,
      distanceRatio: Math.sqrt(maxDist / min),
    };
  }
  return (d: number) => {
    if (!Number.isInteger(d) || d < 2 || d > max) {
      throw RangeError('Expected integer dimension 2–500');
    }
    return data[d];
  };
}
