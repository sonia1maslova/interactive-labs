import { expect, it } from 'vitest';
import {
  betaPdf,
  crossEntropy,
  digamma,
  gammaPdf,
  jsDivergence,
  klDivergence,
  normalPdf,
  sampleGrid,
  shannonEntropy,
  simpson,
} from '../src/engine/quadrature';
import { SeededRng } from '../src/engine/rng';

it('normalizes three exact densities on Simpson grids', () => {
  for (const mass of [
    simpson(normalPdf, -12, 12),
    simpson((x) => betaPdf(x, 5, 6), 0, 1, 4000),
    simpson((x) => gammaPdf(x, 6, 2), 0, 30, 4000),
  ]) {
    expect(Math.abs(mass - 1)).toBeLessThan(1e-10);
  }
  expect(() => simpson(Math.sin, 0, 1, 7)).toThrow();
});
it('resolves digamma known values and recurrence', () => {
  const euler = 0.5772156649015329;
  for (const [x, v] of [
    [1, -euler],
    [2, 1 - euler],
    [0.5, -euler - 2 * Math.LN2],
  ]) {
    expect(Math.abs(digamma(x) - v)).toBeLessThan(1e-12);
  }
  for (const x of [0.3, 1.2, 25.5, 100]) {
    expect(Math.abs(digamma(x + 1) - digamma(x) - 1 / x)).toBeLessThan(1e-12);
  }
});
it('Gaussian entropy, KL, cross-entropy and JS agree in both units', () => {
  const p = sampleGrid(normalPdf, -12, 12);
  const q = sampleGrid((x) => normalPdf(x, 0.75, 1.3), -12, 12);
  const dx = 24 / 800;
  for (const unit of ['nats', 'bits'] as const) {
    const k = unit === 'bits' ? 1 / Math.LN2 : 1;
    const h = (k * Math.log(2 * Math.PI * Math.E)) / 2;
    const d = k * (Math.log(1.3) + (1 + 0.75 ** 2) / (2 * 1.3 ** 2) - 0.5);
    expect(Math.abs(shannonEntropy(p, dx, unit) - h)).toBeLessThan(1e-8);
    expect(Math.abs(klDivergence(p, q, dx, unit) - d)).toBeLessThan(1e-8);
    expect(Math.abs(crossEntropy(p, q, dx, unit) - h - d)).toBeLessThan(1e-8);
    expect(jsDivergence(p, p, dx, unit)).toBe(0);
    expect(jsDivergence(q, p, dx, unit)).toBeCloseTo(jsDivergence(p, q, dx, unit), 12);
  }
});
it('replays seeded Box–Muller streams and forks', () => {
  const a = new SeededRng(93);
  const b = new SeededRng(93);
  for (let i = 0; i < 11; i++) {
    expect(a.normal()).toBe(b.normal());
  }
  expect(a.fork().uniform()).toBe(b.fork().uniform());
});
