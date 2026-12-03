import { expect, it } from 'vitest';
import { bh, calibrate, components, count, tfce } from '../engine/multitest';

it('uses the largest passing rank, even when earlier ranks miss their own cutoffs', () => {
  const p = [0.018, 0.91, 0.021, 0.03, 0.8];
  expect(bh(p)).toEqual([true, false, true, true, false]);
});
it('uses four-neighbor same-sign clusters and integrates extent times height squared', () => {
  const z = new Float64Array(count);
  z[0] = 2;
  z[1] = 2;
  z[2] = -2;
  z[34] = 2;
  expect(components(z, 1).map((g) => g.length)).toEqual([2, 1, 1]);
  const v = tfce(z);
  expect(v[0]).toBeCloseTo((Math.SQRT2 * 8) / 3, 2);
  expect(v[2]).toBeCloseTo(8 / 3, 2);
});
it('compares five calibrated masks on the same illustrative realization', () => {
  const field = calibrate();
  const result = field.maps(2.3).methods;
  expect(result[0].fp).toBeGreaterThanOrEqual(25);
  expect(result[1].fp).toBe(0);
  expect(result[4].fp).toBe(0);
  expect(result[1].detected).toBeLessThanOrEqual(result[2].detected);
  expect(result[2].detected).toBeLessThanOrEqual(result[0].detected);
  const sorted = field.z
    .map((x, i) => ({ x: Math.abs(x), sig: result[2].mask[i] }))
    .sort((a, c) => c.x - a.x);
  expect(sorted.map((v) => +v.sig)).toEqual(sorted.map((v) => +v.sig).sort((a, c) => c - a));
  for (const blob of [1, 2]) {
    expect(field.truth.some((v, i) => v === blob && result[4].mask[i])).toBe(true);
  }
  expect(field.truth.some((v, i) => v === 2 && result[4].mask[i] && !result[1].mask[i])).toBe(true);
  expect(field.maps(3.8).methods[4]).toEqual(result[4]);
});
