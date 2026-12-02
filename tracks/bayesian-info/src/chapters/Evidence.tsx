import {useMemo,useState} from 'react'
import {evidence,savageDickey,predict} from '../engine/modelcomp'
import {normalLog} from '../engine/numeric'
import {Canvas,Formula,Modes,Range,Stage,Stat} from '../ui/stage'
import {line,text} from '../ui/graphics'
import {plot,split,whole} from '../ui/plot'
export function Evidence(){
  const [view,setView]=useState(0),[s,setS]=useState(2),[effect,setEffect]=useState(.55)
  const m=useMemo(()=>evidence(effect,s),[effect,s]),bf=savageDickey(effect,s)
  const best=m.scores.reduce((a,b)=>a.logEvidence>b.logEvidence?a:b)
  function preset(i:number,w:number,v:number){setView(i);setS(w);setEffect(v)}
  return <><Stage title={view?'在零效应处比较两个密度高度':'最佳拟合与平均证据'} caption={view?'固定观测均值的标准误为 0.25。两根针分别标出先验和后验在零点的密度，两者相除得到 BF₁₀。横轴只展示零点附近的区域。':'琥珀横线是最大对数似然，青色横线是对数证据，二者共用横轴。间距越大，对参数取平均带来的折减越多。拟合图中，灰实线、青实线、琥珀虚线分别是一、二、五次曲线。'}
    canvas={<Canvas label="嵌套多项式模型的对数证据与拟合，或零点密度的 Savage–Dickey 比值" draw={f=>{
      const {p,c}=f
      if(view){
        const prior=(x:number)=>Math.exp(normalLog(x,0,s*s)),post=(x:number)=>Math.exp(normalLog(x,bf.mu,bf.sd**2))
        const limit=Math.max(1.3,Math.min(3.5,s*2)),peak=1.19*Math.max(prior(0),post(bf.mu))
        const a=plot(f,whole(f),-limit,limit,0,peak,'零点的两根密度针','效应 θ','密度')
        a.curve(prior,p.muted,2,[5,3]);a.curve(post,p.teal,3)
        a.trace([[0,0],[0,bf.prior]],p.muted,5);a.trace([[0,0],[0,bf.post]],p.teal,1.5,[2,2])
        a.point(0,bf.prior,p.muted,4,false);a.point(0,bf.post,p.teal,2.7)
      }else{
        const [left,right]=split(f,.56),lo=Math.floor((Math.min(...m.scores.map(v=>v.logEvidence))-2)/5)*5
        const hi=Math.ceil((Math.max(...m.scores.map(v=>v.logMax))+2)/5)*5
        const leftX=left.x+40,rightX=left.x+left.w-18,X=(v:number)=>leftX+(v-lo)/(hi-lo)*(rightX-leftX)
        text(c,'三个模型 · 对数评分',left.x+14,left.y+15,p.ink,13)
        const top=left.y+39,bottom=left.y+left.h-37,dy=(bottom-top)/3
        m.scores.forEach((v,i)=>{
          const y=top+dy*(i+.45),gap=Math.min(8,dy*.2)
          text(c,['M₁','M₂','M₃'][i],leftX-7,y,p.ink,12,'right')
          for(const [score,color,offset] of [[v.logMax,p.gold,-gap],[v.logEvidence,p.teal,gap]] as const){
            line(c,[[leftX,y+offset],[X(score),y+offset]],color,4)
            c.fillStyle=color;c.fillRect(X(score)-2,y+offset-3,4,6)
          }
        })
        line(c,[[leftX,bottom],[rightX,bottom]],p.strong)
        for(let i=0;i<=3;i++){const v=lo+(hi-lo)*i/3;text(c,v.toFixed(0),X(v),bottom+12,p.soft,10,'center')}
        text(c,'低 ← 对数评分 → 高',rightX,bottom+26,p.soft,10,'right')
        const a=plot(f,right,-1.55,1.55,-.7,3.45,'观测与最佳拟合','刺激强度 x')
        m.data.forEach(v=>a.point(v.x,v.y,p.muted,2.5))
        m.scores.forEach((v,i)=>a.curve(x=>predict(v.mle,x),[p.muted,p.teal,p.gold][i],i===1?2.5:1.5,i===2?[4,3]:[]))
      }
    }}/>}
    telemetry={view?<><Stat label="先验零点密度" value={bf.prior.toFixed(3)} color="var(--ink-muted)"/><Stat label="后验零点密度" value={bf.post.toFixed(3)}/><Stat label="BF₁₀" value={bf.bf.toFixed(3)+' · '+(bf.bf>1?'偏向 H₁':'偏向 H₀')}/></>:<><Stat label="证据最高" value={['M₁','M₂','M₃'][m.scores.indexOf(best)]}/>{m.scores.map((v,i)=><Stat key={v.d} label={['M₁','M₂','M₃'][i]+' 对数证据'} value={v.logEvidence.toFixed(2)}/>)}</>}
    controls={<><Modes label="模型比较方法" names={['奥卡姆剃刀 M₁–M₃','Savage–Dickey · BF₁₀']} value={view} onChange={setView}/><Range label="先验宽度 s₀" min={.3} max={12} step={.1} digits={1} value={s} onChange={setS}/><Range label={view?'观测平均效应':'真实二次项强度'} min={0} max={.9} step={.01} digits={2} value={effect} onChange={setEffect}/></>}
    steps={[[ '① 五次模型拟合更好，却输掉证据',()=>preset(0,2,.74)],['② 放宽先验，观察证据翻转',()=>preset(1,12,.52)],['③ 由零点高度比读出 BF₁₀',()=>preset(1,.7,.52)]]}/>
    <Formula tex={String.raw`\begin{aligned}\mathrm{BF}_{10}&=\frac{\htmlClass{teal}{p(D\mid H_1)}}{\htmlClass{gold}{p(D\mid H_0)}}\\ &=\frac{\htmlClass{muted}{p(\theta=0\mid H_1)}}{\htmlClass{teal}{p(\theta=0\mid D,H_1)}}\end{aligned}`} symbols={[['teal','p(D | H₁) · 备择模型证据'],['gold','p(D | H₀) · 零模型证据'],['muted','p(0 | H₁) · 先验零点密度'],['teal','p(0 | D,H₁) · 后验零点密度']]} note="BF₁₀ 大于 1 表示数据支持 H₁ 多于 H₀。零点密度比要求两模型嵌套，且对共同参数采用相容先验。这里 H₀ 把位置固定为 0，H₁ 给位置一个有明确宽度的正态先验。"/></>
}
