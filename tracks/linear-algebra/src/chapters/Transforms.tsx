import {useRef,useState} from 'react'
import {apply2,det2,rotation,type Mat2,type Vec2} from '../engine/linalg'
import {arrow,clamp,fill,fmt,grid,handle,line,plane,text} from '../ui/graphics'
import {Canvas,Formula,Stage,Stat,cssColor,useTween,type Drag,type Frame} from '../ui/stage'

const identity:Mat2=[[1,0],[0,1]]
const presets:{name:string;A:Mat2}[]=[
  {name:'单位矩阵／重置',A:identity},{name:'旋转 45°',A:rotation(Math.PI/4)},
  {name:'水平剪切',A:[[1,.9],[0,1]]},{name:'压成一条线',A:[[1.15,.86],[.48,.48*.86/1.15]]},
  {name:'镜面反射',A:[[-1,0],[0,1]]},
]
const layout=(w:number,h:number)=>plane(w*.48,h*.55,Math.min(w/7.2,h/4.9))
export function Transforms(){
  const [A,setA]=useState<Mat2>([[1.38,.52],[.34,1.12]]), [preset,setPreset]=useState('custom')
  const target=useRef(A),grip=useRef(-1),{animate,stop}=useTween()
  const morph=(from:Mat2,to:Mat2)=>animate(t=>setA(from.map((row,i)=>row.map((v,j)=>(1-t)*v+t*to[i][j])) as Mat2))
  function choose(i:number){setPreset(String(i));target.current=presets[i].A;morph(A,target.current)}
  const det=det2(A),rank=Math.abs(det)>1e-9?2:A.flat().some(v=>Math.abs(v)>1e-9)?1:0
  function draw({c,w,h,p}:Frame){
    const frame=layout(w,h),pt=frame.xy,tr=(v:Vec2)=>pt(apply2(A,v)),origin=pt([0,0])
    grid(c,frame,w,h,p)
    c.save();c.globalAlpha=.38
    for(let k=-12;k<=12;k++){
      line(c,[tr([k,-18]),tr([k,18])],p.teal,.9)
      line(c,[tr([-18,k]),tr([18,k])],p.teal,.9)
    }c.restore()
    const tile=[origin,tr([1,0]),tr([1,1]),tr([0,1])]
    fill(c,tile,det<0?p.colJ:p.colI,.24);line(c,[...tile,origin],det<0?p.colJ:p.colI,1.3)
    if(det<0){c.save();c.beginPath();c.moveTo(...tile[0]);for(const v of tile.slice(1))c.lineTo(...v);c.closePath();c.clip()
      for(let x=-h;x<w;x+=9) line(c,[[x,h],[x+h,0]],p.colJ,1);c.restore()}
    for(const [v,col,label] of [[[1,0],p.colI,'Aî'],[[0,1],p.colJ,'Aĵ']] as [Vec2,string,string][]){
      const b=tr(v);arrow(c,origin,b,col,3);handle(c,b,col,p.bg);text(c,label,b[0]+10,b[1]-12,col,17,'left',true)
    }
    text(c,'O',origin[0]-12,origin[1]+13,p.soft,14,'left',true)
  }
  const drag:Drag=(kind,x,y,w,h)=>{
    const frame=layout(w,h),v=frame.value(x,y)
    if(kind==='up'){grip.current=-1;return}
    if(kind==='down'){
      const dist=[0,1].map(j=>Math.hypot(v[0]-A[0][j],v[1]-A[1][j])*frame.unit)
      grip.current=Math.min(...dist)<26?(dist[0]<=dist[1]?0:1):-1
      if(grip.current>=0) stop()
    }
    if(grip.current<0)return
    const next=A.map(r=>r.slice()) as Mat2
    next[0][grip.current]=clamp(v[0],-3,3);next[1][grip.current]=clamp(v[1],-2,2)
    target.current=next;setPreset('custom');setA(next)
  }
  return <><Stage title="两根基向量撑起整张网格" caption="拖动两个带圆环的箭头。浅网格记录原位置，深网格和色块显示变换后的坐标与单位面积。" canvas={<Canvas label="可拖动基向量的线性变换网格" draw={draw} drag={drag}/>}
   telemetry={<><Stat label="有向面积 det" value={fmt(det)} color={cssColor.green}/><Stat label="秩" value={String(rank)}/><Stat label="朝向" value={rank<2?'坍缩':det<0?'翻转':'保持'}/></>}
   controls={<><button onClick={()=>morph(identity,target.current)}>▶ 播放变形</button><label className="select">矩阵预设／重置 <select aria-label="矩阵预设" value={preset} onChange={e=>choose(+e.target.value)}><option value="custom" disabled>自由变换</option>{presets.map((v,i)=><option value={i} key={v.name}>{v.name}</option>)}</select></label></>}
   steps={[['① 旋转 45°（面积不变）',()=>choose(1)],['② 水平剪切（形状歪了，面积仍为 1）',()=>choose(2)],['③ 压扁成一条线（det = 0 · 降秩坍缩）',()=>choose(3)]]}/>
  <Formula tex={String.raw` \begin{gathered}T(\mathbf{x})=x_1\htmlClass{colI}{A\hat{\imath}}+x_2\htmlClass{colJ}{A\hat{\jmath}}\\ \det(A)=\text{有向面积缩放倍数}\end{gathered}`} symbols={[['colI','第一列 · 横向基向量的落点'],['colJ','第二列 · 纵向基向量的落点']]} note="列向量给出两条新坐标轴。行列式的绝对值是面积倍数，负号表示朝向翻转。秩数的是仍然独立的方向数。"/></>
}
