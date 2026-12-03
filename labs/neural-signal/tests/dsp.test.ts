import { expect, test } from 'vitest';
import {
  fft,
  fPValue,
  hilbert,
  ifft,
  lanczosResample,
  morletTfr,
  studentTPValue,
  welchPsd,
  zeroPhaseBandpass,
} from '../src/engine/dsp';

const fs = 256;
const tone = (hz: number, n = 1024) =>
  Float64Array.from({ length: n }, (_, i) => Math.cos((2 * Math.PI * hz * i) / fs));
const sumSq = (a: Float64Array) => a.reduce((s, v) => s + v * v, 0);

test('complex FFT roundtrip and Parseval', () => {
  const re = tone(17);
  const im = tone(23);
  const a = re.slice();
  const b = im.slice();
  const energy = sumSq(re) + sumSq(im);
  fft(re, im);
  expect(Math.abs((sumSq(re) + sumSq(im)) / re.length / energy - 1)).toBeLessThan(1e-11);
  ifft(re, im);
  for (let i = 0; i < a.length; i++) {
    expect(Math.max(Math.abs(re[i] - a[i]), Math.abs(im[i] - b[i]))).toBeLessThan(1e-11);
  }
});
test.each([1024, 525])('analytic amplitude and phase, N=%i', (n) => {
  const cycles = 13;
  const x = tone((cycles * fs) / n, n);
  const a = hilbert(x);
  for (let i = 0; i < n; i++) {
    const error = a.phase[i] - (2 * Math.PI * cycles * i) / n;
    expect(Math.abs(a.amplitude[i] - 1)).toBeLessThan(0.01);
    expect(Math.abs(Math.atan2(Math.sin(error), Math.cos(error)))).toBeLessThan(0.01);
  }
});
test('FIR stopband rejection and zero lag', () => {
  const y = zeroPhaseBandpass(tone(25), fs, 20, 32, 80);
  const z = zeroPhaseBandpass(tone(62), fs, 20, 32, 80);
  expect(10 * Math.log10(sumSq(y.slice(200, -200)) / sumSq(z.slice(200, -200)))).toBeGreaterThan(
    25,
  );
  const correlations = Array.from({ length: 11 }, (_, j) =>
    y
      .slice(200, -200)
      .reduce((s, v, i) => s + v * Math.cos((2 * Math.PI * 25 * (i + 200 + j - 5)) / fs), 0),
  );
  expect(correlations.indexOf(Math.max(...correlations)) - 5).toBe(0);
});
test('one-sided Welch density integrates to signal variance', () => {
  const { freqs, psd } = welchPsd(tone(10), fs, 256);
  expect(psd.reduce((s, p) => s + p, 0) * (freqs[1] - freqs[0])).toBeCloseTo(0.5, 4);
});
test('Morlet ridge recovers the injected frequency', () => {
  const freqs = Array.from({ length: 21 }, (_, i) => 10 + i);
  const p = morletTfr(tone(20), fs, freqs, 7).power.map((row) =>
    row.slice(200, -200).reduce((a, b) => a + b),
  );
  expect(Math.abs(freqs[p.indexOf(Math.max(...p))] - 20)).toBeLessThanOrEqual(1);
});
test('analytic probability tails and identity resampling', () => {
  expect(studentTPValue(2, 10)).toBeCloseTo(0.07338803477, 8);
  expect(fPValue(4, 3, 30)).toBeCloseTo(0.0165153746623, 7);
  const x = tone(9, 101);
  const y = lanczosResample(x, 101);
  expect(Math.max(...y.map((v, i) => Math.abs(v - x[i])))).toBeLessThan(1e-11);
});
