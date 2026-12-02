import {describe,it,expect} from 'vitest'
import {computeSTFT,computeMorlet,frequencies,times,type Spectrogram} from '../engine/timefreq'
import {spectrum} from '../engine/aperiodic'
const row=(s:Spectrogram,f:number)=>s.rows[frequencies.indexOf(f)]
const alpha=(s:Spectrogram,f:number)=>row(s,f).slice(24,105).reduce((sum,x)=>sum+x*x,0)/81
const gammaDip=(s:Spectrogram)=>{const g=row(s,52),at=(t:number)=>g[Math.round(t*64)];return at(1.255)/Math.min(at(1.2),at(1.31))}
describe('time–frequency resolution',()=>{
  it('resolves the two bursts or the doublet when Hann window changes',()=>{
    const narrow=computeSTFT(.08),wide=computeSTFT(.72)
    expect(gammaDip(narrow)).toBeLessThan(.5);expect(gammaDip(wide)).toBeGreaterThan(.95)
    expect(alpha(narrow,10)).toBeGreaterThan(.90*Math.min(alpha(narrow,8.5),alpha(narrow,11.5)))
    expect(alpha(wide,10)).toBeLessThan(.60*Math.min(alpha(wide,8.5),alpha(wide,11.5)))
    for(const map of [wide,narrow]){const q=map.tile(10);expect(q.time*q.frequency).toBeGreaterThan(1/(4*Math.PI))}
  })
  it('calibrates Morlet Gaussian energy widths and localized wavelet coefficients',()=>{
    const map=computeMorlet(9),low=map.tile(10),high=map.tile(52)
    expect(low.time*low.frequency).toBeCloseTo(1/(4*Math.PI),12)
    expect(high.time).toBeCloseTo(low.time*10/52,12)
    expect(gammaDip(map)).toBeLessThan(.85)
    expect(map.rows.length).toBe(frequencies.length);expect(map.rows[0].length).toBe(times.length)
    expect(alpha(map,8.5)).toBeGreaterThan(alpha(map,10));expect(alpha(map,11.5)).toBeGreaterThan(alpha(map,10))
  })
})
describe('log spectrum and robust baseline',()=>{
  it('estimates exponent and retains peak while band integral changes',()=>{
    for(const height of [.30,.55,1.15]){
      const sims=[.8,1,1.6,2.2].map(chi=>{const s=spectrum(chi,height);expect(Math.abs(s.chi-chi)).toBeLessThan(.08);return s})
      for(const s of sims){expect(Math.abs(s.peak-height)/height).toBeLessThan(.1);expect(Math.abs(s.peak/sims[0].peak-1)).toBeLessThan(.1)}
      expect(sims[3].total/sims[0].total).toBeGreaterThan(2)
    }
    expect(Math.abs(spectrum(2.2,0).peak)).toBeLessThan(.05)
  })
})
