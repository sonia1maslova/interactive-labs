import {useEffect,useMemo,useRef,useState} from 'react'
import {apply2,dot,matrixExp2,mul,rotation,transpose,type Mat2,type Vec2} from '../engine/linalg'
import {arrow,clamp,circle,fmt,grid,handle,line,plane,text} from '../ui/graphics'
import {Canvas,Formula,Modes,Range,Stage,Stat,useTween,type Drag,type Frame} from '../ui/stage'
const tilt=.43,Q=rotation(tilt)
const aligned=(a:number,b:number)=>mul(mul(Q,[[a,0],[0,b]]),transpose(Q)) as Mat2
const flows=[aligned(-.45,-1.25),aligned(.59,-.91),[[-.29,-1.48],[1.48,-.29]] as Mat2]
const labels=['稳定汇点 λ₁,λ₂<0','双曲鞍点 λ₁>0,λ₂<0','振荡螺旋 α±iω']
const layout=(w:number,h:number)=>plane(w*.5,h*.53,Math.min(w/6.7,h/4.9))
const unit=(theta:number):Vec2=>[Math.cos(theta),Math.sin(theta)]
export function Eigen(){
  const [mode,setMode]=useState(0),[preset,setPreset]=useState(0),[theta,setTheta]=useState(1.02),[seed,setSeed]=useState<Vec2>([1.35,.92]),[playing,setPlaying]=useState(true)
  const dragActive=useRef(false),clock=useRef(0),prev=useRef(0),{animate,stop}=useTween()
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const A=flows[preset],nearest=tilt+Math.round((theta-tilt)/(Math.PI/2))*Math.PI/2
  const locked=preset!==2 && Math.abs(nearest-theta)<.042
  const v=unit(locked?nearest:theta),av=apply2(A,v),angle=Math.acos(clamp(dot(v,av)/Math.hypot(...av),-1,1))*180/Math.PI
  useEffect(()=>{clock.current=0;prev.current=0},[preset,mode])
  const tracks=useMemo(()=>{
    const particles=Array.from({length:23},(_,i)=>[2.65*Math.cos(i*2.39996),2.15*Math.sin(i*2.39996)] as Vec2)
    const exp=Array.from({length:101},(_,k)=>matrixExp2(A,k*.04))
    return [...particles,seed].map(start=>exp.map(m=>apply2(m,start)))
  },[A,seed])
  function draw({c,w,h,p,time}:Frame){
    const fr=layout(w,h),pt=fr.xy,O=pt([0,0]);grid(c,fr,w,h,p)
    if(preset!==2){
      for(const a of [tilt,tilt+Math.PI/2]){
        const d=unit(a)
        line(c,[pt([-9*d[0],-9*d[1]]),pt([9*d[0],9*d[1]])],p.violet,1.4,[6,5])
      }
    }
    if(mode===0){
      circle(c,...O,fr.unit,p.strong,false)
      if(locked)line(c,[pt([-5*v[0],-5*v[1]]),pt([5*v[0],5*v[1]])],p.violet,2.8)
      arrow(c,O,pt(v),p.teal,3);arrow(c,O,pt(av),p.gold,3);handle(c,pt(v),p.teal,p.bg)
      text(c,'v',pt(v)[0]+10,pt(v)[1]-9,p.teal,18,'left',true);text(c,'Av',pt(av)[0]+8,pt(av)[1]-10,p.gold,18,'left',true)
    }else{
      if(playing&&!reduced&&prev.current)clock.current+=Math.min(80,time-prev.current)/1000
      prev.current=time
      tracks.forEach((track,i)=>{
        const last=i===tracks.length-1, color=last?p.gold:p.teal
        c.save();c.globalAlpha=last?1:.44;line(c,track.map(pt),color,last?2.8:1.1)
        const progress=last?clock.current%4:(clock.current+i*.337)%4
        const pos=apply2(matrixExp2(A,progress),track[0])
        circle(c,...pt(pos),last?4.4:2.4,color);c.restore()
      })
      handle(c,pt(seed),p.gold,p.bg);text(c,'x₀',pt(seed)[0]+11,pt(seed)[1]-9,p.gold,17,'left',true)
    }
  }
  const drag:Drag=(kind,x,y,w,h)=>{
    if(kind==='up'){dragActive.current=false;return}
    const fr=layout(w,h), xy=fr.xy(mode===0?v:seed)
    if(kind==='down')dragActive.current=Math.hypot(x-xy[0],y-xy[1])<27
    if(!dragActive.current)return
    stop();const point=fr.value(x,y)
    if(mode===0)setTheta((Math.atan2(point[1],point[0])+Math.PI*2)%(Math.PI*2))
    else setSeed([clamp(point[0],-2.8,2.8),clamp(point[1],-2.1,2.1)])
  }
  function flow(i:number){stop();setPreset(i);setMode(1);setPlaying(true);prev.current=0;clock.current=0}
  return <><Stage title={mode===0?'转动探针，寻找不变的直线':'从一个初始状态出发'} caption={mode===0?'拖动圆环上的蓝色探针。蓝、金箭头共线时，紫色不变直线会加亮，负特征值把箭头翻向另一侧。':'金色圆环是可拖动的初始状态。每条轨迹上的点均由矩阵指数计算，运动方向表示时间增加。'}
    canvas={<Canvas draw={draw} drag={drag} continuous={mode===1&&playing&&!reduced} label="特征向量探测仪与可拖动种子的线性动力流"/>}
    telemetry={mode===0?<><Stat label="夹角" value={fmt(angle,1)+'°'}/><Stat label="不变直线" value={locked?'已锁定　λ = '+fmt(dot(v,av)):preset===2?'无实特征方向':'转动探针'}/></>:<><Stat label="系统" value={['稳定汇点','双曲鞍点','振荡螺旋'][preset]}/><Stat label="x₀" value={'('+fmt(seed[0])+', '+fmt(seed[1])+')'} color="var(--accent-amber)"/></>}
    controls={<><Modes label="动力学视图" names={['旋转探测仪','连续动力流']} value={mode} onChange={v=>{stop();setMode(v);prev.current=0}}/>
    <label className="select">系统 <select value={preset} onChange={e=>{stop();setPreset(+e.target.value)}}>{labels.map((s,i)=><option value={i} key={s}>{s}</option>)}</select></label>
    {mode===0?<Range label="探针方向 θ" min={0} max={360} value={theta*180/Math.PI} onChange={n=>{stop();setTheta(n*Math.PI/180)}}/>:<button onClick={()=>{prev.current=0;setPlaying(!playing)}}>{playing?'Ⅱ 暂停':'▶ 播放'}</button>}</>}
    steps={[['① 对准不变方向',()=>{setMode(0);setPreset(0);animate(t=>setTheta(theta+(tilt-theta)*t))}],['② 鞍点的一进一出',()=>flow(1)],['③ 追踪衰减的螺旋',()=>flow(2)]]}/>
    <Formula tex={String.raw`\begin{gathered} A\htmlClass{teal}{v}=\htmlClass{violet}{\lambda}\htmlClass{teal}{v}\\ \dot x=Ax\quad\Longrightarrow\quad x(t)=e^{At}\htmlClass{gold}{x_0}\end{gathered}`} symbols={[['teal','探针 v ／状态轨迹'],['violet','特征值 λ 与不变直线'],['gold','变换后 Av ／选定初值 x₀']]} note="对常系数系统，实特征方向上的振幅按 exp(λt) 变化。负实部使振幅衰减，非零虚部带来旋转。螺旋预设在实平面内没有特征向量。"/></>
}
