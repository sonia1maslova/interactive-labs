import { hilbert, mean, morletTfr, oddExtend, zeroPhaseBandpass } from './dsp';
import { SeededRng } from './rng';
export interface SpliceParams {
  seed: number;
  mode: 'concat_first' | 'trial_first';
  phaseJump: number;
  dcStep: number;
  filterOrder: number;
  cycles: number;
}
export const splicePresets: Record<'seam_ringing' | 'ringing_width', SpliceParams> = {
  seam_ringing: {
    seed: 8508,
    mode: 'concat_first',
    phaseJump: Math.PI,
    dcStep: 0.8,
    filterOrder: 64,
    cycles: 6,
  },
  ringing_width: {
    seed: 8508,
    mode: 'concat_first',
    phaseJump: Math.PI,
    dcStep: 0.8,
    filterOrder: 128,
    cycles: 10,
  },
};
export function analyzeSplice(p: SpliceParams) {
  const fs = 256;
  const rng = new SeededRng(p.seed);
  const n = 4 * fs;
  const raw = new Float64Array(n);
  const ripple = raw.slice();
  const amp = raw.slice();
  const freqs = Float64Array.from({ length: 57 }, (_, i) => 4 + i);
  let phi = rng.uniform() * 2 * Math.PI;
  for (let k = 0; k < 4; k++) {
    if (k) {
      phi += (rng.uniform() * 2 - 1) * p.phaseJump;
    }
    for (let i = 0; i < fs; i++) {
      raw[k * fs + i] =
        Math.sin((2 * Math.PI * 10 * i) / fs + phi) +
        (k % 2) * p.dcStep +
        (rng.normal() * 0.1) / Math.sqrt(2);
    }
  }
  let tfr: ReturnType<typeof morletTfr>;
  if (p.mode === 'concat_first') {
    ripple.set(zeroPhaseBandpass(raw, fs, 25, 55, p.filterOrder));
    amp.set(hilbert(ripple).amplitude);
    tfr = morletTfr(raw, fs, freqs, p.cycles);
  } else {
    const power = Array.from(freqs, () => new Float64Array(n));
    for (let k = 0; k < 4; k++) {
      const trial = raw.slice(k * fs, (k + 1) * fs);
      const pad = fs - 1;
      const filtered = zeroPhaseBandpass(trial, fs, 25, 55, p.filterOrder);
      ripple.set(filtered, k * fs);
      amp.set(hilbert(oddExtend(filtered, pad)).amplitude.subarray(pad, pad + fs), k * fs);
      const tf = morletTfr(oddExtend(trial, pad), fs, freqs, p.cycles);
      tf.power.forEach((row, j) => {
        power[j].set(row.subarray(pad, pad + fs), k * fs);
      });
    }
    tfr = { freqs, power };
  }
  const profile = Float64Array.from({ length: 129 }, (_, i) =>
    mean([amp[fs + i - 64], amp[2 * fs + i - 64], amp[3 * fs + i - 64]]),
  );
  const seam: number[] = [];
  const interior: number[] = [];
  for (let i = fs / 4; i < n - fs / 4; i++) {
    const dist = Math.min(...[1, 2, 3].map((k) => Math.abs(i - k * fs)));
    if (dist <= fs * 0.035) {
      seam.push(ripple[i] ** 2);
    }
    if (dist >= fs * 0.18) {
      interior.push(ripple[i] ** 2);
    }
  }
  const seamPower = mean(seam);
  const interiorPower = mean(interior);
  return {
    fs,
    raw,
    ripple,
    amp,
    tfr,
    profile,
    seamPower,
    interiorPower,
    ratio: seamPower / interiorPower,
  };
}
export type SpliceResult = ReturnType<typeof analyzeSplice>;
