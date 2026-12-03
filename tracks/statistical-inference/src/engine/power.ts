import { mean, pdf, random, tail } from './math';
export function theory(n: number, d: number) {
  const se = Math.sqrt(2 / n);
  const critical = 1.959963984540054 * se;
  const a = (critical - d) / se;
  const b = (critical + d) / se;
  const right = tail(a);
  const left = tail(b);
  // Both errors condition on significance. The wrong-sign tail gives Type S for d > 0.
  // Type M integrates |estimate| over both tails using the truncated normal first moment.
  const power = right + left;
  return {
    se,
    critical,
    power,
    typeS: left / power,
    typeM: (d * (right - left) + se * (pdf(a) + pdf(b))) / (d * power),
  };
}
export function studies(n: number, d: number, seed = 2026) {
  const exact = theory(n, d);
  const rng = random(seed);
  const points = Array.from({ length: 500 }, () => {
    const estimate = d + exact.se * rng.normal();
    return { estimate, p: 2 * tail(Math.abs(estimate) / exact.se) };
  });
  const winners = points.filter((v) => v.p < 0.05);
  return {
    exact,
    points,
    count: winners.length,
    power: winners.length / 500,
    typeM: winners.length ? mean(winners.map((v) => Math.abs(v.estimate))) / d : null,
    typeS: winners.length ? winners.filter((v) => v.estimate < 0).length / winners.length : null,
  };
}
