import {it,expect} from 'vitest'
import {causal,simpson} from '../engine/causal'
it('observes fork, chain and collider conditioning on continuous Z',()=>{
  const fork=causal('fork',1),chain=causal('chain',1),collider=causal('collider',1)
  expect(fork.points.length).toBe(300);expect(fork.pooled[1]).toBeGreaterThan(.35);expect(Math.abs(fork.adjusted[1])).toBeLessThan(.12)
  expect(chain.pooled[1]).toBeGreaterThan(.45);expect(Math.abs(chain.adjusted[1])).toBeLessThan(.12)
  expect(Math.abs(collider.pooled[1])).toBeLessThan(.12);expect(collider.adjusted[1]).toBeLessThan(-.30)
  expect(causal('chain',1.4).pooled[1]).toBeGreaterThan(causal('chain',.4).pooled[1])
})
it('keeps reversal in every stratum throughout the supported offsets',()=>{
  for(let k=5;k<=40;k++){
    const r=simpson(k/10);expect(r.points.length).toBe(240);expect(r.pooled[1]).toBeGreaterThan(.5);expect(r.adjusted[1]).toBeLessThan(-.35)
    expect(Math.max(...r.strata.map(s=>s.within))).toBeLessThan(-.45)
  }
})
