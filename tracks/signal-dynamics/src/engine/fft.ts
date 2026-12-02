export type Samples = ArrayLike<number>
export const TAU = 2 * Math.PI
export const series = (length: number, sample: (i: number) => number) => Float64Array.from({length}, (_, i) => sample(i))
export const nextPowerOfTwo = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(1, n)))

function transform(real: Samples, imaginary: Samples | undefined, inverse: boolean) {
  const n = real.length
  if (!n || (n & (n - 1)) || (imaginary && imaginary.length !== n))
    throw new RangeError('FFT requires equal arrays of power-of-two length')
  const re = Float64Array.from(real), im = imaginary ? Float64Array.from(imaginary) : new Float64Array(n)
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    while (j & bit) { j ^= bit; bit >>= 1 }
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let width = 2; width <= n; width *= 2) {
    const half = width / 2, angle = (inverse ? 1 : -1) * TAU / width
    for (let k = 0; k < half; k++) {
      const cos = Math.cos(angle * k), sin = Math.sin(angle * k)
      for (let a = k; a < n; a += width) {
        const b = a + half
        const r = re[b] * cos - im[b] * sin, s = re[b] * sin + im[b] * cos
        re[b] = re[a] - r; im[b] = im[a] - s
        re[a] += r; im[a] += s
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n }
  return {re, im}
}
export const fft = (re: Samples, im?: Samples) => transform(re, im, false)
export const ifft = (re: Samples, im?: Samples) => transform(re, im, true)
export function circularConvolution(x: Samples, h: Samples) {
  if (x.length !== h.length) throw new RangeError('Circular periods must match')
  const a = fft(x), b = fft(h)
  return ifft(series(x.length, i => a.re[i]*b.re[i] - a.im[i]*b.im[i]),
    series(x.length, i => a.re[i]*b.im[i] + a.im[i]*b.re[i])).re
}
export function linearConvolution(x: Samples, h: Samples) {
  if (!x.length || !h.length) return new Float64Array()
  const length = x.length + h.length - 1, n = nextPowerOfTwo(length)
  const a = new Float64Array(n), b = new Float64Array(n)
  a.set(x); b.set(h)
  return circularConvolution(a,b).slice(0,length)
}
export function magnitude(x: Samples) {
  const z = fft(x)
  return series(x.length / 2 + 1, i => Math.hypot(z.re[i], z.im[i]))
}
