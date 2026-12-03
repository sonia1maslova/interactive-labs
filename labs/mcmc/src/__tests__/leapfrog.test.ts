import { expect, it } from 'vitest';
import { Welford } from '../engine/adaptation';
import { energy, leapfrogStep, type PhasePoint } from '../engine/leapfrog';
import { makeTarget } from '../engine/targets';
import type { Vec2 } from '../engine/types';

it.each(['rosenbrock', 'correlated_gaussian'] as const)('%s 连续 25 步时间反演', (id) => {
  const t = makeTarget(id);
  const q: Vec2 = [0.35, -0.21];
  const p: Vec2 = [0.4, 0.2];
  const metric: Vec2 = [0.7, 1.4];
  let state: PhasePoint = { q, p };
  for (let i = 0; i < 25; i++) {
    state = leapfrogStep(state.q, state.p, t.gradLogp, 0.035, metric);
  }
  state.p = [-state.p[0], -state.p[1]];
  for (let i = 0; i < 25; i++) {
    state = leapfrogStep(state.q, state.p, t.gradLogp, 0.035, metric);
  }
  expect(Math.hypot(state.q[0] - q[0], state.q[1] - q[1])).toBeLessThan(1e-10);
  expect(Math.hypot(state.p[0] + p[0], state.p[1] + p[1])).toBeLessThan(1e-10);
});
it('固定积分时间下的全局能量误差按步长平方缩小', () => {
  const t = makeTarget('correlated_gaussian', { rho: 0 });
  const start: PhasePoint = { q: [0.2, -0.5], p: [1, 0.3] };
  const metric: Vec2 = [1, 1];
  const err = (h: number, L: number) => {
    let s = start;
    for (let i = 0; i < L; i++) {
      s = leapfrogStep(s.q, s.p, t.gradLogp, h, metric);
    }
    return Math.abs(energy(t, s, metric) - energy(t, start, metric));
  };
  const e = err(0.05, 40);
  expect(e).toBeLessThan(1e-3);
  expect(e / err(0.025, 80)).toBeCloseTo(4, 1);
});
it('质量适配按样本方差收缩到单位矩阵', () => {
  const w = new Welford();
  for (const q of [
    [1, 5],
    [3, 5],
    [5, 5],
  ] as Vec2[]) {
    w.add(q);
  }
  expect(w.metric()).toEqual([17 / 8, 5 / 8]);
});
