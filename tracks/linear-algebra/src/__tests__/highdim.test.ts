import { expect, it } from 'vitest';
import { prepareGeometry, shellFraction } from '../engine/highdim';

const stats = prepareGeometry();
it('exact shell volume, including endpoints', () => {
  for (const d of [2, 3, 50, 200, 400]) {
    for (const e of [0, 0.03, 0.1, 0.5, 1]) {
      expect(Math.abs(shellFraction(d, e) - (1 - (1 - e) ** d))).toBeLessThan(1e-14);
    }
  }
});
it('300 empirical angles concentrate around 90 degrees in 200 dimensions', () => {
  const s = stats(200);
  expect(s.histogram.reduce((a, b) => a + b)).toBe(300);
  expect(s.meanAbsCos).toBeLessThan(0.08);
  expect(s.angleSD).toBeLessThan(8);
});
it('maximum/minimum distance among all 3160 pairs concentrates', () => {
  expect(stats(200).distanceRatio).toBeLessThan(stats(3).distanceRatio);
  expect(stats(500).distanceRatio).toBeGreaterThan(1);
});
it('cached dimension sweep stays below 2 ms per lookup', () => {
  let slowest = 0;
  for (let d = 2; d <= 500; d++) {
    const start = performance.now();
    const sample = stats(d);
    slowest = Math.max(slowest, performance.now() - start);
    expect(sample.d).toBe(d);
  }
  expect(slowest).toBeLessThan(2);
});
