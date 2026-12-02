import {useRef,useState} from 'react'
import {lineProjection,type Vec2} from '../engine/linalg'
import {arrow,clamp,clip,fmt,grid,handle,line,path,plane,text} from '../ui/graphics'
import {Canvas,Formula,Range,Stage,Stat,useTween,type Drag,type Frame} from '../ui/stage'
const a:Vec2=[1,.4], onLine=(t:number):Vec2=>[t,t*.4]
const layout=(w:number,h:number)=>plane(w*.245,h*.62,Math.min(w*.65/5,h/4.7))
export function Projection(){
  const [y,setY]=useState<Vec2>([1.25,1.86]),[offset,setOffset]=useState(-.72)
  const grip=useRef(''),{animate,stop}=useTween()
  const foot=lineProjection(y,a,0).foot,t=foot+offset,{candidate,error}=lineProjection(y,a,t)
  function draw({c,w,h,p}:Frame){
    const cut=w*.65,fr=layout(w,h),pt=fr.xy,O=pt([0,0]),Y=pt(y),C=pt(candidate),F=pt(onLine(foot))
    clip(c,0,0,cut,h,()=>{
      grid(c,fr,cut,h,p);line(c,[pt(onLine(-8)),pt(onLine(8))],p.teal,2)
      line(c,[Y,F],p.muted,1,[3,4]);arrow(c,O,Y,p.teal);arrow(c,C,Y,p.gold)
      handle(c,Y,p.teal,p.bg);handle(c,C,p.gold,p.bg)
      text(c,'y',Y[0]+9,Y[1]-12,p.teal,19,'left',true);text(c,'t a₁',C[0]+6,C[1]+18,p.gold,15,'left',true)
      text(c,'Col(A)',8,pt(onLine(fr.value(8,0)[0]))[1]-14,p.teal,14,'left',true)
      if(Math.abs(offset)<.012){
        const side=y[1]>=candidate[1]?1:-1,d=9/Math.hypot(1,.4),u:Vec2=[d,-.4*d],v:Vec2=[-.4*d*side,-d*side]
        line(c,[[F[0]+u[0],F[1]+u[1]],[F[0]+u[0]+v[0],F[1]+u[1]+v[1]],[F[0]+v[0],F[1]+v[1]]],p.ink,1.7)
      }
    })
    line(c,[[cut,0],[cut,h]],p.strong)
    const margin=w<480?9:22,x0=cut+margin,x1=w-margin,y0=h*.79,y1=h*.23
    const radius=Math.max(2,Math.abs(offset)+.3),vmax=lineProjection(y,a,foot+radius).error*1.12
    const chart=(b:number):Vec2=>[x0+(b-foot+radius)/(2*radius)*(x1-x0),y0-lineProjection(y,a,b).error/vmax*(y0-y1)]
    text(c,'误差平方', (x0+x1)/2,34,p.soft,w<480?11:14,'center')
    line(c,[[x0,y1],[x0,y0],[x1,y0]],p.strong)
    line(c,path(70,s=>chart(foot+(2*s-1)*radius)),p.violet,2.5)
    const P=chart(t);line(c,[[P[0],y0],P],p.gold,1,[3,3]);handle(c,P,p.gold,p.bg)
    text(c,'t',x1,y0+17,p.soft,16,'center',true);text(c,'最优',chart(foot)[0],y0+17,p.soft,11,'center')
  }
  const drag:Drag=(kind,x,py,w,h)=>{
    const fr=layout(w,h),pt=fr.xy,near=(v:Vec2)=>Math.hypot(pt(v)[0]-x,pt(v)[1]-py)
    if(kind==='up'){grip.current='';return}
    if(kind==='down'){grip.current=near(y)<23?'y':near(candidate)<25?'t':'';if(grip.current)stop()}
    const v=fr.value(clamp(x,10,w*.65-10),clamp(py,15,h-15))
    if(grip.current==='y')setY(v)
    if(grip.current==='t')setOffset(clamp(lineProjection(v,a,0).foot-foot,-1.6,1.6))
  }
  const toward=(goal:number)=>animate(s=>setOffset(offset+(goal-offset)*s))
  return <><Stage title="落在直线上的最近点" caption="拖动蓝色目标或直线上的琥珀色候选点。右图的小球与候选点共用同一个系数 t。" canvas={<Canvas draw={draw} drag={drag} label="左侧正交投影与右侧同步的误差抛物线"/>}
  telemetry={<><Stat label="候选系数 t" value={fmt(t)}/><Stat label="误差平方" value={fmt(error)} color="var(--accent-amber)"/><Stat label="垂足系数" value={fmt(foot)}/></>}
  controls={<Range label="相对垂足的偏移" min={-1.6} max={1.6} step={.01} digits={2} value={offset} onChange={n=>{stop();setOffset(n)}}/>}
  steps={[['① 拖动目标 y 观察垂足跟踪',()=>animate(s=>{setY([y[0]+(-.45-y[0])*s,y[1]+(1.55-y[1])*s]);setOffset(offset*(1-s))})],['② 偏离垂足看误差平方升高',()=>toward(1.12)],['③ 一键吸附到最优垂足',()=>toward(0)]]}/>
  <Formula tex={String.raw`\begin{gathered}\htmlClass{teal}{\hat y}=A\hat x,\quad \htmlClass{gold}{e}=y-\hat y\\ A^\top \htmlClass{gold}{e}=0,\quad \hat x=\arg\min_x\|y-Ax\|_2^2\end{gathered}`} symbols={[['teal','列空间 · 可拟合的方向'],['gold','残差 e · 从候选点指向目标'],['violet','误差平方曲线']]} note="在最优点，残差与每一列的内积都为零。即使设计矩阵的列重复，垂足仍唯一，但产生它的系数可以有多组。"/></>
}
