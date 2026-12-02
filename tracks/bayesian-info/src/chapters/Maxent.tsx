import {useMemo,useState} from 'react'
import {maxent,xGrid,type Constraint} from '../engine/maxent'
import {dot} from '../engine/numeric'
import {Canvas,Stage,Stat,Range,Modes,Formula} from '../ui/stage'
import {line,text} from '../ui/graphics'
import {plot,split} from '../ui/plot'
const modes:Constraint[]=['range','mean','mean_var']
export function Maxent(){
  const [mode,setMode]=useState(2),[mu,setMu]=useState(4.4),[alpha,setAlpha]=useState(.42)
  const m=useMemo(()=>maxent(modes[mode],mu,1.44,alpha),[mode,mu,alpha])
  const mean=dot(xGrid,m.optimum),sd=Math.sqrt(dot(m.optimum,xGrid.map(x=>(x-mean)**2)))
  function preset(i:number,m:number,a:number){setMode(i);setMu(m);setAlpha(a)}
  return <><Stage title="同一组约束，可以容纳多少种分布？" caption="每个刻度代表一个可能结果。琥珀线给出最大熵解，青色虚线加入额外偏好，绿点标出离散概率。绿色竖线指示当前约束的均值，细虚线指示均值两侧一个标准差。"
    canvas={<Canvas label="最大熵与可行扰动的概率质量、熵及 KL 差" draw={f=>{
      const [left,right]=split(f,.69),{c,p}=f,peak=Math.max(...m.optimum,...m.perturbed)*1.16
      const a=plot(f,left,0,10,0,peak,'概率质量','刻度 x')
      if(mode){a.trace([[mean,0],[mean,peak*.98]],p.green,1.4,[4,3])
        if(mode===2)for(const x of [mean-sd,mean+sd])a.trace([[x,0],[x,peak*.88]],p.green,.8,[1,4])}
      a.trace(xGrid.map((x,i)=>[x,m.optimum[i]]),p.gold,3)
      a.trace(xGrid.map((x,i)=>[x,m.perturbed[i]]),p.teal,2,[4,3])
      xGrid.forEach((x,i)=>{if(i%8===0)a.point(x,m.perturbed[i],p.green,1.9)})
      text(c,'熵 · nat',right.x+14,right.y+15,p.ink,13)
      const l=right.x+16,w=right.w-34,t=right.y+right.h*.31
      ;[[m.hStar,p.gold,'最大熵'],[m.h,p.teal,'扰动后']].forEach((row,i)=>{
        const [v,color,name]=row as [number,string,string],y=t+i*Math.min(61,right.h*.28)
        text(c,name,l,y-13,p.soft,11);text(c,v.toFixed(3),l+w,y-13,color,12,'right')
        line(c,[[l,y],[l+w,y]],p.grid,6);line(c,[[l,y],[l+w*v/Math.log(121),y]],color,6)
      })
      text(c,'差值  '+m.divergence.toFixed(3)+' nat',l,right.y+right.h-16,p.ink,12)
    }}/>}
    telemetry={<><Stat label="最大熵" value={m.hStar.toFixed(4)} color="var(--accent-amber)"/><Stat label="扰动熵" value={m.h.toFixed(4)}/><Stat label="KL 散度" value={m.divergence.toFixed(4)}/></>}
    controls={<><Modes label="已知约束" names={['仅知范围','固定均值 μ','均值与方差']} value={mode} onChange={setMode}/><Range label="额外偏好 α" min={0} max={1} step={.01} digits={2} value={alpha} onChange={setAlpha}/><fieldset disabled={!mode} className="range-field"><Range label="约束均值 μ" min={2.2} max={6.8} step={.1} digits={1} value={mu} onChange={setMu}/></fieldset></>}
    steps={[[ '① 仅知范围：均匀分配',()=>preset(0,5,0)],['② 固定均值：指数倾斜',()=>preset(1,3.1,0)],['③ 加入额外偏好：熵降等于 KL',()=>preset(2,4.4,1)]]}/>
    <Formula tex={String.raw`\begin{aligned}H(p)&=-\sum_i\htmlClass{green}{p_i}\ln\htmlClass{green}{p_i}\\ H(\htmlClass{gold}{p^*})-H(\htmlClass{teal}{p})&=D_{\rm KL}(\htmlClass{teal}{p}\,\|\,\htmlClass{gold}{p^*})\end{aligned}`} symbols={[['green','pᵢ · 各刻度的概率'],['gold','p* · 最大熵分布'],['teal','p · 可行扰动']]} note="这里的熵针对有限网格，单位为 nat。两条曲线必须满足同一组约束，熵差才等于这个方向的 KL 散度。只知范围时各格等概率。固定均值后，对数概率随刻度线性变化，所以分布呈指数形。在本例中再固定方差，对数概率成为开口向下的二次函数，得到截断的高斯形状。"/></>
}
