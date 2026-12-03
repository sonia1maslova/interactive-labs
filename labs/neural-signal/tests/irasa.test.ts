import { expect, test } from 'vitest';
import { analyzeIrasa, irasaPresets } from '../src/engine/irasa';

test('IRASA fits the exponent of two purely aperiodic signals', () => {
  const d = analyzeIrasa({ ...irasaPresets.slope_tilt_trap, alphaAmp: 0 });
  expect(Math.abs(d.a.slope - 2.1)).toBeLessThan(0.25);
  expect(Math.abs(d.b.slope - 1.3)).toBeLessThan(0.25);
});
test('matched alpha peaks survive decomposition; slope tilt lifts raw gamma', () => {
  const d = analyzeIrasa(irasaPresets.slope_tilt_trap);
  for (const condition of [d.a, d.b]) {
    const peak = condition.osc.indexOf(Math.max(...condition.osc.slice(16, 25)), 16);
    expect(Math.abs(condition.freqs[peak] - 10)).toBeLessThanOrEqual(1);
  }
  expect(d.rawGammaChangePct).toBeGreaterThan(80);
  expect(Math.abs(d.oscGammaChangePct)).toBeLessThan(25);
  const a = d.a.bands[2];
  const b = d.b.bands[2];
  expect(d.oscGammaChangePct).toBeCloseTo((100 * (b.osc - a.osc)) / a.osc, 10);
  expect(d.residualDiffPctOfRaw).toBeCloseTo((100 * (b.osc - a.osc)) / a.raw, 10);
});
test('a genuine gamma oscillation remains visible in both conditions', () => {
  const d = analyzeIrasa(irasaPresets.true_gamma_plus_tilt);
  for (const c of [d.a, d.b]) {
    const band = c.osc.slice(60, 111);
    const peak = 60 + band.indexOf(Math.max(...band));
    expect(Math.abs(c.freqs[peak] - 42)).toBeLessThanOrEqual(1);
  }
});
