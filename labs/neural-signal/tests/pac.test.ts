import { expect, test } from 'vitest';
import { analyzePac, pacPresets } from '../src/engine/pac';
import { analyzeSplice, splicePresets } from '../src/engine/splice';

test('symmetric carrier has low, nonsignificant PAC', () => {
  const d = analyzePac({ ...pacPresets.asymmetry_trap, asymmetry: 0 });
  expect(d.mi).toBeLessThan(0.003);
  expect(d.pValue).toBeGreaterThan(0.1);
});
test.each([
  ['asymmetry_trap', 0.012, 3],
  ['true_pac', 0.02, 4],
] as const)('%s crosses exact block-shuffle gates', (id, mi, z) => {
  const d = analyzePac(pacPresets[id]);
  expect(d.mi).toBeGreaterThan(mi);
  expect(d.zScore).toBeGreaterThan(z);
  expect(d.pValue).toBeLessThanOrEqual(0.01);
  expect(d.surrogates.length).toBe(199);
  expect(d.pValue).toBe((1 + d.surrogates.filter((v) => v >= d.mi).length) / 200);
  expect(d.comod.length).toBe(8);
  expect(d.comod[0].length).toBe(6);
});
test('filtering independent trials suppresses high-frequency seam power', () => {
  const trap = analyzeSplice(splicePresets.seam_ringing);
  const fix = analyzeSplice({ ...splicePresets.seam_ringing, mode: 'trial_first' });
  expect(trap.ratio).toBeGreaterThan(3);
  expect(fix.ratio).toBeLessThan(1.5);
  expect(trap.seamPower).toBeGreaterThan(fix.seamPower);
  expect(trap.tfr.power[5]).toHaveLength(1024);
  for (const seam of [256, 512, 768]) {
    const gammaAtSeam = (d: typeof trap) =>
      d.tfr.power.slice(25 - 4, 55 - 4 + 1).reduce((s, row) => s + row[seam], 0);
    expect(gammaAtSeam(trap)).toBeGreaterThan(3 * gammaAtSeam(fix));
  }
});
