import {mean,pdf,random,tail} from './math'
export function theory(n:number,d:number){
  const se=Math.sqrt(2/n),critical=1.959963984540054*se
  const a=(critical-d)/se,b=(critical+d)/se,right=tail(a),left=tail(b),power=right+left
  return {se,critical,power,typeS:left/power,typeM:(d*(right-left)+se*(pdf(a)+pdf(b)))/(d*power)}
}
export function studies(n:number,d:number,seed=2026){
  const exact=theory(n,d),rng=random(seed)
  const points=Array.from({length:500},()=>{const estimate=d+exact.se*rng.normal();return {estimate,p:2*tail(Math.abs(estimate)/exact.se)}})
  const winners=points.filter(v=>v.p<.05)
  return {exact,points,count:winners.length,power:winners.length/500,
    typeM:winners.length?mean(winners.map(v=>Math.abs(v.estimate)))/d:null,
    typeS:winners.length?winners.filter(v=>v.estimate<0).length/winners.length:null}
}
