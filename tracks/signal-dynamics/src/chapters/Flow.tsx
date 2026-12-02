import {useMemo,useRef,useState} from 'react'
import {cubic,recovery,equilibrium,eigenvalues,field,rk4Step,trajectory,hopfCurrent,orbitAmplitude,memoryStep,potential,type Point} from '../engine/dynamics'
import {series} from '../engine/fft'
import {axis,chart,note,panels,type Box} from '../ui/plot'
import {circle,line,text} from '../ui/graphics'
import {Canvas,Range,Stage,Stat,Modes,Formula,cssColor,type Frame,type Drag} from '../ui/stage'

type Orbit={state:Point;history:Point[]}
function orbit(initial:Point,I:number,warmup=0):Orbit {
  const history=[initial,...trajectory(initial,I,warmup)]
  return {state:history[history.length-1],history}
}
function advance(o:Orbit,I:number,steps:number){
  for(let i=0;i<steps;i++){o.state=rk4Step(o.state,I);o.history.push(o.state)}
  if(o.history.length>820)o.history.splice(0,o.history.length-820)
}
function clock(){
  let previous=0,fraction=0
  return (time:number)=>{
    if(!previous){previous=time;return 0}
    const dt=Math.min(.08,Math.max(0,(time-previous)/1000));previous=time
    fraction+=dt*180;const steps=Math.floor(fraction);fraction-=steps
    return steps
  }
}
const planeX=axis(-2.4,2.4,[-2,-1,0,1,2]),planeY=axis(-.9,2.1,[-.5,0,.5,1,1.5,2])
function plane(f:Frame,box:Box,I:number,background:boolean|'arrows',orbits:Orbit[],colors:string[]){
  const {c,p}=f,g=chart(f,box,'相平面 · 电压 v / 恢复量 w',planeX,planeY)
  if(background){
    const sx=(g.right-g.left)/4.8,sy=(g.bottom-g.top)/3
    g.within(()=>{
      c.beginPath()
      for(let v=-2.25;v<2.4;v+=.32)for(let w=-.8;w<2.1;w+=.25){
        const [dv,dw]=field(v,w,I),[x,y]=g.scale(v,w),norm=Math.hypot(dv*sx,dw*sy)||1
        const dx=dv*sx/norm,dy=-dw*sy/norm
        c.moveTo(x-3*dx,y-3*dy);c.lineTo(x+3*dx,y+3*dy)
        c.lineTo(x+dx-1.3*dy,y+dy+1.3*dx)
      }
      c.strokeStyle=p.strong;c.lineWidth=.85;c.stroke()
    })
    if(background!=='arrows'){
      const vs=series(151,i=>-2.4+4.8*i/150)
      g.curve(vs,vs.map(v=>cubic(v,I)),p.teal,1.6);g.curve(vs,vs.map(recovery),p.gold,1.6)
    }
  }
  g.within(()=>{
    orbits.forEach((o,i)=>{line(c,o.history.map(([v,w])=>g.scale(v,w)),colors[i],1.8);circle(c,...g.scale(...o.state),4,colors[i])})
    const star=g.scale(...equilibrium(I));circle(c,...star,4,p.bg);circle(c,...star,4,p.ink,false,1.6)
  })
  return g
}
export function PhasePlane(){
  const [I,setI]=useState(.10),[show,setShow]=useState(true),[origin,setOrigin]=useState<Point>([.4,-.3])
  const [revision,newRun]=useState(0),warmup=useRef(260)
  const flow=useMemo(()=>({o:orbit(origin,I,warmup.current),tick:clock()}),[origin,I,revision])
  const geometry=useRef<ReturnType<typeof chart>|null>(null),eq=equilibrium(I),ev=eigenvalues(eq[0])
  function reset(current:number,start:Point,pre=0){warmup.current=pre;setI(current);setOrigin(start);newRun(v=>v+1)}
  const drag:Drag=(kind,x,y)=>{
    const g=geometry.current
    if(kind==='up'||!g||x<g.left||x>g.right||y<g.top||y>g.bottom)return
    reset(I,g.unscale(x,y))
  }
  function draw(f:Frame){
    const {w,h,p,c}=f,[a,b]=panels(w,h,.60)
    advance(flow.o,I,flow.tick(f.time))
    geometry.current=plane(f,a,I,show,[flow.o],[p.violet])
    const g=chart(f,b,'同步电压 · 最近 48 个时间单位',axis(-48,0,[-48,-24,0]),axis(-2.2,2.2,[-2,0,2]))
    const history=flow.o.history.slice(-801)
    g.trace(history.map(v=>v[0]),.06,p.violet,1.9,-.06*(history.length-1))
    circle(c,...g.scale(0,flow.o.state[0]),3.4,p.violet)
    note(f,'v = '+flow.o.state[0].toFixed(2),g.right-3,g.top+10,p.violet,'right')
  }
  return <><Stage title="从一个初始状态放开轨迹" canvas={<Canvas label="可点击或拖动的相平面、零倾线和同步电压记录" continuous draw={draw} drag={drag}/>}
    telemetry={<><Stat label="平衡点 (v*, w*)" value={'('+eq.map(v=>v.toFixed(3)).join(', ')+')'}/><Stat label="最大特征值实部" value={Math.max(...ev.real).toFixed(3)} color={cssColor.gold}/><Stat label="局部状态" value={ev.trace<0?'稳定':'失稳'} color={cssColor.violet}/></>}
    caption={'当前起点 ('+origin.map(v=>v.toFixed(2)).join(', ')+')。淡箭头给出变化方向，青线和金线分别表示电压与恢复变量的变化率为零。空心圆是平衡点。点击或拖动图内起点，紫点与电压曲线同步更新，时间为模型单位。'}
    controls={<><Range label="输入电流 I" min={0} max={.9} step={.01} digits={2} value={I} onChange={v=>reset(v,origin,100)}/><button onClick={()=>setShow(!show)} aria-pressed={show}>零倾线与向量场 {show?'开':'关'}</button><button onClick={()=>reset(I,[.45,eq[1]])}>触发兴奋脉冲</button></>}
    steps={[[ '① 低电流，看放电后恢复',()=>{setShow(true);reset(.1,[.5,-.35])}],['② 换一个起点，再拖动紫点',()=>reset(.1,[-.1,-.38])],['③ 高电流，观察持续放电',()=>{setShow(true);reset(.55,[eq[0]+.12,.1],540)}]]}/>
    <Formula tex={String.raw`\dot v=\htmlClass{teal}{v-v^3/3-w+I},\qquad \tau\dot w=\htmlClass{gold}{v+a-bw}`} symbols={[['teal','电压零倾线'],['gold','恢复零倾线'],['violet','状态轨迹与电压']]} note="这里 a = 0.7，b = 0.8，τ = 12.5。令两个变化率同时等于零便得到平衡点；特征值的实部决定小扰动在局部衰减还是增长。轨迹用四阶 Runge–Kutta 法积分。"/></>
}
export function LimitCycle(){
  const [mode,setMode]=useState(0),[I,setI]=useState(.55),[r,setR]=useState(1),[run,restart]=useState(0)
  const warm=useRef(460),telemetry=useRef<HTMLOutputElement>(null)
  const flow=useMemo(()=>{
    const [v,w]=equilibrium(I)
    return {inside:orbit([v+.08,w],I,warm.current),outside:orbit([1.9,-.5],I,warm.current),tick:clock()}
  },[I,run])
  const amplitudes=useMemo(()=>series(61,i=>{const cur=i*.015,[v,w]=equilibrium(cur);return orbitAmplitude([v+.08,w],cur)}),[])
  const currentAmplitude=useMemo(()=>{const [v,w]=equilibrium(I);return orbitAmplitude([v+.08,w],I)},[I])
  const memory=useRef({x:-1,previous:0,history:[] as Point[],t:0,pulseEnd:0,sign:1,displayAt:0})
  function pulse(sign:number){
    const m=memory.current
    m.sign=sign;m.pulseEnd=performance.now()+600
  }
  function setFlow(value:number,history=0){warm.current=history;setI(value);restart(v=>v+1)}
  function launchMemory(){memory.current={x:-Math.sqrt(r),previous:0,history:[],t:0,pulseEnd:0,sign:1,displayAt:0};setMode(1);pulse(1)}
  function draw(f:Frame){
    const {w,h,c,p}=f,[a,b]=panels(w,h,.57)
    if(mode===0){
      const steps=flow.tick(f.time)
      advance(flow.inside,I,steps);advance(flow.outside,I,steps)
      plane(f,a,I,'arrows',[flow.inside,flow.outside],[p.teal,p.gold])
      const g=chart(f,b,'长期峰峰值 · 输入电流 I',axis(0,.9,[0,.3,.6,.9]),axis(0,4.4,[0,2,4]))
      g.trace(amplitudes,.015,p.violet,2);g.ruleX(hopfCurrent,p.muted)
      circle(c,...g.scale(I,currentAmplitude),4,p.violet)
      const pt=g.scale(hopfCurrent,0);note(f,'I꜀ ≈ 0.3313',pt[0],g.top+10,p.soft,'center')
    }else{
      const m=memory.current,previous=m.previous||f.time,dt=Math.min(.08,Math.max(0,(f.time-previous)/1000))
      m.previous=f.time
      const steps=Math.max(1,Math.ceil(dt/.008))
      for(let i=0;i<steps;i++){
        const t=f.time-(1-(i+.5)/steps)*dt*1000, input=t<m.pulseEnd?m.sign*5:0
        m.x=memoryStep(m.x,r,input,dt/steps,.0006*Math.sin(53*m.t))
        m.t+=dt/steps
      }
      const input=f.time<m.pulseEnd?m.sign*5:0
      m.history.push([m.t,m.x]);while(m.history.length>1&&m.history[0][0]<m.t-8)m.history.shift()
      const g=chart(f,a,'势能 U(x) · 当前状态 x',axis(-2,2,[-2,-1,0,1,2]),axis(input?-12:-.8,input?12:2.4,input?[-8,0,8]:[-.5,0,1,2]))
      const xs=series(201,i=>-2+i*.02)
      g.curve(xs,xs.map(x=>potential(x,r,input)),p.teal,2.3)
      circle(c,...g.scale(m.x,potential(m.x,r,input)),6,p.gold)
      const trace=chart(f,b,'记忆状态 · 最近 8 秒',axis(-8,0,[-8,-4,0]),axis(-2.2,2.2,[-2,0,2]))
      line(c,m.history.map(([t,x])=>trace.scale(t-m.t,x)),p.gold,2);circle(c,...trace.scale(0,m.x),3.5,p.gold)
      text(c,'h = '+input.toFixed(1),g.right-5,g.top+10,p.soft,12,'right')
      if(f.time>=m.displayAt&&telemetry.current){telemetry.current.textContent='h = '+input.toFixed(1)+'  ·  x = '+m.x.toFixed(3);m.displayAt=f.time+80}
    }
  }
  return <><Stage title={mode?'短脉冲过后，状态停在哪一侧？':'从环内、环外同时出发'} canvas={<Canvas label="极限环双轨迹与分岔曲线，或势阱与记忆轨迹" draw={draw} continuous/>}
    telemetry={mode?<><Stat label="脉冲时长" value="0.60 s" color={cssColor.gold}/><output ref={telemetry} aria-label="输入和记忆状态"/></>:<><Stat label="Hopf 阈值 I꜀" value={hopfCurrent.toFixed(4)}/><Stat label="长期峰峰值" value={currentAmplitude.toFixed(3)} color={cssColor.violet}/></>}
    caption={mode?'点击正或负脉冲，观察金点跨过中央势垒。输入持续 0.60 秒后自动归零。右图记录相同状态的时间轨迹。':'青线从平衡点附近出发，金线从远处出发。右图用相同近点初态逐个扫描电流，丢弃过渡段后测量峰峰值。临界附近收敛慢，曲线受有限积分时长影响。'}
    controls={<><Modes label="动力学模式" names={['Hopf 极限环','双稳态工作记忆']} value={mode} onChange={m=>{if(m===1)memory.current.previous=0;setMode(m)}}/>
      {mode?<Range label="自激励 r" min={.4} max={1.5} step={.05} digits={2} value={r} onChange={setR}/>:<Range label="输入电流 I" min={0} max={.9} step={.01} digits={2} value={I} onChange={v=>setFlow(v,150)}/>}
      {mode?<div className="modes" role="group" aria-label="施加 0.6 秒脉冲"><button onClick={()=>pulse(1)}>正脉冲 +</button><button onClick={()=>pulse(-1)}>负脉冲 −</button></div>:<button onClick={()=>setFlow(I)}>内外双轨齐发</button>}</>}
    steps={[[ '① 低电流，观察回到静息点',()=>{setMode(0);setFlow(.1)}],['② 越过阈值，追踪两条轨道',()=>{setMode(0);setFlow(.55,230)}],['③ 撤去脉冲，查看记忆状态',launchMemory]]}/>
    <Formula tex={String.raw`\mathrm{tr}\,J(I_c)=0,\qquad \dot x=-\frac{\mathrm d\htmlClass{teal}{U}}{\mathrm dx}=\htmlClass{gold}{rx}-x^3+h(t)`} symbols={[['teal','势能曲线 U'],['gold','势阱中的状态'],['violet','轨道峰峰值']]} note="本模型在下方 Hopf 临界点的行列式为正，雅可比矩阵的迹变号。双稳态模型满足 r > 0，撤去输入后有两个稳定点 ±√r。只有足以跨过两个吸引域分界的脉冲才能翻转状态。"/></>
}
