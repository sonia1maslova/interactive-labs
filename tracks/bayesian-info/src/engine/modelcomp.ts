import {cholesky,dot,forward,logSumExp,mean,normalLog,random,series,solve,sum} from './numeric'
export type Data={x:number;y:number}[]
const basis=(x:number,d:number)=>series(d+1,i=>x**i)
export const predict=(coef:number[],x:number)=>dot(coef,basis(x,coef.length-1))
export function posterior(data:Data,d:number,noise:number,precision:number){
  const design=data.map(s=>basis(s.x,d)), size=d+1
  const gram=series(size,j=>series(size,k=>sum(design.map(row=>row[j]*row[k]))/noise**2+(j===k?precision:0)))
  const l=cholesky(gram)
  const coeff=solve(l,series(size,j=>sum(data.map((s,i)=>design[i][j]*s.y))/noise**2))
  const covariance=series(size,j=>solve(l,series(size,k=>Number(j===k))))
  return {coeff,covariance,design}
}
const evidenceRng=random(116)
const residuals=series(24,()=>evidenceRng.normal()*.18)
export function evidence(strength=.7,priorSD=2){
  const noise=.22
  const data=residuals.map((e,i)=>{const x=-1.5+3*i/23;return {x,y:.3+.48*x+strength*x*x+e}})
  const scores=[1,2,5].map(d=>{
    const rows=data.map(s=>basis(s.x,d))
    const l=cholesky(rows.map((a,i)=>rows.map((b,j)=>priorSD**2*dot(a,b)+(i===j?noise**2:0))))
    const z=forward(l,data.map(s=>s.y))
    const logEvidence=-.5*(data.length*Math.log(2*Math.PI)+dot(z,z))-sum(l.map((r,i)=>Math.log(r[i])))
    const mle=posterior(data,d,noise,0).coeff
    const logMax=sum(data.map(s=>normalLog(s.y,predict(mle,s.x),noise**2)))
    return {d,logEvidence,logMax,mle}
  })
  return {data,scores}
}
export function savageDickey(effect=.45,priorSD=2,se=.25){
  const v=1/(1/priorSD**2+1/se**2),mu=v*effect/se**2
  const prior=Math.exp(normalLog(0,0,priorSD**2)),post=Math.exp(normalLog(0,mu,v))
  return {prior,post,mu,sd:Math.sqrt(v),bf:prior/post,
    direct:Math.exp(normalLog(effect,0,priorSD**2+se**2)-normalLog(effect,0,se**2))}
}
export const looNoise=.25,looPrecision=.08
const shape=(x:number)=>.18+.48*x+.82*x*x
const looRng=random(19831)
const base=series(27,i=>{const x=-1+1.93*i/26;return {x,y:shape(x)+looNoise*looRng.normal()}})
export const probeIndex=27
export const looData=(delta:number):Data=>[...base,{x:.88,y:shape(.88)+delta}]
export function exactLoo(data:Data,d:number){
  const model=posterior(data,d,looNoise,looPrecision),v=looNoise**2
  const points=data.map(({y},i)=>{
    const row=model.design[i],a=model.covariance.map(r=>dot(r,row))
    const varFit=dot(row,a),fitted=dot(row,model.coeff),residual=y-fitted,denom=v-varFit
    const leftMean=fitted-varFit*residual/denom
    const leftVariance=v*v/denom
    const coeff=model.coeff.map((z,k)=>z-a[k]*residual/denom)
    return {coeff,fitted,leftMean,leftVariance,logLOO:normalLog(y,leftMean,leftVariance),
      logTrain:normalLog(y,fitted,v+varFit)}
  })
  return {model,points,elpd:sum(points.map(p=>p.logLOO)),lppd:sum(points.map(p=>p.logTrain))}
}
// Zhang–Stephens empirical Bayes estimate for positive threshold excesses.
// Transforming all weights by a common factor preserves the tail shape.
export function paretoTail(excess:number[]){
  const x=[...excess].sort((a,b)=>a-b),n=x.length,m=30+Math.floor(Math.sqrt(n))
  if(x[n-1]===0)return {k:0,scale:0}
  const q=x[Math.max(0,Math.floor(n/4+.5)-1)]
  const candidates=series(m,j=>{
    const b=(1-Math.sqrt(m/(j+.5)))/(3*Math.max(q,1e-15))+1/x[n-1]
    const k=mean(x.map(v=>Math.log1p(-b*v)))
    const logWeight=n*(Math.log(-b/k)-k-1)
    return {b,logWeight}
  }).filter(t=>Number.isFinite(t.logWeight))
  const norm=logSumExp(candidates.map(t=>t.logWeight))
  const b=sum(candidates.map(t=>t.b*Math.exp(t.logWeight-norm)))
  const raw=mean(x.map(v=>Math.log1p(-b*v)))
  return {k:(n*raw+5)/(n+10),scale:-raw/b}
}
export function loo(d:number,delta:number){
  const data=looData(delta),exact=exactLoo(data,d),{model}=exact
  const l=cholesky(model.covariance),rng=random(411),drawCount=800
  const draws=Array.from({length:drawCount},()=>{
    const z=series(d+1,()=>rng.normal())
    return model.coeff.map((a,j)=>a+dot(l[j],z))
  })
  const diagnostics=data.map((s,i)=>{
    const logs=draws.map(a=>-normalLog(s.y,dot(a,model.design[i]),looNoise**2)).sort((a,b)=>a-b)
    const top=logs[drawCount-1],weights=logs.map(x=>Math.exp(x-top)),cut=drawCount-Math.floor(.2*drawCount)
    const threshold=weights[cut-1],tail=paretoTail(weights.slice(cut).map(w=>w-threshold))
    const smoothed=weights.map((w,j)=>{
      if(j<cut)return w
      const survival=1-(j-cut+.5)/(drawCount-cut)
      const quantile=Math.abs(tail.k)<1e-10?-Math.log(survival):Math.expm1(-tail.k*Math.log(survival))/tail.k
      return Math.min(1,threshold+tail.scale*quantile)
    })
    // Self-normalized importance estimator for p(y_i | y_-i).
    const psis=logSumExp(logs.map((r,j)=>Math.log(smoothed[j])-r))-Math.log(sum(smoothed))
    return {...tail,is:Math.log(drawCount)-logSumExp(logs),psis}
  })
  return {...exact,data,drawCount,diagnostics,is:sum(diagnostics.map(a=>a.is)),psis:sum(diagnostics.map(a=>a.psis))}
}
