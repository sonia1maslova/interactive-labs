import {useMemo,useState} from 'react'
import {exactLoo,loo,looData,predict,probeIndex} from '../engine/modelcomp'
import {series} from '../engine/numeric'
import {Canvas,Formula,Range,Stage,Stat} from '../ui/stage'
import {line,text} from '../ui/graphics'
import {plot,split,type Box} from '../ui/plot'
export function Validation(){
  const [degree,setDegree]=useState(5),[delta,setDelta]=useState(1.2),[compare,setCompare]=useState(true)
  const m=useMemo(()=>loo(degree,delta),[degree,delta])
  const scores=useMemo(()=>series(7,i=>exactLoo(looData(delta),i+1)),[delta])
  const k=m.diagnostics[probeIndex].k,probe=m.data[probeIndex]
  function preset(d:number,dy:number){setDegree(d);setDelta(dy);setCompare(true)}
  return <><Stage title="拿掉探测点，再预测一次" caption="青线使用全部观测，琥珀虚线留出圈出的探测点。k̂ 描述重要性权重的尾部；超过 0.7 时，宜直接重拟合核对。右侧评分越高越好。IS 是重要性采样，用原始权重估计留一预测；PSIS 先按拟合的帕累托尾部分布平滑最大的权重。"
    canvas={<Canvas className="loo-canvas" label="完整与留一预测曲线、每点 Pareto 尾形状及各阶的训练与留一得分" draw={f=>{
      const [left,right]=split(f,.59),{p}=f
      const a=plot(f,left,-1.07,1.02,-.7,Math.max(2.15,probe.y+.35),'完整拟合与留一预测','刺激强度 x','反应')
      a.curve(x=>predict(m.model.coeff,x),p.teal,2.5)
      a.curve(x=>predict(m.points[probeIndex].coeff,x),p.gold,2,[5,3])
      m.data.forEach(v=>a.point(v.x,v.y,p.muted,2.5))
      a.point(probe.x,probe.y,k>.7?p.red:p.gold,7,false)
      a.point(probe.x,m.points[probeIndex].leftMean,p.gold,3)
      const upper:Box=compare?{...right,h:right.h*.51}:right
      const b=plot(f,upper,.5,28.5,Math.min(-.1,...m.diagnostics.map(s=>s.k)),Math.max(.95,...m.diagnostics.map(s=>s.k+.15)),'每个观测的 Pareto k̂','观测序号')
      for(const [limit,color] of [[.5,p.gold],[.7,p.red]] as const){b.trace([[1,limit],[28,limit]],color,.9,[3,3]);text(f.c,limit.toFixed(1),b.l+3,b.Y(limit)-6,color,9)}
      m.diagnostics.forEach((s,i)=>{const color=s.k>.7?p.red:s.k>.5?p.gold:p.teal
        b.trace([[i+1,0],[i+1,s.k]],color,1);b.point(i+1,s.k,color,i===probeIndex?3.5:2)})
      if(compare){
        const lower={...right,y:right.y+upper.h,h:right.h-upper.h}
        const lo=Math.min(...scores.flatMap(q=>[q.elpd,q.lppd])),hi=Math.max(...scores.flatMap(q=>[q.elpd,q.lppd])),pad=(hi-lo)*.09+.2
        const g=plot(f,lower,1,7,lo-pad,hi+pad,'训练与留一预测评分','多项式阶数 d')
        for(const [key,color] of [['lppd',p.teal],['elpd',p.gold]] as const){
          g.trace(scores.map((s,i)=>[i+1,s[key]]),color,2)
          g.point(degree,scores[degree-1][key],color,3.5)
        }
        line(f.c,[[right.x+12,lower.y],[right.x+right.w-12,lower.y]],p.grid)
      }
    }}/>}
    telemetry={<><Stat label="探测点 k̂" value={k.toFixed(2)+(k>.7?' · 需核查':'')} color={k>.7?'var(--semantic-danger)':'var(--accent-primary)'}/><Stat label="训练 lppd" value={m.lppd.toFixed(2)}/><Stat label="精确 LOO" value={m.elpd.toFixed(2)} color="var(--accent-amber)"/><Stat label="IS / PSIS" value={m.is.toFixed(2)+' / '+m.psis.toFixed(2)}/></>}
    controls={<><Range label="多项式阶数 d" min={1} max={7} value={degree} onChange={setDegree}/><Range label="探测点偏移 Δy" min={0} max={3.2} step={.05} digits={2} value={delta} onChange={setDelta}/><label className="check"><input type="checkbox" checked={compare} onChange={e=>setCompare(e.target.checked)}/>比较训练与留一评分</label></>}
    steps={[[ '① 七阶拟合：比较训练与留一评分',()=>preset(7,2.35)],['② 拉偏探测点，观察 k̂ 跨过 0.7',()=>preset(5,3)],['③ 恢复干净数据，检验二阶模型',()=>preset(2,0)]]}/>
    <Formula tex={String.raw`\begin{aligned}\widehat{\mathrm{elpd}}_{\rm loo}&=\sum_i\ln\!\int\htmlClass{teal}{p(y_i\mid\theta)}\,\htmlClass{gold}{p(\theta\mid y_{-i})}\,d\theta\\ \htmlClass{red}{\hat k_i>0.7}&\;\Rightarrow\;\text{检查重要性权重}\end{aligned}`} symbols={[['teal','p(yᵢ | θ) · 观测模型'],['gold','p(θ | y₋ᵢ) · 留一后验'],['red','k̂ᵢ · 权重尾部预警']]} note="ELPD 是留出点对数预测密度之和。此处高斯多项式回归可精确删去一行，也可用 800 个后验样本估计。k̂ 高提示重要性近似困难；曲线形状由设计位置与响应偏离共同决定。"/></>
}
