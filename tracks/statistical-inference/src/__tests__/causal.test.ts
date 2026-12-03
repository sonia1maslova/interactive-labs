import { expect, it } from 'vitest';
import { causal, simpson } from '../engine/causal';

it('observes fork, chain and collider conditioning on continuous Z', () => {
  const fork = causal('fork', 1);
  const chain = causal('chain', 1);
  const collider = causal('collider', 1);
  expect(fork.points.length).toBe(300);
  expect(fork.pooled[1]).toBeGreaterThan(0.35);
  expect(Math.abs(fork.adjusted[1])).toBeLessThan(0.12);
  expect(chain.pooled[1]).toBeGreaterThan(0.45);
  expect(Math.abs(chain.adjusted[1])).toBeLessThan(0.12);
  expect(Math.abs(collider.pooled[1])).toBeLessThan(0.12);
  expect(collider.adjusted[1]).toBeLessThan(-0.3);
  expect(causal('chain', 1.4).pooled[1]).toBeGreaterThan(causal('chain', 0.4).pooled[1]);
});
it('keeps reversal in every stratum throughout the supported offsets', () => {
  for (let k = 5; k <= 40; k++) {
    const result = simpson(k / 10);
    expect(result.points.length).toBe(240);
    expect(result.pooled[1]).toBeGreaterThan(0.5);
    expect(result.adjusted[1]).toBeLessThan(-0.35);
    expect(Math.max(...result.strata.map((s) => s.within))).toBeLessThan(-0.45);
  }
});
