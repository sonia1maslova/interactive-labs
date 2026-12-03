import { describe, expect, it } from 'vitest';
import { circularConvolution, fft, ifft, linearConvolution, series } from '../engine/fft';
import { filterCausal, filterDemo, filterZeroPhase, type Order, response } from '../engine/filters';
import { evokedConvolution, wind } from '../engine/fourier';

const maxErr = (a: Float64Array, b: Float64Array) =>
  Math.max(...a.map((v, i) => Math.abs(v - b[i])));
describe('complex transforms and convolution', () => {
  it('preserves complex energy and reconstructs both quadratures', () => {
    const x = series(512, (i) => Math.cos(i * 0.23) + 0.17 * Math.sin(i * 0.028));
    const y = series(512, (i) => 0.3 * Math.sin(i * 0.47));
    const z = fft(x, y);
    const back = ifft(z.re, z.im);
    const energy = x.reduce((s, v, i) => s + v * v + y[i] ** 2, 0);
    const freq = z.re.reduce((s, v, i) => s + v * v + z.im[i] ** 2, 0) / x.length;
    expect(Math.abs(energy - freq)).toBeLessThan(1e-11);
    expect(Math.max(maxErr(x, back.re), maxErr(y, back.im))).toBeLessThan(1e-11);
  });
  it('matches direct circular and full linear sums independently', () => {
    const x = series(64, (i) => Math.cos(0.23 * i));
    const h = series(64, (i) => Math.exp(-i / 8) / 8);
    const direct = series(64, (i) => x.reduce((s, v, j) => s + v * h[(i - j + 64) % 64], 0));
    expect(maxErr(direct, circularConvolution(x, h))).toBeLessThan(1e-11);
    const short = h.slice(0, 13);
    const full = series(76, (i) => x.reduce((s, v, j) => s + v * (short[i - j] ?? 0), 0));
    expect(maxErr(full, linearConvolution(x, short))).toBeLessThan(1e-11);
  });
  it('winds to known Fourier coefficients and verifies each window product', () => {
    expect(wind(4).amplitude).toBeCloseTo(0.4, 12);
    expect(wind(10).amplitude).toBeCloseTo(0.275, 12);
    expect(wind(6).amplitude).toBeLessThan(1e-12);
    const demo = evokedConvolution();
    for (const i of [0, 30, 94, 255]) {
      expect(demo.windowAt(i).product.reduce((a, b) => a + b, 0)).toBeCloseTo(demo.output[i], 12);
    }
    expect(
      maxErr(
        demo.sy,
        demo.sx.map((v, i) => v * demo.sh[i]),
      ),
    ).toBeLessThan(1e-11);
  });
});
describe('bilinear Butterworth cascade', () => {
  for (const order of [2, 4, 6] as Order[]) {
    it(`calibrates order ${order} magnitude, phase derivative and symmetry`, () => {
      const fs = 400;
      const fc = 8;
      const n = 2049;
      const center = 1024;
      const x = series(n, (i) => Number(i === center));
      const impulse = filterZeroPhase(x, order, fc, fs);
      const causal = filterCausal(x, order, fc, fs);
      expect(impulse.indexOf(Math.max(...impulse))).toBe(center);
      expect(causal.indexOf(Math.max(...causal))).toBeGreaterThan(center);
      expect(maxErr(impulse, impulse.slice().reverse())).toBeLessThan(1e-11);
      expect(response(fc, order, fc, fs).gain).toBeCloseTo(Math.SQRT1_2, 10);
      for (const f of [1, fc, 20, 60]) {
        const r = response(f, order, fc, fs);
        expect(r.phaseDelayMs).toBeCloseTo((-r.phase * 1000) / (2 * Math.PI * f), 10);
        const diff =
          (response(f + 0.0001, order, fc, fs).phase - response(f - 0.0001, order, fc, fs).phase) /
          0.0002;
        expect(r.delayMs).toBeCloseTo((-1000 * diff) / (2 * Math.PI), 5);
        const re = causal.reduce(
          (s, v, i) => s + v * Math.cos((2 * Math.PI * (i - center) * f) / fs),
          0,
        );
        expect(r.re).toBeCloseTo(re, 9);
      }
    });
  }
  it('measures pulse lag independently of step leakage', () => {
    const demo = filterDemo(6, 8);
    expect(demo.causalLag).toBeGreaterThan(50);
    expect(demo.zeroLag).toBe(0);
    expect(demo.preEnergy).toBeGreaterThan(0);
  });
});
