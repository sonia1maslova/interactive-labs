import { expect, it } from 'vitest';
import { coordinates, jeffreysExperiment, type Transform } from '../src/engine/jeffreys';
import { simpson } from '../src/engine/quadrature';

it.each(Object.keys(coordinates) as Transform[])(
  '%s satisfies coordinate invariance and unit mass',
  (t) => {
    const a = jeffreysExperiment(t, 'jeffreys');
    const [lo, hi] = a.c.range;
    expect(a.klDiscrepancy).toBeLessThan(1e-7);
    expect(a.maxAbsDiff).toBeLessThan(1e-7);
    expect(Math.abs(simpson(a.pushed, lo, hi, 32000) - 1)).toBeLessThan(1e-7);
    expect(Math.abs(simpson(a.direct, lo, hi, 32000) - 1)).toBeLessThan(1e-7);
  },
);
it('arcsin density including endpoints is exactly 1/π', () => {
  const a = jeffreysExperiment('arcsin', 'jeffreys');
  for (let j = 0; j <= 200; j++) {
    expect(Math.abs(a.pushed((j * Math.PI) / 200) - 1 / Math.PI)).toBeLessThan(1e-10);
  }
});
it('flat logit exhibits both the directed and symmetric discrepancies', () => {
  const a = jeffreysExperiment('logit', 'flat');
  expect(a.klDiscrepancy).toBeGreaterThan(0.2);
  expect(a.symmetric).toBeGreaterThan(0.5);
  expect(a.klDiscrepancy).toBeCloseTo(0.229036, 5);
});
