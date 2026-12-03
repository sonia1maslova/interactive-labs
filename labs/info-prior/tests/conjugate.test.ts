import { expect, it } from 'vitest';
import {
  advance,
  betaCDF,
  credibleInterval,
  type Distribution,
  density,
  exactKL,
  type Family,
  gammaCDF,
  initialRace,
  mean,
  observation,
  posterior,
  presetRace,
  reference,
  settings,
} from '../src/engine/conjugate';
import { simpson } from '../src/engine/quadrature';

it.each([
  ['beta', 6, 8, 4, 9, 0, 1],
  ['normal', 0.8, 0.9, -0.4, 1.3, -12, 12],
  ['gamma', 5, 2, 3, 1.7, 0, 36],
] as const)('%s KL matches independent density quadrature', (family, a, b, c, d, lo, hi) => {
  const p = { family, a, b };
  const q = { family, a: c, b: d };
  const kl = simpson(
    (x) => {
      const v = density(p, x);
      return v === 0 ? 0 : v * Math.log(v / density(q, x));
    },
    lo,
    hi,
    8000,
  );
  expect(Math.abs(exactKL(p, q) - kl)).toBeLessThan(1e-6);
});
it.each(['beta', 'normal', 'gamma'] as Family[])(
  '%s has finite proper reference and converging posterior means',
  (family) => {
    const config = settings[family];
    const ref = reference(family);
    const initial = initialRace(config);
    expect(initial.ref.cumulative).toBe(0);
    expect(Number.isFinite(initial.ref.entropy)).toBe(true);
    const diffs: number[] = [];
    let sum = 0;
    for (let n = 1; n <= 800; n++) {
      sum += observation(config, n);
      if ([20, 200, 800].includes(n)) {
        diffs.push(Math.abs(mean(posterior(config, n, sum)) - mean(posterior(ref, n, sum))));
      }
    }
    expect(diffs[2]).toBeLessThan(diffs[1]);
    expect(diffs[1]).toBeLessThan(diffs[0]);
    expect(diffs[1]).toBeLessThan(0.1);
    expect(diffs[2]).toBeLessThan(0.03);
  },
);
it('closed-form posterior updates agree with sufficient-statistic calculations', () => {
  expect(posterior(settings.beta, 10, 7)).toMatchObject({ a: 19, b: 31 });
  expect(posterior(settings.gamma, 10, 50)).toMatchObject({ a: 60, b: 15 });
  expect(posterior(settings.normal, 10, 2).a).toBeCloseTo(2 / 1.44 / (1 / 0.36 + 10 / 1.44), 12);
});
it('equal-tailed 95% interval uses both numerical quantiles', () => {
  for (const p of [
    reference('beta'),
    reference('gamma'),
    { family: 'beta', a: 53, b: 22 },
    { family: 'gamma', a: 39, b: 15 },
  ] as Distribution[]) {
    const cdf = p.family === 'beta' ? betaCDF : gammaCDF;
    const [l, h] = credibleInterval(p);
    expect(cdf(l, p.a, p.b)).toBeCloseTo(0.025, 9);
    expect(cdf(h, p.a, p.b)).toBeCloseTo(0.975, 9);
  }
  const interval = credibleInterval({ family: 'normal', a: 2, b: 3 });
  expect(interval[1]).toBeCloseTo(7.8798919536, 9);
});
it('extreme conflict gives more surprise and default spike is visible at step ten', () => {
  const race = presetRace(settings.normal);
  expect(race.n).toBe(14);
  expect(race.history[10].strong).toBeGreaterThan(race.history[9].strong);
  expect(advance(race, 1, true).strong.step).toBeGreaterThan(advance(race, 1).strong.step);
  expect(advance(race, 1, true).ref.step).toBeGreaterThan(advance(race, 1).ref.step);
});
