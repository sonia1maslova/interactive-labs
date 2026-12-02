import {describe,it,expect} from 'vitest'
import {evidence,exactLoo,loo,looData,looNoise,looPrecision,paretoTail,posterior,probeIndex,savageDickey} from '../engine/modelcomp'
import {dot,normalLog,series} from '../engine/numeric'
describe('evidence and prediction',()=>{
  it('prefers degree two by evidence even when degree five wins by training likelihood',()=>{
    const {data,scores:[line,quad,high]}=evidence(.7,2)
    expect(data).toHaveLength(24)
    expect(high.logMax).toBeGreaterThan(quad.logMax);expect(quad.logMax).toBeGreaterThan(line.logMax)
    expect(quad.logEvidence).toBeGreaterThan(high.logEvidence);expect(quad.logEvidence).toBeGreaterThan(line.logEvidence)
  })
  it('Savage–Dickey equals the direct normal marginal likelihood ratio',()=>{
    for(const s of [.3,1,4,12])for(const effect of [0,.25,.5,.9]){
      const m=savageDickey(effect,s)
      expect(Math.abs(m.bf-m.direct)).toBeLessThan(1e-10)
    }
    expect(savageDickey(.52,.7).bf).toBeGreaterThan(1)
    expect(savageDickey(.52,12).bf).toBeLessThan(1)
  })
  it('rank-one deletion agrees with every explicit refit including predictive variance',()=>{
    for(const delta of [0,3])for(const d of [1,2,3,5,7]){
      const data=looData(delta),m=exactLoo(data,d)
      let total=0
      data.forEach((s,i)=>{
        const fit=posterior(data.filter((_,j)=>i!==j),d,looNoise,looPrecision)
        const x=series(d+1,j=>s.x**j),mu=dot(x,fit.coeff)
        const v=looNoise**2+dot(x,fit.covariance.map(r=>dot(r,x)))
        expect(Math.abs(m.points[i].leftMean-mu)).toBeLessThan(1e-10)
        expect(Math.abs(m.points[i].leftVariance-v)).toBeLessThan(1e-10)
        total+=normalLog(s.y,mu,v)
      })
      expect(Math.abs(m.elpd-total)).toBeLessThan(1e-10)
    }
  })
  it('fits a Pareto tail and detects a displaced probe with 800 posterior draws',()=>{
    const quantiles=series(220,i=>((1-(i+.5)/220)**(-.45)-1)/.45)
    expect(Math.abs(paretoTail(quantiles).k-.45)).toBeLessThan(.06)
    const clean=loo(5,0),outlier=loo(5,3)
    expect(clean.data[probeIndex].x).toBe(.88);expect(clean.drawCount).toBe(800)
    expect(clean.diagnostics[probeIndex].k).toBeLessThan(.5);expect(outlier.diagnostics[probeIndex].k).toBeGreaterThan(.7)
    expect(Math.abs(clean.is-clean.elpd)).toBeLessThan(2)
    expect(Number.isFinite(outlier.psis)).toBe(true)
    expect(Math.max(...loo(2,0).diagnostics.map(d=>d.k))).toBeLessThan(.5)
    console.log('Degree 5 probe Pareto k at offsets 0 / 3:',clean.diagnostics[probeIndex].k,outlier.diagnostics[probeIndex].k)
  })
})
