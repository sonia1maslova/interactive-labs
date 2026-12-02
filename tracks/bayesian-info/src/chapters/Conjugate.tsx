import {useMemo,useState} from 'react'
import {betaPdf,trials,update} from '../engine/bayes'
import {series} from '../engine/numeric'
import {Canvas,Formula,Modes,Range,Stage,Stat} from '../ui/stage'
import {whole,plot} from '../ui/plot'
import {text} from '../ui/graphics'
import {usePlayback} from '../ui/playback'
const priors=[[1,1],[8,2],[2,8]],grid=series(121,i=>i/120)
export function Conjugate(){
  const [prior,setPrior]=useState(1),clock=usePlayback(16,80,5)
  const [a,b]=priors[prior],n=Math.floor(clock.value),t=clock.value-n
  const models=useMemo(()=>series(81,i=>{
    const u=update(a,b,i)
    return {...u,like:grid.map(u.likelihood),post:grid.map(x=>betaPdf(u.a,u.b,x))}
  }),[a,b])
  const before=models[n],after=models[Math.min(80,n+1)],priorPdf=useMemo(()=>grid.map(x=>betaPdf(a,b,x)),[a,b])
  const blend=(x:number,y:number)=>x+(y-x)*t
  const post=before.post.map((v,i)=>blend(v,after.post[i])),like=before.like.map((v,i)=>blend(v,after.like[i]))
  function preset(i:number){clock.jump(i);setPrior(1)}
  return <><Stage title="一串作答，三条概率曲线" caption="阴影给出 θ 的等尾 95% 可信区间。似然曲线缩放到面积为 1，便于比较形状。播放时曲线在相邻两次更新之间平滑过渡，读数对应已完成的整次观测。"
    canvas={<Canvas label="先验、归一化似然、后验和八十次试验的作答序列" draw={f=>{
      const {c,p,w,h}=f,bounds={...whole(f),h:h-59},peak=Math.max(...post,...like,...priorPdf)*1.13
      const a=plot(f,bounds,0,1,0,peak,'答对概率的密度','答对概率 θ')
      const lo=blend(before.lo,after.lo),hi=blend(before.hi,after.hi)
      const interval=grid.flatMap((x,i)=>x>=lo&&x<=hi?[[x,post[i]] as [number,number]]:[])
      a.area([[lo,0],...interval,[hi,0]],p.teal,.2)
      a.trace(grid.map((x,i)=>[x,priorPdf[i]]),p.muted,2,[5,4])
      a.trace(grid.map((x,i)=>[x,like[i]]),p.gold,1.6)
      a.trace(grid.map((x,i)=>[x,post[i]]),p.teal,3)
      text(c,'作答顺序  ·  青 = 答对，琥珀 = 答错',16,h-43,p.soft,11)
      const dx=(w-32)/80
      trials.forEach((hit,i)=>{c.fillStyle=i<n?(hit?p.teal:p.gold):p.grid;c.fillRect(16+i*dx,h-30,Math.max(1,dx-1),i<n?(hit?16:9):3)})
    }}/>}
    telemetry={<><Stat label="答对 / 观测" value={before.k+' / '+n}/><Stat label="后验均值" value={before.mean.toFixed(3)}/><Stat label="95% 区间" value={before.lo.toFixed(3)+'–'+before.hi.toFixed(3)}/><Stat label="数据权重" value={(100*before.dataWeight).toFixed(0)+'%'} color="var(--accent-amber)"/></>}
    controls={<><Modes label="先验分布" names={['均匀 Beta(1,1)','乐观 Beta(8,2)','怀疑 Beta(2,8)']} value={prior} onChange={setPrior}/><Range label="已观察次数 n" min={0} max={80} value={n} onChange={clock.jump}/><button onClick={clock.toggle}>{clock.playing?'Ⅱ 暂停':'▶ 逐次观察'}</button></>}
    steps={[[ '① n = 0：完全听先验的话',()=>preset(0)],['② n = 8：小样本下先验拉锯',()=>preset(8)],['③ n = 75：观察 75 次后，数据权重增大，不同先验的后验均值明显趋近',()=>preset(75)]]}/>
    <Formula tex={String.raw`\begin{aligned}\htmlClass{teal}{p(\theta\mid k,n)}&=\mathrm{Beta}(\theta;\alpha_0+k,\beta_0+n-k)\\ &\propto\htmlClass{muted}{\mathrm{Beta}(\theta;\alpha_0,\beta_0)}\,\htmlClass{gold}{\theta^k(1-\theta)^{n-k}}\end{aligned}`} symbols={[['teal','p(θ | k,n) · 后验'],['muted','Beta(α₀,β₀) · 先验'],['gold','θᵏ(1−θ)ⁿ⁻ᵏ · 似然核']]} note="这 80 次模拟作答在给定 θ = 0.68 后独立生成。更新时不使用这个真值。k 是答对次数。Beta 先验更新后仍属于 Beta 家族，这种配对叫共轭。后验均值是先验均值与样本成功率的加权平均。"/></>
}
