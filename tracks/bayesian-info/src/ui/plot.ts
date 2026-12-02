import {circle,clip,fill,line,path,text,type Vec2} from './graphics'
import type {Frame} from './stage'
export interface Box{x:number;y:number;w:number;h:number}
export const whole=(f:Frame):Box=>({x:0,y:0,w:f.w,h:f.h})
export function split(f:Frame,ratio=.65):[Box,Box]{
  if(f.w<520){
    const first=f.h*.55
    return [{x:0,y:0,w:f.w,h:first},{x:0,y:first,w:f.w,h:f.h-first}]
  }
  const width=f.w*ratio
  return [{x:0,y:0,w:width,h:f.h},{x:width,y:0,w:f.w-width,h:f.h}]
}
const tickLabel=(v:number)=>Math.abs(v)<1e-9?'0':Math.abs(v)>=100?String(Math.round(v)):String(+v.toFixed(2))
function ticks(lo:number,hi:number,goal:number){
  const step=(hi-lo)/goal,base=10**Math.floor(Math.log10(step)),r=step/base
  const unit=(r<1.5?1:r<3?2:r<7?5:10)*base, list=[]
  for(let v=Math.ceil(lo/unit)*unit;v<=hi+1e-10;v+=unit)list.push(v)
  return list
}
export function plot(f:Frame,b:Box,xmin:number,xmax:number,ymin:number,ymax:number,title:string,xLabel='',yLabel=''){
  const {c,p}=f,l=b.x+39,r=b.x+b.w-17,t=b.y+35,bt=b.y+b.h-32
  const X=(v:number)=>l+(r-l)*(v-xmin)/(xmax-xmin),Y=(v:number)=>bt-(bt-t)*(v-ymin)/(ymax-ymin)
  const xy=(x:number,y:number):Vec2=>[X(x),Y(y)]
  text(c,title,b.x+14,b.y+15,p.ink,b.w<230?11:13)
  for(const y of ticks(ymin,ymax,b.h<170?2:4)){
    line(c,[[l,Y(y)],[r,Y(y)]],p.grid,.8)
    text(c,tickLabel(y),l-5,Y(y),p.soft,10,'right')
  }
  for(const x of ticks(xmin,xmax,b.w<250?2:5)){
    line(c,[[X(x),bt],[X(x),bt+3]],p.strong)
    text(c,tickLabel(x),X(x),bt+11,p.soft,10,'center')
  }
  line(c,[[l,t],[l,bt],[r,bt]],p.strong)
  if(xLabel)text(c,xLabel,r,bt+24,p.soft,10,'right')
  if(yLabel)text(c,yLabel,l+3,t-7,p.soft,10)
  function inside(draw:()=>void){clip(c,l,t,r-l,bt-t,draw)}
  function curve(fn:(v:number)=>number,color:string,width=2,dash:number[]=[]){
    inside(()=>line(c,path(140,u=>{const x=xmin+(xmax-xmin)*u;return xy(x,fn(x))}),color,width,dash))
  }
  function trace(points:Vec2[],color:string,width=2,dash:number[]=[]){
    inside(()=>line(c,points.map(([x,y])=>xy(x,y)),color,width,dash))
  }
  function area(points:Vec2[],color:string,alpha=.12){inside(()=>fill(c,points.map(([x,y])=>xy(x,y)),color,alpha))}
  function point(x:number,y:number,color:string,radius=3,solid=true){inside(()=>circle(c,X(x),Y(y),radius,color,solid,2))}
  return {X,Y,xy,l,r,t,bt,curve,trace,area,point,inside}
}
