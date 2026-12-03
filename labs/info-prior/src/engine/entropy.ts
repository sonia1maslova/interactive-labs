import {
  crossEntropy,
  jsDivergence,
  klDivergence,
  normalPdf,
  pointKL,
  sampleGrid,
  scale,
  shannonEntropy,
  simpson,
  type Unit,
} from './quadrature';
import { SeededRng } from './rng';

export interface Mixture {
  w: number;
  mu1: number;
  mu2: number;
  sd1: number;
  sd2: number;
}
export interface Fit {
  m: number;
  s: number;
}
export const mixture: Mixture = { w: 0.5, mu1: -2.6, mu2: 2.6, sd1: 0.65, sd2: 0.65 };
export const mixturePdf = (x: number, p: Mixture = mixture) =>
  p.w * normalPdf(x, p.mu1, p.sd1) + (1 - p.w) * normalPdf(x, p.mu2, p.sd2);
export function momentMatching(p: Mixture = mixture): Fit {
  const m = p.w * p.mu1 + (1 - p.w) * p.mu2;
  const s = Math.sqrt(
    p.w * (p.sd1 ** 2 + (p.mu1 - m) ** 2) + (1 - p.w) * (p.sd2 ** 2 + (p.mu2 - m) ** 2),
  );
  return { m, s };
}
export function reverseFit(p: Mixture = mixture): Fit {
  const target = sampleGrid((x) => mixturePdf(x, p), -10, 10);
  const objective = ({ m, s }: Fit) =>
    s < 0.35 || s > 3.8 || Math.abs(m) > 4
      ? Infinity
      : klDivergence(
          sampleGrid((x) => normalPdf(x, m, s), -10, 10),
          target,
          0.025,
        );
  const starts = [{ m: p.mu1, s: p.sd1 }, { m: p.mu2, s: p.sd2 }, momentMatching(p)];
  const candidates = starts.map((start) => {
    let best = start;
    let value = objective(best);
    let step = 0.3;
    while (step > 1e-5) {
      let improved = false;
      for (const [dm, ds] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const trial = { m: best.m + dm * step, s: best.s + ds * step };
        const score = objective(trial);
        if (score < value - 1e-13) {
          best = trial;
          value = score;
          improved = true;
        }
      }
      if (!improved) {
        step /= 2;
      }
    }
    return { fit: best, value };
  });
  return candidates.reduce((a, b) => (b.value < a.value - 1e-11 ? b : a)).fit;
}
export function klExperiment(p: Mixture, q: Fit, unit: Unit = 'nats') {
  const pg = sampleGrid((x) => mixturePdf(x, p), -10, 10);
  const qg = sampleGrid((x) => normalPdf(x, q.m, q.s), -10, 10);
  return {
    entropy: shannonEntropy(pg, 0.025, unit),
    cross: crossEntropy(pg, qg, 0.025, unit),
    forward: klDivergence(pg, qg, 0.025, unit),
    reverse: klDivergence(qg, pg, 0.025, unit),
    js: jsDivergence(pg, qg, 0.025, unit),
    forwardGrid: pg.map((v, i) => pointKL(v, qg[i]) * scale(unit)),
    reverseGrid: qg.map((v, i) => pointKL(v, pg[i]) * scale(unit)),
  };
}
export type Channel = 'linear' | 'u_shape';
export const noiseSD = (regime: Channel, rho: number, noise: number) =>
  regime === 'linear' ? Math.sqrt(1 - rho * rho) : noise;
export const conditionalMean = (regime: Channel, rho: number, x: number) =>
  regime === 'linear' ? rho * x : x * x;
export const normalEntropy = (sd: number) => 0.5 * Math.log(2 * Math.PI * Math.E * sd * sd);
export function nonlinearMarginal(y: number, noise: number) {
  // At fixed y integrate both symmetric x branches. Outside nine noise SDs
  // the conditional Gaussian tail is below double precision for this integral.
  const left = Math.sqrt(Math.max(0, y - 9 * noise));
  const right = Math.sqrt(Math.max(0, y + 9 * noise));
  return right <= left
    ? 0
    : 2 * simpson((x) => normalPdf(x) * normalPdf(y, x * x, noise), left, right, 96);
}
export function mutualInfo(regime: Channel, rho = 0.85, noise = 0.35, unit: Unit = 'nats') {
  const hx = normalEntropy(1);
  const hyx = normalEntropy(noiseSD(regime, rho, noise));
  const hy =
    regime === 'linear'
      ? hx
      : simpson(
          (y) => {
            const density = nonlinearMarginal(y, noise);
            return density > 0 ? -density * Math.log(density) : 0;
          },
          -9 * noise,
          81 + 9 * noise,
          3200,
        );
  const mi = hy - hyx;
  const k = scale(unit);
  // Cov(X, X² + ε) = E[X³] - E[X]E[X²] = 0 by symmetry.
  return {
    hx: hx * k,
    hy: hy * k,
    hyx: hyx * k,
    hxy: (hx - mi) * k,
    mi: mi * k,
    r: regime === 'linear' ? rho : 0,
  };
}
export function scatter(regime: Channel, rho: number, noise: number, seed: number, count = 350) {
  const rng = new SeededRng(seed);
  const sd = noiseSD(regime, rho, noise);
  return Array.from({ length: count }, () => {
    const x = rng.normal();
    return { x, y: conditionalMean(regime, rho, x) + sd * rng.normal() };
  });
}
