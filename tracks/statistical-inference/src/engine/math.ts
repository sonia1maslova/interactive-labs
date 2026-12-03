export const sum = (a: ArrayLike<number>) => Array.from(a).reduce((s, x) => s + x, 0);
export const mean = (a: ArrayLike<number>) => sum(a) / a.length;
export const ss = (a: ArrayLike<number>, center = mean(a)) =>
  Array.from(a).reduce((s, x) => s + (x - center) ** 2, 0);
export const sd = (a: ArrayLike<number>) => Math.sqrt(ss(a) / (a.length - 1));
export function random(seed: number) {
  let state = seed >>> 0;
  function uniform() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  let spare: number | undefined;
  function normal() {
    if (spare !== undefined) {
      const value = spare;
      spare = undefined;
      return value;
    }
    const r = Math.sqrt(-2 * Math.log(1 - uniform()));
    const a = 2 * Math.PI * uniform();
    spare = r * Math.sin(a);
    return r * Math.cos(a);
  }
  return { uniform, normal };
}
export const pdf = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
// erfc(x) = Q(1/2,x²). Use the lower gamma series near zero and the
// upper continued fraction in the tail to avoid subtractive cancellation.
export function erfc(x: number): number {
  if (x < 0) {
    return 2 - erfc(-x);
  }
  if (x === 0) {
    return 1;
  }
  if (x > 27) {
    return 0;
  }
  const z = x * x;
  const scale = Math.exp(-z + Math.log(z) / 2) / Math.sqrt(Math.PI);
  if (z < 1.5) {
    let term = 2;
    let total = term;
    for (let i = 1; i < 200; i++) {
      term *= z / (i + 0.5);
      total += term;
      if (term < 1e-16 * total) {
        break;
      }
    }
    return 1 - scale * total;
  }
  let b = z + 0.5;
  let c = 1e300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 250; i++) {
    const a = -i * (i - 0.5);
    b += 2;
    d = 1 / (a * d + b);
    c = b + a / c;
    const delta = c * d;
    h *= delta;
    if (Math.abs(delta - 1) < 5e-16) {
      break;
    }
  }
  return scale * h;
}
export const tail = (z: number) => 0.5 * erfc(z / Math.SQRT2);
const lanczos = [
  676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905,
  -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
];
function logGamma(x: number) {
  const z = x - 1;
  const t = z + 7.5;
  return (
    0.5 * Math.log(2 * Math.PI) +
    (z + 0.5) * Math.log(t) -
    t +
    Math.log(lanczos.reduce((s, v, i) => s + v / (z + i + 1), 0.99999999999980993))
  );
}
function betaFraction(a: number, b: number, x: number) {
  const safe = (v: number) => (Math.abs(v) < 1e-300 ? 1e-300 : v);
  let c = 1;
  let d = 1 / safe(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let i = 1; i <= 300; i++) {
    const j = 2 * i;
    let k = (i * (b - i) * x) / ((a + j - 1) * (a + j));
    d = 1 / safe(1 + k * d);
    c = safe(1 + k / c);
    h *= d * c;
    k = (-(a + i) * (a + b + i) * x) / ((a + j) * (a + j + 1));
    d = 1 / safe(1 + k * d);
    c = safe(1 + k / c);
    const ratio = d * c;
    h *= ratio;
    if (Math.abs(ratio - 1) < 2e-15) {
      break;
    }
  }
  return h;
}
export function betaI(a: number, b: number, x: number) {
  if (x <= 0 || x >= 1) {
    return Math.max(0, Math.min(1, x));
  }
  const front = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log1p(-x),
  );
  return x < (a + 1) / (a + b + 2)
    ? (front * betaFraction(a, b, x)) / a
    : 1 - (front * betaFraction(b, a, 1 - x)) / b;
}
export const tP = (t: number, df: number) => betaI(df / 2, 0.5, df / (df + t * t));
