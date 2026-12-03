import { expect, it } from 'vitest';
import {
  klExperiment,
  mixture,
  mixturePdf,
  momentMatching,
  mutualInfo,
  nonlinearMarginal,
  reverseFit,
  scatter,
} from '../src/engine/entropy';
import { simpson } from '../src/engine/quadrature';

it('resolves moment matching and directed KL asymmetry on the prescribed domain', () => {
  for (const p of [mixture, { ...mixture, w: 0.65 }]) {
    const q = momentMatching(p);
    const m = simpson((x) => x * mixturePdf(x, p), -10, 10);
    expect(Math.abs(q.m - m)).toBeLessThan(1e-6);
    expect(
      Math.abs(q.s - Math.sqrt(simpson((x) => (x - m) ** 2 * mixturePdf(x, p), -10, 10))),
    ).toBeLessThan(1e-6);
  }
  const k = klExperiment(mixture, momentMatching());
  expect(Math.abs(k.forward - k.reverse)).toBeGreaterThan(0.5);
  expect(k.cross).toBeCloseTo(k.entropy + k.forward, 12);
});
it('multi-start reverse optimization selects a single target mode', () => {
  const q = reverseFit();
  const k = klExperiment(mixture, q);
  expect(Math.abs(q.m)).toBeGreaterThan(2.4);
  expect(q.s).toBeLessThan(0.85);
  expect(k.reverse).toBeLessThan(klExperiment(mixture, momentMatching()).reverse - 0.5);
});
it.each([-0.96, 0, 0.85])('linear channel at ρ=%s', (rho) => {
  const r = mutualInfo('linear', rho);
  expect(Math.abs(r.mi + 0.5 * Math.log(1 - rho ** 2))).toBeLessThan(1e-4);
  expect(Math.abs(r.mi - (r.hy - r.hyx))).toBeLessThan(1e-9);
});
it('nonlinear channel has normalized marginal, population r=0 and nonzero information', () => {
  const m = mutualInfo('u_shape', 0, 0.35, 'bits');
  expect(Math.abs(m.r)).toBeLessThan(0.15);
  expect(m.mi).toBeGreaterThan(0.4);
  expect(Math.abs(m.mi - (m.hy - m.hyx))).toBeLessThan(1e-9);
  expect(simpson((y) => nonlinearMarginal(y, 0.35), -3.15, 70, 2000)).toBeCloseTo(1, 8);
  expect(scatter('u_shape', 0, 0.35, 472)).toHaveLength(350);
  expect(mutualInfo('u_shape', 0, 0.15).hyx).toBeLessThan(0);
});
