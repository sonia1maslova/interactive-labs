import { expect, it } from 'vitest';
import { calibration, compare, designEffect } from '../engine/lmm';
import { K, spatial } from '../engine/spatial';

it('recovers balanced variance components from the two error strata', () => {
  const result = compare([
    [0, 2],
    [2, 4],
    [6, 8],
    [8, 10],
  ]);
  expect(result.varU).toBeCloseTo(1);
  expect(result.varE).toBeCloseTo(2);
  expect(result.df).toBe(2);
  expect(result.seLMM).toBeCloseTo(Math.SQRT2);
  const boundary = compare([
    [0, 2],
    [0, 2],
    [1, 3],
    [1, 3],
  ]);
  expect(boundary.varU).toBe(0);
  expect(boundary.varE).toBeCloseTo(8 / 6);
  expect(boundary.seOLS).toBeCloseTo(boundary.seLMM);
});
it('accounts for intraclass dependence in repeated null experiments', () => {
  expect(designEffect(25, 0)).toBe(1);
  const result = calibration(25, 0.6);
  expect(result.deff).toBeCloseTo(1 + 24 * 0.6);
  expect(result.neff).toBeCloseTo(300 / 15.4);
  expect(result.ols.length).toBe(200);
  expect(result.fprOLS).toBeGreaterThan(0.35);
  expect(result.fprLMM).toBeGreaterThanOrEqual(0.01);
  expect(result.fprLMM).toBeLessThanOrEqual(0.12);
  for (const v of [calibration(25, 0).fprOLS, calibration(25, 0).fprLMM]) {
    expect(Math.abs(v - 0.05)).toBeLessThan(0.045);
  }
});
it('compares the plus-one shuffle test with the complete cyclic group', () => {
  const result = spatial(10);
  expect(result.naive.length).toBe(999);
  expect(result.spin.length).toBe(120);
  expect(result.sdSpin).toBeGreaterThan(2 * result.sdNaive);
  expect(Math.abs(result.observed)).toBeGreaterThan(0.35);
  expect(result.pSpin).toBeGreaterThan(0.05);
  expect(result.pNaive).toBeLessThanOrEqual(0.005);
  expect(result.pNaive).toBe(
    (1 + result.naive.filter((v) => Math.abs(v) >= Math.abs(result.observed)).length) / 1000,
  );
  expect(result.pSpin).toBe(
    result.spin.filter((v) => Math.abs(v) >= Math.abs(result.observed)).length / K,
  );
  const autocor = (shift: number) =>
    result.y.reduce((s, _, i) => s + result.y[(i + shift) % K] * result.y[(i + 1 + shift) % K], 0) /
    K;
  expect(autocor(47)).toBeCloseTo(autocor(0), 12);
});
