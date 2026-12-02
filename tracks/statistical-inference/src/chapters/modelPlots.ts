import {glm} from '../engine/glm'
import {studies} from '../engine/power'
import {pdf} from '../engine/math'
import {calibrate,width,height} from '../engine/multitest'
import {calibration} from '../engine/lmm'
import type {Frame} from '../ui/stage'
import {circle,line,text,fill,path} from '../ui/graphics'
import {axes,badge,bins,dashed} from '../ui/charts'
export function drawGLM(f:Frame,r:ReturnType<typeof glm>){
  const {w,h,c,p}=f,small=w<500,cols=r.X[0].length,left=small?12:26,divider=w*.28,mw=(divider-left-14)/cols,top=55,bottom=h-75
  badge(f,'设计矩阵 X',left,23,p.gold);badge(f,'观测与模型预测',divider+26,23)
  for(let j=0;j<cols;j++){
    text(c,['1','x₁','x₂'][j],left+(j+.5)*mw,42,p.soft,11,'center')
    for(let i=0;i<36;i++){const v=r.X[i][j];c.globalAlpha=.11+.85*Math.min(1,Math.abs(v));c.fillStyle=v<0?p.violet:p.gold
      c.fillRect(left+j*mw,top+i*(bottom-top)/36,mw-2,(bottom-top)/36-.6)}
  }
  c.globalAlpha=1
  const lo=Math.floor(Math.min(...r.y,...r.fitted)),hi=Math.ceil(Math.max(...r.y,...r.fitted))
  const a=axes(f,{left:divider+29,right:w-22,top,bottom},[1,36],[lo,hi],[1,18,36],[lo,Math.round((hi+lo)/2),hi])
  r.y.forEach((v,i)=>{const x=a.x(i+1);line(c,[[x,a.y(v)],[x,a.y(r.fitted[i])]],p.red,1.3)})
  line(c,r.fitted.map((v,i)=>a.xy(i+1,v)),p.green,2)
  r.y.forEach((v,i)=>circle(c,...a.xy(i+1,v),small?2.6:3.6,p.teal))
  const bw=w-2*left
  text(c,'36 行 · 每行一人',left,bottom+28,p.soft,10);text(c,'被试序号',w-18,bottom+28,p.soft,10,'right')
  c.fillStyle=p.red;c.fillRect(left,h-27,bw,7);c.fillStyle=p.green;c.fillRect(left,h-27,bw*r.r2,7)
  text(c,'模型解释 '+(100*r.r2).toFixed(0)+'%',left,h-9,p.green,10);text(c,'剩余变异',w-left,h-9,p.red,10,'right')
}
export function drawPower(f:Frame,r:ReturnType<typeof studies>,d:number){
  const {w,h,c,p}=f,{critical:q,se}=r.exact
  const left=42,right=w-23,base=h*.36,extent=Math.max(1.2,q*1.65,d+se*3)
  const xx=(v:number)=>left+(right-left)*(v+extent)/(2*extent)
  const density=(mu:number,t:number):[number,number]=>{const x=(t*2-1)*extent;return [xx(x),base-(base-32)*pdf((x-mu)/se)/pdf(0)]}
  badge(f,'抽样分布',left,16);text(c,'零效应',w*.62,17,p.muted,11);text(c,'真实效应',w*.80,17,p.teal,11)
  for(const sign of [-1,1]){
    const points=path(60,t=>density(d,(1+sign*(q+t*(extent-q))/extent)/2))
    fill(c,[[points[0][0],base],...points,[points.at(-1)![0],base]],p.teal,.29)
    dashed(f,[[xx(sign*q),31],[xx(sign*q),base]],p.red)
  }
  line(c,path(180,t=>density(0,t)),p.muted,2);line(c,path(180,t=>density(d,t)),p.teal,2.4)
  line(c,[[left,base],[right,base]],p.strong);text(c,'−临界值',xx(-q),base+12,p.red,10,'center');text(c,'+临界值',xx(q),base+12,p.red,10,'center')
  badge(f,'500 项研究的效应估计',left,base+39)
  const estimates=r.points.map(v=>v.estimate),lo=Math.min(-1,Math.floor(Math.min(...estimates))),hi=Math.max(1,Math.ceil(Math.max(...estimates)))
  const a=axes(f,{left,right,top:base+57,bottom:h-31},[1,500],[lo,hi],[1,250,500],[lo,0,hi])
  for(const v of [-q,q])dashed(f,[a.xy(1,v),a.xy(500,v)],p.red)
  dashed(f,[a.xy(1,d),a.xy(500,d)],p.teal)
  r.points.forEach((v,i)=>{c.globalAlpha=v.p<.05?.92:.40;circle(c,...a.xy(i+1,v.estimate),v.p<.05?2.65:1.85,v.p<.05?(v.estimate>0?p.teal:p.red):p.muted)})
  c.globalAlpha=1
}
export const methodNames=['未校正','Bonferroni','BH-FDR','Cluster 簇','TFCE']
export function drawMap(f:Frame,b:ReturnType<typeof calibrate>,results:ReturnType<typeof b.maps>,which:number,show:boolean){
  const {c,w,h,p}=f,small=w<530,left=small?13:22,cell=Math.min((small?w-2*left:w*.68-28)/width,(small?h*.48:h*.73)/height)
  const top=small?35:(h-cell*height)/2,mask=results.methods[which].mask
  badge(f,'模拟皮层 · 32 × 16',left,small?15:26)
  for(let i=0;i<b.z.length;i++){
    const x=left+i%width*cell,y=top+Math.floor(i/width)*cell
    c.globalAlpha=.10+Math.min(1,Math.abs(b.z[i])/4)*.72;c.fillStyle=b.z[i]>=0?p.gold:p.violet;c.fillRect(x,y,cell+.15,cell+.15);c.globalAlpha=1
    if(mask[i]){c.fillStyle=p.teal;c.fillRect(x+.12*cell,y+.12*cell,.76*cell,.76*cell)}
    if(show&&b.truth[i]){
      const edges:[[number,number],[number,number],number][]=[[[0,0],[0,1],i%width?i-1:-1],[[1,0],[1,1],i%width===31?-1:i+1],[[0,0],[1,0],i-width],[[0,1],[1,1],i+width]]
      for(const [a,d,j] of edges)if(b.truth[j]!==b.truth[i])line(c,[[x+a[0]*cell,y+a[1]*cell],[x+d[0]*cell,y+d[1]*cell]],p.gold,2,[3,1])
    }
  }
  if(show){text(c,'A',left+7.5*cell,top+6.5*cell,p.ink,12,'center');text(c,'B',left+23.5*cell,top+8.5*cell,p.ink,12,'center')}
  const bx=small?left:w*.71,by=small?top+16*cell+24:top,usable=w-bx-19,step=small?17:40,mx=Math.max(...results.methods.map(v=>v.detected),1)
  badge(f,'检出位置 · 真阳性 / 假阳性',bx,by-5)
  results.methods.forEach((v,i)=>{
    const y=by+14+i*step,start=small?bx+77:bx,length=(small?usable-122:usable-44)
    text(c,methodNames[i],bx,y,p.soft,small?10:12)
    const yy=small?y-4:y+9;c.fillStyle=p.grid;c.fillRect(start,yy,length,6)
    c.fillStyle=p.teal;c.fillRect(start,yy,length*v.tp/mx,6);c.fillStyle=p.red;c.fillRect(start+length*v.tp/mx,yy,length*v.fp/mx,6)
    text(c,v.tp+' / '+v.fp,w-16,yy+3,p.ink,10,'right')
  })
}
export function drawLMM(f:Frame,r:ReturnType<typeof calibration>,mix:number){
  const {w,h,c,p}=f,left=43,right=w-28
  if(mix<1){
    c.save();c.globalAlpha=1-mix
    badge(f,'零假设下的 p 值频数',left,20)
    const oa=bins(r.ols,0,1,20),la=bins(r.lmm,0,1,20),hi=Math.ceil(Math.max(...oa,...la)/10)*10
    const a=axes(f,{left,right,top:54,bottom:h-42},[0,1],[0,hi],[0,.25,.5,.75,1],[0,hi/2,hi])
    const unit=(right-left)/20
    for(let i=0;i<20;i++)for(const [k,v,color] of [[0,oa[i],p.red],[1,la[i],p.teal]] as const){c.fillStyle=color;c.fillRect(left+(i+k*.45)*unit,a.y(v),unit*.42,h-42-a.y(v))}
    dashed(f,[[a.x(.05),44],[a.x(.05),h-42]],p.red);text(c,'p = 0.05',a.x(.05)+5,40,p.red,11)
    dashed(f,[a.xy(0,10),a.xy(1,10)],p.muted);text(c,'均匀分布期望 10 次',right,h-10,p.soft,11,'right');c.restore()
  }
  if(mix>0){
    c.save();c.globalAlpha=mix;badge(f,'被试内试次与组均值',left,21)
    const e=r.example,all=e.groups.flat(),lo=Math.floor(Math.min(...all)),hi=Math.ceil(Math.max(...all))
    const a=axes(f,{left,right,top:48,bottom:h-43},[.4,12.6],[lo,hi],[1,3,6,7,9,12],[lo,0,hi])
    const colors=[p.teal,p.gold,p.violet,p.green]
    e.groups.forEach((g,i)=>{g.forEach((v,j)=>circle(c,...a.xy(i+1+.28*Math.sin(2.4*j),v),2.1,colors[i%4]));line(c,[a.xy(i+.7,e.averages[i]),a.xy(i+1.3,e.averages[i])],p.ink,2)})
    line(c,[a.xy(3.5,e.first),a.xy(9.5,e.last)],p.red,2.5);dashed(f,[a.xy(6.5,lo),a.xy(6.5,hi)],p.strong)
    text(c,'对照组 · 6 人',a.x(3.5),h-10,p.soft,11,'center');text(c,'训练组 · 6 人',a.x(9.5),h-10,p.soft,11,'center');c.restore()
  }
}
