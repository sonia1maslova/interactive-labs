import {useMemo,useState} from 'react'
import {runRWMH,runHMC,ess,type Chain,type Point,type Target} from '../engine/mcmc'
import {Canvas,Formula,Modes,Range,Stage,Stat,type Frame} from '../ui/stage'
import {path,line} from '../ui/graphics'
import {plot,whole,split,type Box} from '../ui/plot'
import {usePlayback} from '../ui/playback'
const total=480
function terrain(f:Frame,box:Box,chain:Chain,pos:number,target:Target,name:string,ink:string){
  const a=plot(f,box,-3.6,3.6,-3.4,4.1,name,'参数 x','y')
  for(const level of [.75,1.5,2.25,3]){
    const contour=path(100,u=>{
      const angle=u*2*Math.PI,z=level*Math.cos(angle),v=level*Math.sin(angle)
      return target==='canyon'?[z,.92*z+Math.sqrt(1-.92**2)*v]:[1.15*z,.55*((1.15*z)**2-1)+.34*v]
    })
    a.trace(contour,f.p.teal,1)
  }
  const completed=Math.floor(pos),bins=Array<number>(24).fill(0)
  for(let i=0;i<completed;i++){
    const x=chain.moves[i].point[0],k=Math.floor((x+3.6)/7.2*bins.length)
    if(k>=0&&k<bins.length)bins[k]++
  }
  const peak=Math.max(1,...bins)
  a.inside(()=>bins.forEach((v,i)=>{
    const left=a.l+i*(a.r-a.l)/bins.length,height=v/peak*(a.bt-a.t)*.14
    f.c.fillStyle=f.p.strong;f.c.fillRect(left,a.bt-height,(a.r-a.l)/bins.length-1,height)
  }))
  const recent=chain.moves.slice(Math.max(0,completed-38),completed)
  for(const m of recent){
    if(m.accepted)a.trace(m.path,ink,1.4)
    else if(m.proposal.every(Number.isFinite)){
      const [x,y]=m.proposal
      if(x>=-3.6&&x<=3.6&&y>=-3.4&&y<=4.1)a.inside(()=>{
        const [u,v]=a.xy(x,y);line(f.c,[[u-2.5,v-2.5],[u+2.5,v+2.5]],f.p.red)
        line(f.c,[[u-2.5,v+2.5],[u+2.5,v-2.5]],f.p.red)
      })
    }
  }
  let tip:Point=completed?chain.moves[completed-1].point:[0,0]
  if(completed<chain.moves.length){
    const m=chain.moves[completed],part=(pos-completed)*(m.path.length-1)
    if(m.accepted){
      const j=Math.floor(part),s=part-j,b=m.path[j+1]??m.path[j]
      tip=[m.path[j][0]+s*(b[0]-m.path[j][0]),m.path[j][1]+s*(b[1]-m.path[j][1])]
      a.trace([...m.path.slice(0,j+1),tip],ink,2)
    }
  }
  a.point(...tip,ink,4);a.point(...tip,f.p.bg,1.5)
}
export function Sampling(){
  const [mode,setMode]=useState(2),[target,setTarget]=useState<Target>('canyon'),[scale,setScale]=useState(.8)
  const clock=usePlayback(100,total,24),n=Math.floor(clock.value)
  const chains=useMemo(()=>[runRWMH(target,total,.9*scale),runHMC(target,total,.25*scale)],[target,scale])
  const stats=useMemo(()=>chains.map(chain=>{const rows=chain.moves.slice(0,n);return {ess:ess(rows.map(r=>r.point[0])),rate:rows.filter(m=>m.accepted).length/Math.max(1,n)}}),[chains,n])
  function preset(m:number,t:Target,s:number){setMode(m);setTarget(t);setScale(s);clock.jump(140)}
  return <><Stage title="在同一幅后验地形上行走" caption="青色等高线围出高概率区，琥珀路径显示最近的已接受移动，红叉标记被拒提议，底边直方图累计 x 样本。有效样本量（ESS）按 x 方向的自相关估计；负相关时估计值可超过步数。"
    canvas={<Canvas label="目标等高线、漫步与哈密顿轨迹、拒绝点和边缘直方图" draw={f=>{
      const boxes=mode===2?split(f,.5):[whole(f)]
      boxes.forEach((box,i)=>{const j=mode===2?i:mode;terrain(f,box,chains[j],clock.value,target,j?'HMC · 十二步蛙跳':'Metropolis · 随机漫步',f.p.gold)})
    }}/>}
    telemetry={<>{stats.map((s,j)=>(mode===2||mode===j)&&<Stat key={j} label={(j?'HMC':'MH')+' · ESS / 步数'} value={s.ess.toFixed(0)+' / '+n+' · 接受 '+(100*s.rate).toFixed(0)+'%'}/>)}</>}
    controls={<><Modes label="采样器" names={['Metropolis 漫步','HMC 哈密顿','并排对比']} value={mode} onChange={setMode}/><Modes label="目标地形" names={['相关峡谷','香蕉弯道']} value={Number(target==='banana')} onChange={v=>setTarget(v?'banana':'canyon')}/><Range label="步长缩放" min={.15} max={1.8} step={.05} digits={2} value={scale} onChange={setScale}/></>}
    playback={<button onClick={clock.toggle}>{clock.playing?'Ⅱ 暂停轨迹':'▶ 播放轨迹'}</button>}
    steps={[[ '① 漫步受困于相关峡谷',()=>preset(0,'canyon',.35)],['② HMC 沿动量横穿弯道',()=>preset(1,'banana',.75)],['③ 大步长带来更多拒绝',()=>preset(1,'banana',1.8)]]}/>
    <Formula tex={String.raw`\begin{aligned}H(q,p)&=\htmlClass{teal}{U(q)}+\tfrac12\htmlClass{gold}{p^\top M^{-1}p}\\ \dot q&=p,\qquad\dot p=-\nabla_q U(q)\end{aligned}`} symbols={[['teal','U(q) · 目标地形'],['gold','p · 轨迹的动量'],['red','× · 拒绝提议']]} note="位置 q 代表模型参数，U 是对数后验取负，p 是每轮重新抽取的动量。此处质量矩阵 M 为单位阵。蛙跳积分后还要按能量变化决定是否接受；被拒时保留原位置。图中按转移次数比较，HMC 每次转移还要计算多次梯度。"/></>
}
