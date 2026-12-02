import {spatial,K} from '../engine/spatial'
import {causal,type Structure} from '../engine/causal'
import {type Frame} from '../ui/stage'
import {axes,bins,badge,lerp,dashed} from '../ui/charts'
import {circle,line,text,arrow,clip,type Vec2} from '../ui/graphics'
export function drawSpatial(f:Frame,r:ReturnType<typeof spatial>,angle:number){
  const {w,h,c,p}=f,small=w<520,cx=small?w*.5:w*.22,cy=small?91:h*.47,radius=small?54:Math.min(w*.155,h*.31)
  badge(f,'圆环上的两幅脑图',15,18)
  function band(values:number[],offset:number,rad:number){
    for(let i=0;i<K;i++){
      const t=i/K*Math.PI*2+offset,span=Math.PI*2/K
      c.globalAlpha=.15+.84*Math.min(1,Math.abs(values[i])/2.15);c.strokeStyle=values[i]>=0?p.gold:p.teal;c.lineWidth=rad*.12
      c.beginPath();c.arc(cx,cy,rad,t,t+span+.004);c.stroke()
    }
    c.globalAlpha=1
  }
  band(r.x,0,radius);band(r.y,angle,radius*.77)
  const shift=(K-Math.round(angle/(2*Math.PI)*K)%K)%K
  text(c,'r(θ)',cx,cy-10,p.soft,11,'center');text(c,r.spin[shift].toFixed(2),cx,cy+9,p.ink,small?17:24,'center',true)
  text(c,'外圈 X · 内圈 Y',cx,cy+radius+15,p.soft,11,'center')
  const left=small?37:w*.46,top=small?cy+radius+49:73,right=w-22,bottom=h-34
  const n=24,naive=bins(r.naive,-1,1,n).map(v=>v/r.naive.length),spin=bins(r.spin,-1,1,n).map(v=>v/r.spin.length)
  const max=Math.ceil(Math.max(...naive,...spin)*10)/10
  const a=axes(f,{left,right,top,bottom},[-1,1],[0,max],[-1,-.5,0,.5,1],[0,max])
  badge(f,'零分布 · 每格所占比例',left,top-24)
  const unit=(right-left)/n
  for(let i=0;i<n;i++){
    c.globalAlpha=.41;c.fillStyle=p.red;c.fillRect(left+i*unit,a.y(naive[i]),unit-.5,bottom-a.y(naive[i]))
    c.globalAlpha=.69;c.fillStyle=p.teal;c.fillRect(left+i*unit,a.y(spin[i]),unit-.5,bottom-a.y(spin[i]))
  }
  c.globalAlpha=1;dashed(f,[a.xy(r.observed,0),a.xy(r.observed,max)],p.gold);text(c,'观测 r',a.x(r.observed),top-8,p.gold,10,'center')
  text(c,'相关系数 r',right,h-8,p.soft,10,'right')
}
function drawDag(f:Frame,x:number,y:number,width:number,height:number,structure:Structure,adjust:boolean,direct:boolean,time:number){
  const {c,p}=f,nodes:Record<string,Vec2>={X:[x+width*.14,y+height*.78],Z:[x+width*.5,y+height*.16],Y:[x+width*.86,y+height*.78]}
  const open=structure==='collider'?adjust:!adjust,rad=Math.min(17,width*.077,height*.19)
  function edge(from:string,to:string,active:boolean,color:string){
    const a=nodes[from],b=nodes[to],length=Math.hypot(b[0]-a[0],b[1]-a[1]),t=(rad+3)/length
    const start:Vec2=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],end:Vec2=[lerp(b[0],a[0],t),lerp(b[1],a[1],t)]
    arrow(c,start,end,active?color:p.muted,active?2.1:1.3)
    if(active){const phase=time%1700/1700;circle(c,lerp(start[0],end[0],phase),lerp(start[1],end[1],phase),3.5,color)}
  }
  edge(structure==='fork'?'Z':'X',structure==='fork'?'X':'Z',open,p.teal)
  edge(structure==='collider'?'Y':'Z',structure==='collider'?'Z':'Y',open,p.teal)
  if(direct)edge('X','Y',true,p.gold)
  for(const [name,[nx,ny]] of Object.entries(nodes)){
    const condition=name==='Z'&&adjust;c.fillStyle=p.surface;c.strokeStyle=condition?p.gold:p.teal;c.lineWidth=2
    if(condition){c.fillRect(nx-rad,ny-rad,rad*2,rad*2);c.strokeRect(nx-rad,ny-rad,rad*2,rad*2)}
    else{circle(c,nx,ny,rad,p.surface);circle(c,nx,ny,rad,p.teal,false,2)}
    text(c,name,nx,ny,p.ink,15,'center',true)
  }
  if(!open){const bx=lerp(nodes.Z[0],nodes.Y[0],.5),by=lerp(nodes.Z[1],nodes.Y[1],.5);circle(c,bx,by,7,p.bg);text(c,'×',bx,by,p.red,16,'center')}
  return open
}
export function drawCausal(f:Frame,r:ReturnType<typeof causal>,structure:Structure,adjust:boolean,t:number,direct:boolean,time:number){
  const {c,w,h,p}=f,small=w<530,left=small?38:w*.42,top=small?139:49,right=w-24,bottom=h-36
  const dw=small?Math.min(185,w*.49):w*.34,dh=small?72:Math.min(166,h*.54),dy=small?36:h*.25
  badge(f,structure==='fork'?'共同原因':structure==='chain'?'中介路径':'共同结果',16,21)
  const open=drawDag(f,10,dy,dw,dh,structure,adjust,direct,time)
  const verdict=direct?(structure==='fork'?'建议做法：控制 Z':'估计总效应：禁止控制 Z'):(open?'经过 Z 的路径开放':'经过 Z 的路径阻断')
  text(c,verdict,small?dw+19:dw*.5+10,small?67:dy+dh+30,open?p.teal:p.gold,small?10:13,small?'left':'center')
  if(small)line(c,[[15,117],[w-15,117]],p.grid)
  else line(c,[[w*.37,27],[w*.37,h-24]],p.grid)
  const xs=r.points.map(v=>v.x),ys=r.points.map(v=>v.y)
  const loX=Math.floor(Math.min(...xs)),hiX=Math.ceil(Math.max(...xs)),loY=Math.floor(Math.min(...ys)),hiY=Math.ceil(Math.max(...ys))
  const a=axes(f,{left,right,top,bottom},[loX,hiX],[loY,hiY],[loX,0,hiX],[loY,0,hiY])
  badge(f,'Y',left,top-12);text(c,'X',right,h-8,p.soft,11,'right')
  const colors=[p.teal,p.violet,p.gold]
  ;['低 Z','中 Z','高 Z'].forEach((label,i)=>{
    const xx=right-110+i*40;circle(c,xx,top-12,2.8,colors[i]);text(c,label,xx+6,top-12,p.soft,10)
  })
  clip(c,left,top,right-left,bottom-top,()=>{
    c.globalAlpha=.62
    r.points.forEach(v=>circle(c,...a.xy(v.x,v.y),small?1.9:2.9,colors[v.group]))
    c.globalAlpha=1
    if(t<1){c.globalAlpha=1-t;line(c,[a.xy(loX,r.pooled[0]+r.pooled[1]*loX),a.xy(hiX,r.pooled[0]+r.pooled[1]*hiX)],p.ink,2.7);c.globalAlpha=1}
    if(t>0)r.strata.forEach((s,i)=>{
      const b=lerp(r.pooled[1],r.adjusted[1],t),alpha=lerp(r.pooled[0],s.intercept,t)
      const from=lerp(loX,s.min,t),to=lerp(hiX,s.max,t)
      line(c,[a.xy(from,alpha+b*from),a.xy(to,alpha+b*to)],colors[i],2.7)
    })
  })
}
