import { expect, test } from 'vitest';
import { analyzeGranger, grangerPresets, timeReversedTest } from '../src/engine/granger';
import { SeededRng } from '../src/engine/rng';

test('independent observations do not reject either direction', () => {
  const rng = new SeededRng(192);
  const draw = () => Float64Array.from({ length: 512 }, () => rng.normal());
  const { forward } = timeReversedTest(draw(), draw(), 4);
  expect(forward.pXtoY).toBeGreaterThan(0.05);
  expect(forward.pYtoX).toBeGreaterThan(0.05);
});
test('a directed lag produces a reversal of net Granger flow', () => {
  const { forward, reversed } = analyzeGranger(grangerPresets.true_directed_flow);
  expect(forward.xToY).toBeGreaterThan(0.15);
  expect(forward.pXtoY).toBeLessThan(0.001);
  expect(forward.net).toBeGreaterThan(0.15);
  expect(reversed.net).toBeLessThan(-0.15);
});
test('a shared source and unequal noise preserve the spurious direction', () => {
  const { forward, reversed } = analyzeGranger(grangerPresets.common_source_trap);
  expect(forward.xToY).toBeGreaterThan(0.06);
  expect(forward.pXtoY).toBeLessThan(0.001);
  expect(forward.net).toBeGreaterThan(0);
  expect(reversed.net).toBeGreaterThan(0);
});
