import {describe,it,expect} from 'vitest'
import {glm,fit,type Design} from '../engine/glm'
import {theory,studies} from '../engine/power'
import {betaI,tP,tail} from '../engine/math'
describe('general linear model',()=>{
  for(const design of ['ttest','anova','regression','ancova'] as Design[])it(design+' decomposes observed SS and has orthogonal residuals',()=>{
    for(const effect of [0,.9,1.5])for(const noise of [.25,1.2]){
      const r=glm(design,effect,noise)
      expect(Math.abs(r.total-r.model-r.resid)).toBeLessThan(1e-10)
      for(let j=0;j<r.X[0].length;j++)expect(Math.abs(r.residual.reduce((s,e,i)=>s+e*r.X[i][j],0))).toBeLessThan(1e-10)
      if(design==='ttest')expect(Math.abs(r.t*r.t-r.F)).toBeLessThan(1e-10)
    }
  })
  it('uses the same response for nested cognitive designs',()=>{
    const a=glm('ttest',.8,.6),b=glm('ancova',.8,.6)
    expect(a.y).toEqual(b.y);expect(b.resid).toBeLessThan(a.resid)
    expect(()=>fit([[1,1],[1,1],[1,1]],[1,2,3])).toThrow()
  })
  it('computes beta and normal tails against independent reference values',()=>{
    expect(betaI(2,3,.2)).toBeCloseTo(.1808,13);expect(tP(2.2281388519649385,10)).toBeCloseTo(.05,9)
    expect(tail(1.959963984540054)).toBeCloseTo(.025,14);expect(tail(5)).toBeCloseTo(2.866515718791933e-7,16)
  })
})
describe('two-sided known-variance power',()=>{
  it('recovers the truncated-normal benchmarks',()=>{
    const low=theory(12,.35),high=theory(100,.35)
    expect(low.power).toBeCloseTo(.13751278,7);expect(low.typeM).toBeCloseTo(2.87125568,7)
    expect(high.power).toBeCloseTo(.69669656,7);expect(high.typeM).toBeCloseTo(1.2026464,7)
    expect(theory(120,.5).typeM).toBeLessThan(1.08)
    for(let n=8;n<120;n++)expect(theory(n+1,.35).power).toBeGreaterThan(theory(n,.35).power)
    for(let k=15;k<90;k++)expect(theory(32,(k+1)/100).power).toBeGreaterThan(theory(32,k/100).power)
  })
  it('500 independent draws reproduce the theoretical quantities within sampling error',()=>{
    for(const n of [12,100])for(const seed of [0,1,2,2026]){
      const r=studies(n,.35,seed),e=r.exact
      expect(r.points.length).toBe(500);expect(Math.abs(r.power-e.power)).toBeLessThan(4*Math.sqrt(e.power*(1-e.power)/500))
      expect(Math.abs(r.typeM!-e.typeM)).toBeLessThan(n===12?.4:.1)
      expect(r.typeS).toBe(r.points.filter(x=>x.p<.05&&x.estimate<0).length/r.count)
    }
    expect(studies(10,.2,5)).toEqual(studies(10,.2,5))
  })
})
