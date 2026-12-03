import { fft, ifft, nextPowerOfTwo, type Samples, series, TAU } from './fft';
export const fs = 256;
export const n = 512;
export const frequencies = series(147, (i) => 2 + i * 0.5);
export const times = series(129, (i) => i / 64);
export const twinSignal = series(n, (i) => {
  const t = i / fs;
  const burst = (center: number) => Math.exp(-0.5 * ((t - center) / 0.018) ** 2);
  return (
    0.54 * Math.cos(TAU * 8.5 * t) +
    0.54 * Math.cos(TAU * 11.5 * t) +
    2.4 * (burst(1.2) + burst(1.31)) * Math.cos(TAU * 52 * t)
  );
});
export type Tile = { time: number; frequency: number };
export interface Spectrogram {
  rows: Float64Array[];
  tile: (frequency: number) => Tile;
}
// Both reported widths use standard deviations of ENERGY (squared modulus).
/** A fixed Hann window gives the same time and frequency widths at every frequency. */
export function computeSTFT(width: number, signal: Samples = twinSignal): Spectrogram {
  const length = Math.max(5, Math.round(width * fs));
  const half = Math.floor(length / 2);
  const fftSize = 1024;
  const hann = series(length, (i) => (1 - Math.cos((TAU * i) / (length - 1))) / 2);
  const sum = hann.reduce((a, b) => a + b);
  const energy = hann.reduce((a, b) => a + b * b, 0);
  const st = Math.sqrt(
    hann.reduce((a, v, i) => a + v * v * ((i - (length - 1) / 2) / fs) ** 2, 0) / energy,
  );
  const padded = new Float64Array(fftSize);
  padded.set(hann);
  const spectrum = fft(padded);
  let secondMoment = 0;
  for (let k = 0; k < fftSize; k++) {
    const f = ((k <= fftSize / 2 ? k : k - fftSize) * fs) / fftSize;
    secondMoment += f * f * (spectrum.re[k] ** 2 + spectrum.im[k] ** 2);
  }
  const sf = Math.sqrt(secondMoment / (fftSize * energy));
  const rows = Array.from(frequencies, () => new Float64Array(times.length));
  times.forEach((time, j) => {
    const center = Math.round(time * fs);
    padded.fill(0);
    for (let k = 0; k < length; k++) {
      padded[k] = (signal[center + k - half] ?? 0) * hann[k];
    }
    const z = fft(padded);
    frequencies.forEach((f, i) => {
      const k = Math.round((f * fftSize) / fs);
      rows[i][j] = (2 * Math.hypot(z.re[k], z.im[k])) / sum;
    });
  });
  return { rows, tile: () => ({ time: st, frequency: sf }) };
}
/** Holding cycle count fixed shortens the wavelet at higher frequencies and widens its frequency band. */
export function computeMorlet(cycles: number, signal: Samples = twinSignal): Spectrogram {
  // Pad by six envelope SDs at the lowest frequency to suppress circular wrap.
  const margin = Math.ceil(((6 * cycles) / (TAU * frequencies[0])) * fs);
  const length = nextPowerOfTwo(signal.length + 2 * margin);
  const padded = new Float64Array(length);
  padded.set(signal, margin);
  const input = fft(padded);
  const correction = Math.exp(-0.5 * cycles ** 2);
  const bins = series(length, (k) => ((k <= length / 2 ? k : k - length) * fs) / length);
  const rows = Array.from(frequencies, (f) => {
    const sigmaF = f / cycles;
    const gain = series(
      length,
      (k) =>
        (2 *
          (Math.exp(-0.5 * ((bins[k] - f) / sigmaF) ** 2) -
            correction * Math.exp(-0.5 * (bins[k] / sigmaF) ** 2))) /
        (1 - correction ** 2),
    );
    const z = ifft(
      series(length, (k) => input.re[k] * gain[k]),
      series(length, (k) => input.im[k] * gain[k]),
    );
    return series(times.length, (j) => {
      const k = margin + Math.round(times[j] * fs);
      return Math.hypot(z.re[k], z.im[k]);
    });
  });
  return {
    rows,
    tile: (f) => ({ time: cycles / (TAU * f * Math.SQRT2), frequency: f / (cycles * Math.SQRT2) }),
  };
}
