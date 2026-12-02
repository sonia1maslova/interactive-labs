import {useState} from 'react'
import {pooling,bestTau} from '../engine/hierarchical'
import {series} from '../engine/numeric'
import {Canvas,Formula,Modes,Range,Stage,Stat,useTween} from '../ui/stage'
import {arrow,line,text} from '../ui/graphics'
import {split,plot,type Box} from '../ui/plot'
const low=.05,high=25,toLog=(v:number)=>Math.log10(v)
const trace=series(121,i=>{const tau=low*(high/low)**(i/120);return {x:toLog(tau),mse:pooling(tau).mse}})
const none=pooling(Infinity).mse,all=pooling(0).mse
export function Hierarchy(){
  const [tau,setTau]=useState(bestTau),[truth,setTruth]=useState(true),tween=useTween(),m=pooling(tau)
  function move(t:number){tween.animate(v=>setTau(tau*(t/tau)**v))}
  function select(i:number){move([low,bestTau,high][i])}
  return <><Stage title="八名被试，各自向群体均值靠近多少？" caption="红色空心点和横线是样本均值及一个标准误。青色实点和横线是收缩后的估计及一个条件后验标准差。琥珀竖线是群体均值，绿色短线是模拟真值。MSE 对八人的平方误差取平均。"
    canvas={<Canvas label="八名被试的收缩箭头、误差线、真实效应与均方误差曲线" draw={f=>{
      const [left,right]=split(f,.68),{c,p}=f
      text(c,'个体效应 · 按试验数排列',left.x+14,left.y+15,p.ink,13)
      const l=left.x+61,r=left.x+left.w-15,t=left.y+35,b=left.y+left.h-29
      const X=(v:number)=>l+(r-l)*(v+7)/21
      line(c,[[X(m.mu),t-6],[X(m.mu),b+3]],p.gold,1.4,[4,3])
      m.rows.forEach((s,i)=>{
        const y=t+(b-t)*i/7
        text(c,'n = '+s.n,l-8,y,p.soft,10,'right')
        line(c,[[l,y],[r,y]],p.grid,.7)
        line(c,[[X(s.y-s.se),y-3],[X(s.y+s.se),y-3]],p.red,1.6)
        const observed=X(s.y),pooled=X(s.estimate)
        if(Math.abs(observed-pooled)>9)arrow(c,[observed,y-2],[pooled,y+2],p.teal,1)
        line(c,[[X(s.estimate-s.sd),y+3],[X(s.estimate+s.sd),y+3]],p.teal,2)
        c.strokeStyle=p.red;c.lineWidth=1.4;c.beginPath();c.arc(observed,y-3,3,0,2*Math.PI);c.stroke()
        c.fillStyle=p.teal;c.beginPath();c.arc(pooled,y+3,3,0,2*Math.PI);c.fill()
        if(truth)line(c,[[X(s.truth),y-6],[X(s.truth),y+6]],p.green,2)
      })
      for(const x of [-5,0,5,10])text(c,String(x),X(x),b+16,p.soft,10,'center')
      const b2:Box={...right,h:right.h-21}
      const a=plot(f,b2,toLog(low),toLog(high),0,Math.max(none,all)*1.13,'估计与真值的均方误差','log₁₀ τ')
      a.trace(trace.map(v=>[v.x,v.mse]),p.teal,2.5)
      a.trace([[toLog(bestTau),0],[toLog(bestTau),pooling(bestTau).mse]],p.gold,1.5,[3,2])
      a.point(toLog(tau),m.mse,p.teal,4)
      text(c,'经验贝叶斯 τ̂ = '+bestTau.toFixed(2),right.x+14,right.y+right.h-12,p.soft,11)
    }}/>}
    telemetry={<><Stat label="群体均值" value={m.mu.toFixed(2)} color="var(--accent-amber)"/><Stat label="当前 MSE" value={m.mse.toFixed(2)}/><Stat label="完全 / 不池化 MSE" value={all.toFixed(2)+' / '+none.toFixed(2)}/><Stat label="对数边际似然" value={m.logLikelihood.toFixed(2)}/></>}
    controls={<><Range label="群体异质性 τ" min={low} max={high} step={.05} digits={2} value={tau} onChange={v=>{tween.stop();setTau(v)}}/><Modes label="池化程度" names={['完全池化近似','层级部分池化','不池化近似']} value={tau<.051?0:tau>24.99?2:1} onChange={select}/><label className="check"><input type="checkbox" checked={truth} onChange={e=>setTruth(e.target.checked)}/>显示真实潜值</label></>}
    steps={[[ '① 不池化：观察 n=4 的估计',()=>{setTruth(true);select(2)}],['② 完全池化：个体差异消失',()=>select(0)],['③ 部分池化：按精度借力',()=>{setTruth(true);select(1)}]]}/>
    <Formula tex={String.raw`\begin{aligned}\hat\theta_j&=\htmlClass{teal}{w_j}y_j+(1-\htmlClass{teal}{w_j})\htmlClass{gold}{\hat\mu}\\ \htmlClass{teal}{w_j}&=\frac{\tau^2}{\tau^2+\htmlClass{red}{\sigma_j^2}}\end{aligned}`} symbols={[['teal','wⱼ · 个体数据权重'],['gold','μ̂ · 群体均值'],['red','σⱼ · 测量标准误']]} note="群体均值用 1/(τ²+σⱼ²) 作权重。此处用边际似然估计 τ，并将群体均值和 τ 代入，因此误差线以这些估计为条件。经验贝叶斯选 τ 时只看观测；本组模拟保留了真值，才能另行核算 MSE。"/></>
}
