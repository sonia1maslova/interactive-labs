import { expect, it } from 'vitest';
import {
  computeACF,
  computeEBFMI,
  computeESS,
  computeRankSplitRhat,
  computeSplitRhat,
  invNormCDF,
  rankNormalize,
  splitChains,
} from '../engine/diagnostics';
import { SeededRng } from '../engine/rng';

const rng = new SeededRng(37);
const iid = Array.from({ length: 4 }, () => Array.from({ length: 1200 }, () => rng.normal()));
it('并列秩与奇数长度链复现 ArviZ 0.21.0 的固定数值基准', () => {
  const rows = Array.from({ length: 3 }, (_, k) =>
    Array.from(
      { length: 43 },
      (_, i) =>
        Math.floor(((i * (k + 2) + Math.floor(i / 6)) % 17) / 2) + Math.floor(i / 12) * (k % 2),
    ),
  );
  expect(computeSplitRhat(rows)).toBeCloseTo(1.0473930376588243, 10);
  expect(computeRankSplitRhat(rows)).toBeCloseTo(1.054405211218199, 8);
  expect(computeESS(rows).bulkEss).toBeCloseTo(90.75054968855741, 6);
  expect(computeESS(rows).tailEss).toBeCloseTo(97.9414925373134, 8);
});
it('独立样本给出接近 1 的 R̂、接近样本总数的 ESS 和接近零的 ACF', () => {
  for (const val of [computeSplitRhat(iid), computeRankSplitRhat(iid)]) {
    expect(val).toBeGreaterThan(0.99);
    expect(val).toBeLessThan(1.02);
  }
  for (const val of [computeESS(iid).bulkEss, computeESS(iid).tailEss]) {
    expect(Math.abs(val! / 4800 - 1)).toBeLessThan(0.25);
  }
  expect(Math.abs(computeACF(iid)[1])).toBeLessThan(0.05);
  expect(computeACF(iid)).toHaveLength(31);
});
it('分离链的普通 Split-R̂ 大于 2，秩 R̂ 也检出失配', () => {
  const shifted = iid.map((c, i) => c.map((x) => x + (i % 2 === 0 ? -3 : 3)));
  expect(computeSplitRhat(shifted)).toBeGreaterThan(2);
  expect(computeRankSplitRhat(shifted)).toBeGreaterThan(1.5);
});
it('折叠秩诊断检出相同位置不同尺度', () =>
  expect(
    computeRankSplitRhat(iid.map((c, i) => c.map((x) => x * (i % 2 ? 20 : 1)))),
  ).toBeGreaterThan(1.2));
it('AR(1) 折损 ESS，滞后一阶自相关接近 0.95', () => {
  const ar = iid.map((c) => {
    let x = 0;
    return c.map((e) => (x = 0.95 * x + e));
  });
  expect(computeESS(ar).bulkEss).toBeLessThan(0.15 * 4800);
  expect(Math.abs(computeACF(ar)[1] - 0.95)).toBeLessThan(0.04);
});
it('独立能量 E-BFMI 约 2，慢随机游走低于 0.2，不跨链计算差分', () => {
  expect(Math.abs(computeEBFMI(iid)! - 2)).toBeLessThan(0.12);
  expect(
    computeEBFMI(
      iid.map((c) => {
        let x = 0;
        return c.map((v) => (x += v));
      }),
    ),
  ).toBeLessThan(0.2);
  expect(
    computeEBFMI([
      [0, 1, 2],
      [10, 11, 12],
    ]),
  ).toBe(1);
});
it('并列平均秩、奇数链拆分、正态分位数与短链边界', () => {
  const z = rankNormalize([
    [1, 2],
    [2, 4],
  ]);
  expect(z[0][1]).toBe(z[1][0]);
  expect(z[0][1]).toBe(0);
  expect(splitChains([[1, 2, 3, 4, 5]])).toEqual([
    [1, 2],
    [4, 5],
  ]);
  expect(invNormCDF(0.001)).toBeCloseTo(-3.090232306, 8);
  expect(invNormCDF(0.975)).toBeCloseTo(1.959963985, 8);
  expect(computeRankSplitRhat([[1, 2, 3, 4]])).toBeNull();
  expect(computeESS([[]]).bulkEss).toBeNull();
});
