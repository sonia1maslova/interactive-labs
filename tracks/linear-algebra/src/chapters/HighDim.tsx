import {useRef,useState} from 'react'
import {prepareGeometry,shellFraction} from '../engine/highdim'
import {circle,fmt,line,path,text} from '../ui/graphics'
import {Canvas,Formula,Range,Stage,Stat,useTween,type Frame} from '../ui/stage'
let lookup:ReturnType<typeof prepareGeometry>|undefined
export function HighDim(){
  const stats=lookup??(lookup=prepareGeometry()),[d,setD]=useState(2),[playing,setPlaying]=useState(false),{animate,stop}=useTween()
  const resume=useRef(false),s=stats(d)
  const pct=(100*s.shell).toFixed(1)+'%'
  function go(to:number){setPlaying(false);resume.current=false;animate(t=>setD(Math.round(d+(to-d)*t)))}
  function play(){
    if(playing){stop();setPlaying(false);resume.current=true;return}
    const from=resume.current?d:2;resume.current=false;setPlaying(true)
    animate(t=>{setD(Math.round(from+(500-from)*t));if(t===1)setPlaying(false)},(501-from)*1000/60)
  }
  function draw({c,w,h,p}:Frame){
    const small=w<480,cut=w*.45,top=25,margin=small?12:24
    text(c,'外层 10% 的球壳',margin,top,p.ink,small?12:15)
    text(c,'随机向量夹角',cut+margin,top,p.ink,small?12:15)
    const radius=Math.min(cut*.22,h*.165),cx=cut*.5,cy=h*.26
    circle(c,cx,cy,radius,p.teal);circle(c,cx,cy,radius*.9,p.bg);circle(c,cx,cy,radius*.9,p.teal,false,1)
    line(c,[[cx,cy],[cx+radius*.9,cy]],p.strong,1,[3,3]);circle(c,cx,cy,2,p.teal)
    text(c,pct,cx,cy+radius+13,p.teal,small?14:18,'center')
    const left=margin,right=cut-margin,base=h*.615,upper=h*.49
    const lx=(n:number)=>Math.log(n/2)/Math.log(250),dx=(t:number)=>2*250**t
    const shellPt=(n:number):[number,number]=>[left+lx(n)*(right-left),base-shellFraction(Math.max(2,Math.round(n)))*(base-upper)]
    line(c,[[left,upper],[left,base],[right,base]],p.strong)
    line(c,path(100,t=>shellPt(dx(t))),p.teal,1.8);circle(c,...shellPt(d),3.2,p.teal)
    text(c,'2',left,base+12,p.soft,10);text(c,'维度 d', (left+right)/2,base+12,p.soft,10,'center');text(c,'500',right,base+12,p.soft,10,'right')
    line(c,[[cut,12],[cut,h*.69]],p.grid)
    const x0=cut+margin+(small?10:17),x1=w-margin,barW=(x1-x0)/s.histogram.length,bottom=h*.615
    const peak=Math.max(...stats(500).histogram,...s.histogram)
    line(c,[[x0,h*.16],[x0,bottom],[x1,bottom]],p.strong)
    const tick=100, tickY=bottom-tick/peak*(bottom-h*.16)
    line(c,[[x0,tickY],[x1,tickY]],p.grid,.8)
    text(c,String(tick),x0-3,tickY,p.soft,9,'right')
    text(c,'向量对',x0,h*.12,p.soft,9)
    line(c,[[(x0+x1)/2,h*.14],[(x0+x1)/2,bottom]],p.gold,1,[4,3])
    s.histogram.forEach((v,i)=>{
      const ht=v/peak*(bottom-h*.16)
      c.fillStyle=p.violet;c.fillRect(x0+i*barW+.25,bottom-ht,Math.max(.9,barW-.6),ht)
    })
    for(const [f,l] of [[0,'0°'],[.5,'90°'],[1,'180°']] as [number,string][])text(c,l,x0+f*(x1-x0),bottom+12,p.soft,11,'center')
    const titleY=h*.745,lo=h-21,hi=titleY+14
    line(c,[[margin,titleY-17],[w-margin,titleY-17]],p.grid)
    text(c,'最远／最近距离',margin,titleY,p.ink,small?12:15)
    text(c,fmt(s.distanceRatio,2)+' ×',w-margin,titleY,p.gold,small?14:17,'right')
    const yMax=Math.log(stats(2).distanceRatio)*1.03
    const coord=(n:number):[number,number]=>[left+lx(n)*(w-2*margin),lo-Math.log(stats(n).distanceRatio)/yMax*(lo-hi)]
    line(c,[[left,lo],[w-margin,lo]],p.strong)
    line(c,path(150,t=>coord(Math.round(dx(t)))),p.gold,2);circle(c,...coord(d),3.5,p.gold)
    text(c,'d = 2',left,h-8,p.soft,10);text(c,'500',w-margin,h-8,p.soft,10,'right')
    text(c,'1 ×',w-margin,lo-10,p.soft,10,'right')
  }
  return <><Stage title={'同一批随机坐标在 '+d+' 维空间中的表现'} caption="圆环标出固定的径向厚度，百分比给出实际 d 维体积分数。直方图来自 300 对独立高斯向量。底图比较 80 个均匀立方体样本的全部 3,160 对距离，横轴维度和底图纵轴采用对数刻度。"
  canvas={<Canvas draw={draw} label="球壳体积、随机夹角直方图与最大最小距离比随维度变化"/>}
  telemetry={<><Stat label="球壳体积" value={pct}/><Stat label="夹角标准差" value={fmt(s.angleSD,1)+'°'} color="var(--accent-indigo)"/><Stat label="距离比" value={fmt(s.distanceRatio)} color="var(--accent-amber)"/></>}
  controls={<><Range label="维度 d" min={2} max={500} value={d} onChange={v=>{stop();setPlaying(false);resume.current=false;setD(v)}}/>
  <button onClick={play}>{playing?'Ⅱ 暂停':resume.current?'▶ 继续播放':'▶ 从 d=2 增至 d=500'}</button></>}
  steps={[['① d = 3 三维直觉',()=>go(3)],['② d = 30 常见组件数',()=>go(30)],['③ d = 400 全脑 Schaefer 图谱',()=>go(400)]]}/>
  <Formula tex={String.raw`\begin{gathered}\htmlClass{teal}{V_{\rm shell}/V}=1-(1-\epsilon)^d\\ \htmlClass{violet}{\theta}=\arccos(\hat u^\top\hat v),\quad \htmlClass{gold}{R}=d_{\max}/d_{\min}\end{gathered}`} symbols={[['teal','球壳体积分数'],['violet','两向量之间的夹角'],['gold','最远与最近距离之比']]} note="单位球半径缩至 1−ε，体积就乘以 (1−ε)ᵈ。壳层百分数按一位小数显示。近直角依赖各向同性，距离集中也取决于采样分布与样本数。400 个高度相关的真实脑区，可能只占据一个低维子空间。"/></>
}
