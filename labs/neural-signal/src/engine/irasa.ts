import { ifft, lanczosResample, welchPsd, zeroPhaseBandpass } from './dsp';
import { SeededRng } from './rng';
export interface IrasaParams {
  seed: number;
  slopeA: number;
  slopeB: number;
  alphaAmp: number;
  gammaAmp: number;
}
export const irasaPresets: Record<'slope_tilt_trap' | 'true_gamma_plus_tilt', IrasaParams> = {
  slope_tilt_trap: { seed: 679, slopeA: 2.1, slopeB: 1.3, alphaAmp: 0.45, gammaAmp: 0 },
  true_gamma_plus_tilt: { seed: 679, slopeA: 2.1, slopeB: 1.4, alphaAmp: 0.4, gammaAmp: 0.45 },
};
const fs = 256;
const n = 2048;
function synthesize(slope: number, p: IrasaParams) {
  const rng = new SeededRng(p.seed);
  const re = new Float64Array(n);
  const im = re.slice();
  // Choose Fourier magnitudes for a one-sided PSD of 0.02 at the 4 Hz pivot.
  for (let k = 1; k <= n / 2; k++) {
    const phase = rng.uniform() * 2 * Math.PI;
    const nyquist = k === n / 2;
    const mag = Math.sqrt((0.02 * n * fs) / (nyquist ? 1 : 2)) * ((k * fs) / n / 4) ** (-slope / 2);
    re[k] = nyquist ? mag : mag * Math.cos(phase);
    if (!nyquist) {
      im[k] = mag * Math.sin(phase);
      re[n - k] = re[k];
      im[n - k] = -im[k];
    }
  }
  ifft(re, im);
  return re.map(
    (v, i) =>
      v +
      p.alphaAmp * Math.cos((2 * Math.PI * 10 * i) / fs) +
      p.gammaAmp * Math.cos((2 * Math.PI * 42 * i) / fs),
  );
}
const spectrum = (x: Float64Array) => welchPsd(x, fs, 512, 0.5, 256);
export function decompose(x: Float64Array) {
  const { freqs, psd: mix } = spectrum(x);
  const geometric = Array.from({ length: 9 }, (_, i) => {
    const h = (11 + i) / 10;
    const up = lanczosResample(x, Math.floor(x.length * h));
    const aa = zeroPhaseBandpass(x, fs, 0, (0.45 * fs) / h, 64);
    const down = lanczosResample(aa, Math.floor(x.length / h));
    const a = spectrum(up).psd;
    const b = spectrum(down).psd;
    return a.map((v, k) => Math.sqrt(v * b[k]));
  });
  const background = mix.map((_, k) => geometric.map((row) => row[k]).sort((a, b) => a - b)[4]);
  const osc = mix.map((v, k) => v - background[k]);
  let count = 0;
  let sx = 0;
  let sy = 0;
  let sxy = 0;
  let sxx = 0;
  freqs.forEach((f, i) => {
    if (f < 4 || f > 50) {
      return;
    }
    const x = Math.log(f);
    const y = Math.log(background[i]);
    count++;
    sx += x;
    sy += y;
    sxy += x * y;
    sxx += x * x;
  });
  const slope = (sx * sy - count * sxy) / (count * sxx - sx * sx);
  const intercept = (sy + slope * sx) / count;
  const band = (v: Float64Array, lo: number, hi: number) =>
    v.reduce((s, a, i) => s + (freqs[i] >= lo && freqs[i] <= hi ? a * 0.5 : 0), 0);
  const bands = [
    [8, 12],
    [13, 30],
    [30, 55],
  ].map(([lo, hi]) => ({ raw: band(mix, lo, hi), osc: band(osc, lo, hi) }));
  return { freqs, mix, background, osc, slope, intercept, bands };
}
export function analyzeIrasa(p: IrasaParams) {
  const a = decompose(synthesize(p.slopeA, p));
  const b = decompose(synthesize(p.slopeB, p));
  const reference = a.bands[2].raw;
  const residualA = a.bands[2].osc;
  const residualDiff = b.bands[2].osc - residualA;
  // Subtraction can leave a zero or negative baseline. Its usual percentage
  // increase is undefined. The raw-reference contrast is still interpretable.
  return {
    a,
    b,
    rawGammaChangePct: (100 * (b.bands[2].raw - reference)) / reference,
    oscGammaChangePct: residualA > 0 ? (100 * residualDiff) / residualA : Number.NaN,
    residualDiffPctOfRaw: (100 * residualDiff) / reference,
  };
}
export type IrasaResult = ReturnType<typeof analyzeIrasa>;
