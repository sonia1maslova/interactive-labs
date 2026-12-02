import {line,text,clip,type Vec2} from './graphics'
import type {Frame} from './stage'
import type {Samples} from '../engine/fft'
export interface Box {x:number;y:number;w:number;h:number}
export function panels(w:number,h:number,ratio=.50,stack=false):[Box,Box] {
  const margin=w<500?9:18, gap=w<500?16:24
  if(stack || w<500){
    const height=(h-2*margin-gap)/2
    return [{x:margin,y:margin,w:w-2*margin,h:height},{x:margin,y:margin+height+gap,w:w-2*margin,h:height}]
  }
  const width=w-2*margin-gap
  return [{x:margin,y:margin,w:width*ratio,h:h-2*margin},{x:margin+width*ratio+gap,y:margin,w:width*(1-ratio),h:h-2*margin}]
}
type Bounds=[number,number]
type Axis={bounds:Bounds;ticks:number[];label?:string;format?:(x:number)=>string}
export function chart(frame:Frame,box:Box,title:string,xAxis:Axis,yAxis:Axis) {
  const {c,p}=frame, left=box.x+33,top=box.y+32,right=box.x+box.w-11,bottom=box.y+box.h-24
  const scale=(x:number,y:number):Vec2=>[left+(x-xAxis.bounds[0])/(xAxis.bounds[1]-xAxis.bounds[0])*(right-left),
    bottom-(y-yAxis.bounds[0])/(yAxis.bounds[1]-yAxis.bounds[0])*(bottom-top)]
  text(c,title,box.x+3,box.y+10,p.ink,13)
  for(const x of xAxis.ticks){const px=scale(x,0)[0];line(c,[[px,top],[px,bottom]],p.grid,.8);text(c,xAxis.format?.(x)??String(x),px,bottom+11,p.soft,10,'center')}
  for(const y of yAxis.ticks){const py=scale(0,y)[1];line(c,[[left,py],[right,py]],p.grid,.8);text(c,yAxis.format?.(y)??String(y),left-5,py,p.soft,10,'right')}
  line(c,[[left,top],[left,bottom],[right,bottom]],p.strong)
  function within(draw:()=>void){clip(c,left,top,right-left,bottom-top,draw)}
  function curve(x:Samples,y:Samples,color:string,width=1.8,dash:number[]=[]){
    within(()=>line(c,Array.from({length:y.length},(_,i)=>scale(x[i],y[i])),color,width,dash))
  }
  function trace(y:Samples,spacing:number,color:string,width=1.8,offset=0) {
    within(()=>line(c,Array.from({length:y.length},(_,i)=>scale(i*spacing+offset,y[i])),color,width))
  }
  function ruleX(x:number,color:string){within(()=>line(c,[scale(x,yAxis.bounds[0]),scale(x,yAxis.bounds[1])],color,1,[3,4]))}
  return {scale,left,right,top,bottom,within,curve,trace,ruleX,
    unscale:(px:number,py:number):Vec2=>[xAxis.bounds[0]+(px-left)/(right-left)*(xAxis.bounds[1]-xAxis.bounds[0]),
      yAxis.bounds[0]+(bottom-py)/(bottom-top)*(yAxis.bounds[1]-yAxis.bounds[0])]}
}
export const axis=(min:number,max:number,ticks:number[]):Axis=>({bounds:[min,max],ticks})
export function note(f:Frame,value:string,x:number,y:number,color:string,align:CanvasTextAlign='left'){
  const {c,p}=f
  c.save();c.font='11px "Microsoft YaHei", sans-serif'
  const width=c.measureText(value).width
  c.fillStyle=p.bg;c.globalAlpha=.9;c.fillRect(x-(align==='right'?width:align==='center'?width/2:0)-3,y-8,width+6,16)
  c.restore();text(c,value,x,y,color,11,align)
}
