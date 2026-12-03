import { expect, it } from 'vitest';
import { analyticBand, granger, pac, tortMI, trgt } from '../engine/coupling';
import { series, TAU } from '../engine/fft';

it('recovers the imaginary quadrature of a positive-frequency carrier', () => {
  const x = series(512, (i) => Math.cos((TAU * 16 * i) / 256));
  const z = analyticBand(x, 256, 10, 25);
  expect(
    Math.max(...z.im.map((v, i) => Math.abs(v - Math.sin((TAU * 16 * i) / 256)))),
  ).toBeLessThan(1e-11);
  expect(
    tortMI(
      x.map((_, i) => (TAU * i) / 512 - Math.PI),
      x.map(() => 1),
    ).mi,
  ).toBeCloseTo(0, 12);
});
it('distinguishes a smooth null, harmonic false PAC and imposed gamma modulation', () => {
  const smooth = pac(0, 0);
  const sharp = pac(0.85, 0);
  const coupled = pac(0, 1);
  expect(smooth.mi).toBeLessThan(0.002);
  expect(sharp.mi).toBeGreaterThan(0.01);
  expect(sharp.mi).toBeGreaterThan(5 * smooth.mi);
  expect(coupled.mi).toBeGreaterThan(0.01);
  expect(sharp.distribution.length).toBe(18);
  expect(sharp.distribution.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
});
it('reverses directed prediction and keeps synchronous shared-source SNR asymmetry', () => {
  const drive = trgt('drive');
  const shared = trgt('shared');
  expect(drive.fwd.net).toBeGreaterThan(0.1);
  expect(drive.rev.net).toBeLessThan(-0.1);
  expect(shared.fwd.net).toBeGreaterThan(0.05);
  expect(shared.rev.net).toBeGreaterThan(0.05);
});
it('also flips under a delayed common input without a direct X-to-Y edge', () => {
  let seed = 4102;
  function white() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  }
  const u = series(8193, white);
  const x = series(8192, (i) => u[i + 1] + white());
  const y = series(8192, (i) => u[i] + white());
  // Equal source/noise variances imply population nets ±log(4/3).
  expect(Math.abs(granger(x, y).net - Math.log(4 / 3))).toBeLessThan(0.05);
  expect(Math.abs(granger(x.reverse(), y.reverse()).net + Math.log(4 / 3))).toBeLessThan(0.05);
});
