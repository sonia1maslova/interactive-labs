import {it,expect} from 'vitest'
import {calibration,designEffect,compare} from '../engine/lmm'
import {spatial,K} from '../engine/spatial'
it('recovers balanced variance components from the two error strata',()=>{
  const r=compare([[0,2],[2,4],[6,8],[8,10]])
  expect(r.varU).toBeCloseTo(1);expect(r.varE).toBeCloseTo(2);expect(r.df).toBe(2);expect(r.seLMM).toBeCloseTo(Math.SQRT2)
  const boundary=compare([[0,2],[0,2],[1,3],[1,3]])
  expect(boundary.varU).toBe(0);expect(boundary.varE).toBeCloseTo(8/6);expect(boundary.seOLS).toBeCloseTo(boundary.seLMM)
})
it('accounts for intraclass dependence in repeated null experiments',()=>{
  expect(designEffect(25,0)).toBe(1)
  const r=calibration(25,.6);expect(r.deff).toBeCloseTo(1+24*.6);expect(r.neff).toBeCloseTo(300/15.4)
  expect(r.ols.length).toBe(200);expect(r.fprOLS).toBeGreaterThan(.35);expect(r.fprLMM).toBeGreaterThanOrEqual(.01);expect(r.fprLMM).toBeLessThanOrEqual(.12)
  for(const v of [calibration(25,0).fprOLS,calibration(25,0).fprLMM])expect(Math.abs(v-.05)).toBeLessThan(.045)
})
it('compares the plus-one shuffle test with the complete cyclic group',()=>{
  const r=spatial(10)
  expect(r.naive.length).toBe(999);expect(r.spin.length).toBe(120);expect(r.sdSpin).toBeGreaterThan(2*r.sdNaive)
  expect(Math.abs(r.observed)).toBeGreaterThan(.35);expect(r.pSpin).toBeGreaterThan(.05);expect(r.pNaive).toBeLessThanOrEqual(.005)
  expect(r.pNaive).toBe((1+r.naive.filter(v=>Math.abs(v)>=Math.abs(r.observed)).length)/1000)
  expect(r.pSpin).toBe(r.spin.filter(v=>Math.abs(v)>=Math.abs(r.observed)).length/K)
  const autocor=(shift:number)=>r.y.reduce((s,_,i)=>s+r.y[(i+shift)%K]*r.y[(i+1+shift)%K],0)/K
  expect(autocor(47)).toBeCloseTo(autocor(0),12)
})
