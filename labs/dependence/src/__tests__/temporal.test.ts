import { describe, expect, it } from 'vitest';
import { fft, pearsonR, sum } from '../engine/linalg';
import { presets } from '../engine/presets';
import { SeededRng } from '../engine/rng';
import {
  acf,
  circularNull,
  phaseNull,
  phaseSurrogate,
  series,
  temporalCalibration,
  temporalSurrogate,
  whiten,
} from '../engine/temporal';

describe('时间依赖', () => {
  const p = presets.ar1_drift.params;
  const rng = new SeededRng(1123);
  const { x, y } = series(p, rng);
  it('pre-whitening collapses lag-1 ACF', () => {
    expect(acf(x)[1]).toBeGreaterThan(0.5);
    expect(Math.abs(acf(whiten(x))[1])).toBeLessThan(0.25);
  });
  it('phase randomization preserves FFT power and variance', () => {
    const z = phaseSurrogate(x, rng);
    const powers = (a: Float64Array) => {
      const re = a.slice();
      const im = new Float64Array(a.length);
      fft(re, im);
      return re.map((v, i) => v * v + im[i] * im[i]);
    };
    const a = powers(x);
    const b = powers(z);
    expect(Math.max(...a.map((v, i) => Math.abs(v - b[i])))).toBeLessThan(1e-10);
    const variance = (s: Float64Array) =>
      sum(s.map((v) => (v - sum(s) / s.length) ** 2)) / (s.length - 1);
    expect(Math.abs(variance(z) - variance(x))).toBeLessThan(1e-10);
  });
  it('displayed phase surrogates agree with the Parseval null', () => {
    const nul = phaseNull(x, y);
    for (const i of [0, 2, 17, 119]) {
      expect(pearsonR(temporalSurrogate(x, 'phase', i), y)).toBeCloseTo(nul[i], 12);
    }
  });
  it('FFT shift distribution matches every cyclic permutation', () => {
    circularNull(x, y).forEach((r, k) => {
      expect(r).toBeCloseTo(
        pearsonR(
          x.map((_, i) => x[(i + k) % x.length]),
          y,
        ),
        11,
      );
    });
  });
  for (const method of ['prewhiten', 'phase'] as const) {
    it('200 AR(1) pairs · ' + method, () => {
      const t = performance.now();
      const v = temporalCalibration({ ...p, method }, 200, 2026);
      const rates = [v.naive, v.correct].map((row) => row.filter((x) => x < 0.05).length / 200);
      console.log(method, 'ms', (performance.now() - t).toFixed(1), 'naive / calibrated', rates);
      expect(performance.now() - t).toBeLessThan(150);
      expect(rates[0]).toBeGreaterThan(0.35);
      expect(rates[1]).toBeGreaterThanOrEqual(0.015);
      expect(rates[1]).toBeLessThanOrEqual(0.095);
    });
  }
});
