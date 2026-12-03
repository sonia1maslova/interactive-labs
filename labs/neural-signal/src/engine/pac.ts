import { binnedMi, hilbert, mean, phaseBins, welchPsd, zeroPhaseBandpass } from './dsp';
import { SeededRng } from './rng';

const fs = 256;
const n = 2048;
const tau = 2 * Math.PI;
export interface PacParams {
  seed: number;
  asymmetry: number;
  trueGamma: number;
  highLow: number;
  highHigh: number;
  filterOrder: number;
  snrDb: number;
}
export const pacPresets: Record<'asymmetry_trap' | 'true_pac', PacParams> = {
  asymmetry_trap: {
    seed: 731,
    asymmetry: 0.75,
    trueGamma: 0,
    highLow: 18,
    highHigh: 48,
    filterOrder: 48,
    snrDb: 16,
  },
  true_pac: {
    seed: 731,
    asymmetry: 0,
    trueGamma: 0.8,
    highLow: 18,
    highHigh: 48,
    filterOrder: 48,
    snrDb: 16,
  },
};
export function synthesizePac(p: PacParams) {
  const rng = new SeededRng(p.seed);
  const carrier = Float64Array.from({ length: n }, (_, i) => {
    const t = i / fs;
    return (
      tau * 6 * t +
      (0.65 / 0.23) * (1 - Math.cos(tau * 0.23 * t)) +
      (0.35 / 0.41) * Math.sin(tau * 0.41 * t)
    );
  });
  const clean = carrier.map(
    (phi, i) =>
      Math.cos(phi + p.asymmetry * Math.sin(phi)) +
      ((p.trueGamma * (1 + Math.cos(phi))) / 2) * Math.cos((tau * 36 * i) / fs),
  );
  const offset = mean(clean);
  const sd = Math.sqrt(mean(clean.map((v) => (v - offset) ** 2))) * 10 ** (-p.snrDb / 20);
  return clean.map((v) => v + sd * rng.normal());
}
export function pacBands(p: PacParams) {
  const raw = synthesizePac(p);
  const phase = hilbert(zeroPhaseBandpass(raw, fs, 4, 8, p.filterOrder)).phase;
  const ripple = zeroPhaseBandpass(raw, fs, p.highLow, p.highHigh, p.filterOrder);
  const amp = hilbert(ripple).amplitude;
  const bins = phaseBins(phase, 18);
  return { raw, phase, ripple, amp, bins, ...binnedMi(bins, amp, 18) };
}
export function analyzePac(p: PacParams) {
  const base = pacBands(p);
  const { raw, bins, amp, mi } = base;
  const rng = new SeededRng(p.seed).fork();
  const scratch = new Float64Array(n);
  const block = n / 16;
  const surrogates = Float64Array.from({ length: 199 }, () => {
    const order = Array.from({ length: 16 }, (_, i) => i);
    for (let i = 15; i > 0; i--) {
      const j = Math.floor(rng.uniform() * (i + 1));
      [order[j], order[i]] = [order[i], order[j]];
    }
    for (let i = 0; i < 16; i++) {
      scratch.set(amp.subarray(order[i] * block, (order[i] + 1) * block), i * block);
    }
    return binnedMi(bins, scratch, 18).mi;
  });
  const avg = mean(surrogates);
  const sd = Math.sqrt(
    surrogates.reduce((s, v) => s + (v - avg) ** 2, 0) / (surrogates.length - 1),
  );
  const pValue = (1 + surrogates.filter((v) => v >= mi).length) / (surrogates.length + 1);
  const spectrum = welchPsd(raw, fs, 512);
  const { freqs, psd } = spectrum;
  const band = (lo: number, hi: number) =>
    psd.reduce((s, v, i) => s + (freqs[i] >= lo && freqs[i] <= hi ? v : 0), 0);
  const harmonicRatio = (band(10, 14) + band(15, 21) + band(22, 28)) / band(5, 7);
  const phaseFreqs = Float64Array.from({ length: 6 }, (_, i) => 4 + (6 * i) / 5);
  const ampFreqs = Float64Array.from({ length: 8 }, (_, i) => 15 + (40 * i) / 7);
  const phaseBank = Array.from(phaseFreqs, (f) =>
    phaseBins(hilbert(zeroPhaseBandpass(raw, fs, f - 1.5, f + 1.5, 128)).phase, 18),
  );
  const comod = Array.from(ampFreqs, (f) => {
    const env = hilbert(zeroPhaseBandpass(raw, fs, f - 7, f + 7, p.filterOrder)).amplitude;
    return Float64Array.from(phaseBank, (b) => binnedMi(b, env, 18).mi);
  });
  return {
    ...base,
    fs,
    surrogates,
    zScore: (mi - avg) / sd,
    pValue,
    harmonicRatio,
    spectrum,
    phaseFreqs,
    ampFreqs,
    comod,
  };
}
export type PacResult = ReturnType<typeof analyzePac>;
