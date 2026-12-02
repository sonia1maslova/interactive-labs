import {TAU, magnitude, series, linearConvolution} from './fft'
export const count = 512, duration = 1.5
export const composite = series(count, i => {
  const t = i * duration / count
  return .9 + .8*Math.cos(TAU*4*t) + .55*Math.cos(TAU*10*t)
})
export function wind(f: number) {
  const re = new Float64Array(count), im = new Float64Array(count)
  let x = 0, y = 0
  for (let i = 0; i < count; i++) {
    const angle = -TAU * f * i * duration / count
    x += re[i] = composite[i]*Math.cos(angle)
    y += im[i] = composite[i]*Math.sin(angle)
  }
  x /= count; y /= count
  return {re,im,x,y,amplitude:Math.hypot(x,y)}
}
export const windingSpectrum = () => series(351, i => wind(i/25).amplitude)
export function evokedConvolution() {
  const n = 256, radius = 20
  const x = series(n,i => .96*Math.exp(-((i-94)**2)/260) - .51*Math.exp(-((i-129)**2)/340) +
    .15*Math.sin(i*1.14) + .10*Math.cos(i*2.03) + .12*Math.sin(i*.39))
  const kernel = series(2*radius+1,i => Math.exp(-.5*((i-radius)/6)**2))
  const sum = kernel.reduce((a,b)=>a+b)
  for(let i=0;i<kernel.length;i++) kernel[i]/=sum
  const full = linearConvolution(x,kernel), output = full.slice(radius,radius+n)
  function paddedSpectrum(signal: Float64Array) {
    const padded = new Float64Array(512); padded.set(signal)
    return magnitude(padded)
  }
  const sx=paddedSpectrum(x), sh=paddedSpectrum(kernel), sy=paddedSpectrum(full)
  function windowAt(center:number) {
    const weights=series(n,i=>kernel[i-center+radius]??0)
    return {weights, product:series(n,i=>x[i]*weights[i])}
  }
  return {x,kernel,output,sx,sh,sy,windowAt}
}
