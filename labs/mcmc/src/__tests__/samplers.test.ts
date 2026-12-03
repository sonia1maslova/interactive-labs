import { expect, it } from 'vitest';
import { computeACF, computeESS, computeRankSplitRhat } from '../engine/diagnostics';
import { mean } from '../engine/mathUtils';
import { presets } from '../engine/presets';
import { Runner } from '../engine/runner';
import { isUTurn } from '../engine/samplers/nuts';
import type { Config, Vec2 } from '../engine/types';

const post = (r: Runner) => r.chains.flatMap((c) => c.records.filter((s) => !s.isWarmup));
it('点击重设链 1 只重启该链的状态、预热和随机流', () => {
  const config = { ...presets.regression, warmup: 40 };
  const start: Vec2 = [0.6, 1.1];
  const r = new Runner(config).run(90);
  const reference = new Runner(config).run(90);
  const fresh = new Runner(config, start);
  r.restartFirst(start);
  r.run(55);
  reference.run(55);
  fresh.run(55);
  expect(r.chains[0].records).toEqual(fresh.chains[0].records);
  expect(r.chains[1].records).toEqual(reference.chains[1].records);
  expect(r.chains[0].records.filter((s) => s.isWarmup)).toHaveLength(40);
});
it('相同种子逐点重现，分链独立，分批运行一致', () => {
  const a = new Runner(presets.funnel).run(20);
  const b = new Runner(presets.funnel).run(7).run(13);
  expect(a.chains.map((c) => c.records)).toEqual(b.chains.map((c) => c.records));
  expect(a.chains[0].records).not.toEqual(a.chains[1].records);
});
it.each(['rwmh', 'gibbs', 'hmc', 'nuts'] as const)('%s 恢复高斯均值、方差和相关系数', (sampler) => {
  const c: Config = {
    ...presets.canyon,
    rho: 0.7,
    sampler,
    epsilon: sampler === 'rwmh' ? 1 : 0.23,
    warmup: 500,
  };
  const draws = post(new Runner(c).run(5500)).map((s) => s.q);
  const m = [0, 1].map((a) => mean(draws.map((q) => q[a])));
  const v = [0, 1].map((a) => mean(draws.map((q) => (q[a] - m[a]) ** 2)));
  const cor = mean(draws.map((q) => (q[0] - m[0]) * (q[1] - m[1]))) / Math.sqrt(v[0] * v[1]);
  for (const x of m) {
    expect(Math.abs(x)).toBeLessThan(0.12);
  }
  for (const x of v) {
    expect(Math.abs(x - 1)).toBeLessThan(0.18);
  }
  expect(Math.abs(cor - 0.7)).toBeLessThan(0.1);
});
it('非单位质量矩阵改变 U 形掉头判定', () => {
  expect(isUTurn([0, 0], [1, -0.5], [1, 1], [1, 1], [0.2, 3])).toBe(true);
  expect(isUTurn([0, 0], [1, -0.5], [1, 1], [1, 1], [3, 0.2])).toBe(false);
  expect(isUTurn([0, 0], [1, 1], [1, 1], [-1, -1], [1, 2])).toBe(true);
});
it('NUTS 树提前终止，节点数与积分步数一致，适配后接受统计接近目标', () => {
  const c = { ...presets.funnel, target: 'correlated_gaussian' as const, rho: 0, warmup: 600 };
  const r = new Runner(c).run(2000);
  const draws = post(r);
  expect(Math.abs(mean(draws.map((d) => d.acceptProb)) - 0.8)).toBeLessThan(0.12);
  expect(
    draws.some(
      (d) =>
        (d.treeDepth ?? 8) < c.maxTreeDepth && d.geometry.kind === 'nuts' && d.geometry.uTurnPair,
    ),
  ).toBe(true);
  for (const d of draws.slice(0, 100)) {
    if (d.geometry.kind === 'nuts') {
      expect(d.geometry.forward.length + d.geometry.backward.length).toBe(d.leapfrogSteps);
    }
  }
  const e = r.chains.map((c) => c.epsilon);
  r.run(5);
  expect(r.chains.map((c) => c.epsilon)).toEqual(e);
});
it('步长 0.70 首屏产生真实预热后发散，降至 0.16 后消失', () => {
  const cfg = presets.explosion;
  expect(cfg.epsilon).toBe(0.7);
  expect(cfg.epsilon).toBeGreaterThan(2 * Math.sqrt(1 - cfg.rho));
  const draws = post(new Runner(cfg).run(cfg.initialBurst));
  expect(draws).toHaveLength(160);
  const div = draws.filter((s) => s.divergent);
  expect(div.length).toBeGreaterThan(0);
  for (const axis of [0, 1]) {
    const series = new Runner(cfg)
      .run(cfg.initialBurst)
      .chains.map((c) => c.records.slice(cfg.warmup).map((s) => s.q[axis]));
    expect(computeACF(series)).toHaveLength(31);
    expect(Number.isFinite(computeRankSplitRhat(series))).toBe(true);
    expect(computeESS(series).tailEss).toBeGreaterThan(0);
  }
  expect(
    div.every(
      (s) => s.divergentPoint && (s.energyError! > 1000 || !Number.isFinite(s.energyError)),
    ),
  ).toBe(true);
  expect(
    post(new Runner({ ...cfg, epsilon: 0.16 }).run(cfg.initialBurst)).filter((s) => s.divergent),
  ).toHaveLength(0);
});
it('漏斗首屏相同预算下 CP 有发散而 NCP 为零，NCP 恢复 v 尺度', () => {
  const c = presets.funnel;
  const cp = post(new Runner(c).run(c.initialBurst));
  const ncp = new Runner({ ...c, parameterization: 'ncp' }).run(c.initialBurst);
  expect(cp.filter((x) => x.divergent).length).toBeGreaterThan(0);
  expect(post(ncp).filter((x) => x.divergent)).toHaveLength(0);
  const v = post(ncp).map((x) => x.q[1]);
  const m = mean(v);
  expect(Math.abs(Math.sqrt(mean(v.map((x) => (x - m) ** 2))) - 2.5)).toBeLessThan(0.35);
});
it('NCP 切换显示空间保留完整采样历史及下一步随机流', () => {
  const config = { ...presets.funnel, parameterization: 'ncp' as const };
  const a = new Runner({ ...config }).run(190);
  const b = new Runner({ ...config }).run(190);
  a.setView('sampling');
  expect(a.chains[0].records.map((s) => s.displayQ)).toEqual(b.chains[0].records.map((s) => s.q));
  a.setView('original');
  a.run(1);
  b.run(1);
  expect(a.chains.map((c) => c.records)).toEqual(b.chains.map((c) => c.records));
});
