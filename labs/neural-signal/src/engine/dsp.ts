const tau = 2 * Math.PI;
export type Signal = Float64Array;
export const nextPow2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(n, 1)));
export function mean(x: ArrayLike<number>) {
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    sum += x[i];
  }
  return sum / x.length;
}

export function fft(re: Signal, im: Signal) {
  const n = re.length;
  if (im.length !== n || n === 0 || n & (n - 1)) {
    throw new RangeError('FFT length must be a power of two');
  }
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let width = 2; width <= n; width *= 2) {
    const half = width / 2;
    const stepR = Math.cos(-tau / width);
    const stepI = Math.sin(-tau / width);
    for (let i = 0; i < n; i += width) {
      let wr = 1;
      let wi = 0;
      for (let j = i; j < i + half; j++) {
        const k = j + half;
        const tr = wr * re[k] - wi * im[k];
        const ti = wi * re[k] + wr * im[k];
        re[k] = re[j] - tr;
        im[k] = im[j] - ti;
        re[j] += tr;
        im[j] += ti;
        const next = wr * stepR - wi * stepI;
        wi = wr * stepI + wi * stepR;
        wr = next;
      }
    }
  }
}
export function ifft(re: Signal, im: Signal) {
  const n = re.length;
  for (let i = 0; i < n; i++) {
    im[i] *= -1;
  }
  fft(re, im);
  for (let i = 0; i < n; i++) {
    re[i] /= n;
    im[i] /= -n;
  }
}

