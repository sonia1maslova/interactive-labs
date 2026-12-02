import {it,expect} from 'vitest'
import {equilibrium,field,eigenvalues,hopfCurrent,rk4Step,orbitAmplitude,memoryStep} from '../engine/dynamics'
it('solves the two nullcline equations and locates the lower Hopf threshold',()=>{
  for(const I of [0,.1,.3,hopfCurrent,.4,.55,.9]){
    const [v,w]=equilibrium(I)
    expect(Math.hypot(...field(v,w,I))).toBeLessThan(1e-12)
  }
  expect(hopfCurrent).toBeCloseTo(.3313,4)
  expect(eigenvalues(equilibrium(.3)[0]).trace).toBeLessThan(0)
  expect(eigenvalues(equilibrium(.4)[0]).trace).toBeGreaterThan(0)
  const e=eigenvalues(equilibrium(hopfCurrent)[0])
  expect(Math.abs(e.trace)).toBeLessThan(1e-12);expect(e.determinant).toBeGreaterThan(0)
})
it('converges under RK4 step refinement',()=>{
  const run=(dt:number)=>{let p:[number,number]=[-.5,.3];for(let j=0;j<2/dt;j++)p=rk4Step(p,.55,dt);return p}
  const ref=run(.00625),error=(dt:number)=>Math.hypot(...run(dt).map((v,i)=>v-ref[i]))
  expect(error(.1)/error(.05)).toBeGreaterThan(12)
})
it('reaches the same oscillation amplitude from inside and outside',()=>{
  const [v,w]=equilibrium(.55),inner=orbitAmplitude([v+.08,w],.55),outer=orbitAmplitude([1.9,-.5],.55)
  expect(inner).toBeGreaterThan(3);expect(Math.abs(inner-outer)).toBeLessThan(.05)
  expect(orbitAmplitude([1.9,-.5],.1)).toBeLessThan(.01)
})
it('retains each pulse sign after the 0.6 s input returns to zero',()=>{
  let x=-1
  for(const sign of [1,-1]){
    for(let i=0;i<60;i++)x=memoryStep(x,1,sign*5,.01)
    for(let i=0;i<1500;i++)x=memoryStep(x,1,0,.01)
    expect(x).toBeCloseTo(sign,7)
  }
})
