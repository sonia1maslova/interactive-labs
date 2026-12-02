import {it,expect} from 'vitest'
import {design,lasso,ridge} from '../engine/regularization'
import {dot,transpose} from '../engine/linalg'
it('standardized sample has specified correlation and positive OLS coefficients',()=>{
  for(const rho of [0,.3,.9,.92]){
    const d=design(rho),[a,b]=transpose(d.X)
    expect(Math.abs(dot(a,b)/80-rho)).toBeLessThan(1e-12)
    expect(ridge(d,0).every(v=>v>0)).toBe(true)
  }
})
it('ridge solves scaled normal equations and Lasso satisfies KKT on and off axes',()=>{
  for(const rho of [0,.2,.65,.9,.92]) for(const lambda of [0,.05,.32,.55,.9,2]){
    const d=design(rho), r=ridge(d,lambda), l=lasso(d,lambda)
    const gradient=(beta:number[],j:number)=>d.X.reduce((s,row,i)=>s+row[j]*(dot(row,beta)-d.y[i]),0)/d.X.length
    for(let j=0;j<2;j++){
      expect(Math.abs(gradient(r,j)+lambda*r[j])).toBeLessThan(1e-11)
      if(l[j]===0) expect(Math.abs(gradient(l,j))).toBeLessThanOrEqual(lambda+1e-8)
      else expect(Math.abs(gradient(l,j)+lambda*Math.sign(l[j]))).toBeLessThan(1e-8)
    }
  }
})
it('moderate penalty selects the diamond corner while ridge stays off axis',()=>{
  const d=design(.2)
  expect(lasso(d,.55)[1]).toBe(0)
  expect(ridge(d,.55)[1]).toBeGreaterThan(0)
})