// Bluestein convolution preserves the original DFT grid for non-dyadic trials.
function transform(re: Signal, im: Signal, inverse = false) {
  const n = re.length;
  if ((n & (n - 1)) === 0) {
    return inverse ? ifft(re, im) : fft(re, im);
  }
  const m = nextPow2(2 * n - 1);
  const ar = new Float64Array(m);
  const ai = ar.slice();
  const br = ar.slice();
  const bi = ar.slice();
  for (let i = 0; i < n; i++) {
    const angle = ((inverse ? 1 : -1) * Math.PI * ((i * i) % (2 * n))) / n;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    ar[i] = re[i] * c - im[i] * s;
    ai[i] = re[i] * s + im[i] * c;
    br[i] = c;
    bi[i] = -s;
    if (i) {
      br[m - i] = c;
      bi[m - i] = -s;
    }
  }
  fft(ar, ai);
  fft(br, bi);
  multiplySpectra(ar, ai, br, bi);
  ifft(ar, ai);
  for (let i = 0; i < n; i++) {
    const angle = ((inverse ? 1 : -1) * Math.PI * ((i * i) % (2 * n))) / n;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const scale = inverse ? n : 1;
    re[i] = (ar[i] * c - ai[i] * s) / scale;
    im[i] = (ar[i] * s + ai[i] * c) / scale;
  }
}
function multiplySpectra(ar: Signal, ai: Signal, br: Signal, bi: Signal) {
  for (let i = 0; i < ar.length; i++) {
    const real = ar[i] * br[i] - ai[i] * bi[i];
    ai[i] = ar[i] * bi[i] + ai[i] * br[i];
    ar[i] = real;
  }
}
export function hannWindow(n: number) {
  return Float64Array.from({ length: n }, (_, i) =>
    n === 1 ? 1 : 0.5 - 0.5 * Math.cos((tau * i) / (n - 1)),
  );
}
export function welchPsd(
  x: Signal,
  fs: number,
  nfft: number,
  overlap = 0.5,
  winLen = Math.min(nfft, x.length),
) {
  if (winLen < 2 || winLen > nfft || winLen > x.length || overlap < 0 || overlap >= 1) {
    throw new RangeError('Invalid Welch window');
  }
  const window = hannWindow(winLen);
  const bins = nfft / 2 + 1;
  const psd = new Float64Array(bins);
  const step = Math.max(1, Math.round(winLen * (1 - overlap)));
  const scale = fs * window.reduce((s, v) => s + v * v, 0);
  let segments = 0;
  for (let i = 0; i + winLen <= x.length; i += step) {
    const re = new Float64Array(nfft);
    const im = new Float64Array(nfft);
    const offset = mean(x.subarray(i, i + winLen));
    for (let j = 0; j < winLen; j++) {
      re[j] = (x[i + j] - offset) * window[j];
    }
    fft(re, im);
    for (let k = 0; k < bins; k++) {
      psd[k] += ((re[k] ** 2 + im[k] ** 2) * (k === 0 || k === bins - 1 ? 1 : 2)) / scale;
    }
    segments++;
  }
  return {
    freqs: Float64Array.from({ length: bins }, (_, k) => (k * fs) / nfft),
    psd: psd.map((v) => v / segments),
  };
}
export function hilbert(x: Signal) {
  const n = x.length;
  const real = x.slice();
  const imag = new Float64Array(n);
  transform(real, imag);
  for (let k = 1; k < n; k++) {
    const gain = 2 * k < n ? 2 : 2 * k === n ? 1 : 0;
    real[k] *= gain;
    imag[k] *= gain;
  }
  transform(real, imag, true);
  return {
    real,
    imag,
    amplitude: real.map((v, i) => Math.hypot(v, imag[i])),
    phase: real.map((v, i) => Math.atan2(imag[i], v)),
  };
}
const sinc = (x: number) => (Math.abs(x) < 1e-12 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
export function oddExtend(x: Signal, padding: number) {
  const n = x.length;
  const p = Math.min(n - 1, padding);
  const out = new Float64Array(n + 2 * p);
  out.set(x, p);
  for (let i = 1; i <= p; i++) {
    out[p - i] = 2 * x[0] - x[i];
    out[p + n - 1 + i] = 2 * x[n - 1] - x[n - 1 - i];
  }
  return out;
}
export function zeroPhaseBandpass(
  x: Signal,
  fs: number,
  fLow: number,
  fHigh: number,
  order: number,
) {
  if (fLow < 0 || fLow >= fHigh || fHigh >= fs / 2) {
    throw new RangeError('Invalid passband');
  }
  const n = Math.max(2, Math.round(order));
  const taps = n + 1;
  // For a bandpass, the requested frequencies are passband edges. Place the
  // sinc cutoffs halfway into the Hamming transition (width ≈ 3.3 fs/taps).
  // Cap the extension for narrow bands, DC and Nyquist. A lowpass cutoff is
  // specified directly, as required for IRASA's anti-alias stage.
  const halfTransition = fLow
    ? Math.min((1.65 * fs) / taps, (fHigh - fLow) / 4, fLow / 2, (fs / 2 - fHigh) / 2)
    : 0;
  const lowCut = fLow - halfTransition;
  const highCut = fHigh + halfTransition;
  const kernel = Float64Array.from({ length: taps }, (_, i) => {
    const t = i - n / 2;
    const win = 0.54 - 0.46 * Math.cos((tau * i) / n);
    return (
      win *
      (((2 * highCut) / fs) * sinc((2 * highCut * t) / fs) -
        ((2 * lowCut) / fs) * sinc((2 * lowCut * t) / fs))
    );
  });
  const center = fLow ? (fLow + fHigh) / 2 : 0;
  const gain = kernel.reduce(
    (sum, v, i) => sum + v * Math.cos(((tau * center) / fs) * (i - n / 2)),
    0,
  );
  for (let j = 0; j < taps; j++) {
    kernel[j] /= gain;
  }
  const pad = Math.min(x.length - 1, 3 * taps);
  const ext = oddExtend(x, pad);
  function causal(input: Signal) {
    const out = new Float64Array(input.length);
    for (let i = 0; i < out.length; i++) {
      let sum = 0;
      for (let j = 0; j < taps; j++) {
        sum += kernel[j] * input[Math.max(0, i - j)];
      }
      out[i] = sum;
    }
    return out;
  }
  return causal(causal(ext).reverse())
    .reverse()
    .slice(pad, pad + x.length);
}
export function morletTfr(x: Signal, fs: number, freqs: ArrayLike<number>, cycles: number) {
  const halfWidth = (f: number) => Math.ceil((4 * cycles * fs) / (tau * f));
  const size = nextPow2(x.length + 2 * halfWidth(Math.min(...Array.from(freqs))));
  const xr = new Float64Array(size);
  const xi = xr.slice();
  xr.set(x);
  fft(xr, xi);
  const power = Array.from(freqs, (f) => {
    const half = halfWidth(f);
    const sigma = cycles / (tau * f);
    const re = new Float64Array(size);
    const im = re.slice();
    let energy = 0;
    for (let j = -half; j <= half; j++) {
      const t = j / fs;
      const env = Math.exp(-0.5 * (t / sigma) ** 2);
      const angle = tau * f * t;
      re[j + half] = env * (Math.cos(angle) - Math.exp(-0.5 * cycles ** 2));
      im[j + half] = env * Math.sin(angle);
      energy += re[j + half] ** 2 + im[j + half] ** 2;
    }
    fft(re, im);
    multiplySpectra(re, im, xr, xi);
    ifft(re, im);
    return Float64Array.from(
      { length: x.length },
      (_, i) => (re[i + half] ** 2 + im[i + half] ** 2) / energy,
    );
  });
  return { freqs: Float64Array.from(freqs), power };
}
export function phaseBins(phase: Signal, numBins: number) {
  return Uint16Array.from(phase, (v) =>
    Math.min(numBins - 1, Math.floor(((v + Math.PI) * numBins) / tau)),
  );
}
export function binnedMi(bins: Uint16Array, amp: Signal, numBins: number) {
  const binMeans = new Float64Array(numBins);
  const counts = new Uint32Array(numBins);
  for (let i = 0; i < bins.length; i++) {
    binMeans[bins[i]] += amp[i];
    counts[bins[i]]++;
  }
  for (let j = 0; j < numBins; j++) {
    binMeans[j] /= counts[j] || 1;
  }
  const sum = binMeans.reduce((a, b) => a + b, 0);
  const mi =
    binMeans.reduce((a, v) => (v > 0 ? a + (v / sum) * Math.log((numBins * v) / sum) : a), 0) /
    Math.log(numBins);
  return { mi: Math.max(0, mi), binMeans };
}
export function modulationIndex(phase: Signal, amp: Signal, numBins = 18) {
  return binnedMi(phaseBins(phase, numBins), amp, numBins);
}
export function lanczosResample(x: Signal, targetLen: number, lobes = 4) {
  // Sample on the new uniform time grid, with a normalized truncated window at the ends.
  return Float64Array.from({ length: targetLen }, (_, i) => {
    const t = (i * x.length) / targetLen;
    const start = Math.floor(t) - lobes + 1;
    let value = 0;
    let weight = 0;
    for (let j = Math.max(start, 0); j < Math.min(start + 2 * lobes, x.length); j++) {
      const w = sinc(t - j) * sinc((t - j) / lobes);
      value += w * x[j];
      weight += w;
    }
    return value / weight;
  });
}

function logGamma(z: number): number {
  const c = [
    676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
    12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  let sum = 0.99999999999980993;
  for (let i = 0; i < c.length; i++) {
    sum += c[i] / (z + i);
  }
  const t = z + 6.5;
  return 0.5 * Math.log(2 * Math.PI) + (z - 0.5) * Math.log(t) - t + Math.log(sum);
}
function betaFraction(a: number, b: number, x: number) {
  const guard = (v: number) => (Math.abs(v) < 1e-300 ? 1e-300 : v);
  let c = 1;
  let d = 1 / guard(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; m <= 500; m++) {
    let coeff = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / guard(1 + coeff * d);
    c = guard(1 + coeff / c);
    h *= d * c;
    coeff = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / guard(1 + coeff * d);
    c = guard(1 + coeff / c);
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 3e-14) {
      break;
    }
  }
  return h;
}
function regBeta(x: number, a: number, b: number): number {
  if (x <= 0) {
    return 0;
  }
  if (x >= 1) {
    return 1;
  }
  const factor = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x),
  );
  return x < (a + 1) / (a + b + 2)
    ? (factor * betaFraction(a, b, x)) / a
    : 1 - (factor * betaFraction(b, a, 1 - x)) / b;
}
export function studentTPValue(t: number, df: number) {
  return regBeta(df / (df + t * t), df / 2, 0.5);
}
export function fPValue(f: number, df1: number, df2: number) {
  return regBeta(df2 / (df2 + df1 * Math.max(f, 0)), df2 / 2, df1 / 2);
}
