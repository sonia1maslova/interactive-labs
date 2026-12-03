import { mean, random, ss, sum, tP } from './math';

const subjects = 12;
// Each trial shares its participant effect with the other m - 1 trials in the mean.
export function designEffect(m: number, icc: number) {
  return 1 + (m - 1) * icc;
}
export function nested(m: number, icc: number, seed: number) {
  const rng = random(seed);
  const groups: number[][] = [];
  for (let j = 0; j < subjects; j++) {
    const u = Math.sqrt(icc) * rng.normal();
    groups.push(Array.from({ length: m }, () => u + Math.sqrt(1 - icc) * rng.normal()));
  }
  return groups;
}
// Equal trials per participant, and a balanced between-person binary exposure.
// Orthogonal within- and between-person residual strata diagonalize REML.
export function compare(groups: number[][]) {
  const j = groups.length;
  const m = groups[0].length;
  const n = m * j;
  const averages = groups.map(mean);
  const first = mean(averages.slice(0, j / 2));
  const last = mean(averages.slice(j / 2));
  const slope = last - first;
  const within = sum(groups.map((g, i) => ss(g, averages[i])));
  const between = averages.reduce((s, x, i) => s + m * (x - (i < j / 2 ? first : last)) ** 2, 0);
  const pooled = (within + between) / (n - 2);
  const msW = within / (n - j);
  const msB = between / (j - 2);
  // On the zero-variance REML boundary both strata estimate the same residual variance.
  const varU = Math.max(0, (msB - msW) / m);
  const varE = varU > 0 ? msW : pooled;
  const seOLS = Math.sqrt((4 * pooled) / n);
  const seLMM = Math.sqrt((4 * (varU + varE / m)) / j);
  const df = varU > 0 ? j - 2 : n - 2;
  return {
    groups,
    averages,
    first,
    last,
    slope,
    varU,
    varE,
    df,
    seOLS,
    seLMM,
    pOLS: tP(slope / seOLS, n - 2),
    pLMM: tP(slope / seLMM, df),
  };
}
export function calibration(m: number, icc: number) {
  const ols: number[] = [];
  const lmm: number[] = [];
  for (let k = 0; k < 200; k++) {
    const f = compare(nested(m, icc, 2026 + k));
    ols.push(f.pOLS);
    lmm.push(f.pLMM);
  }
  const rate = (p: number[]) => p.filter((v) => v < 0.05).length / p.length;
  return {
    example: compare(nested(m, icc, 2026)),
    ols,
    lmm,
    fprOLS: rate(ols),
    fprLMM: rate(lmm),
    deff: designEffect(m, icc),
    neff: (subjects * m) / designEffect(m, icc),
  };
}
