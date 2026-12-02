import type {Frame} from './stage'
import {line,text,type Vec2} from './graphics'
export type Box={left:number;right:number;top:number;bottom:number}
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
export function axes(f:Frame,box:Box,xlim:[number,number],ylim:[number,number],xticks:number[],yticks:number[]){
  const {c,p}=f,{left,right,top,bottom}=box
  const x=(v:number)=>lerp(left,right,(v-xlim[0])/(xlim[1]-xlim[0]))
  const y=(v:number)=>lerp(bottom,top,(v-ylim[0])/(ylim[1]-ylim[0]))
  for(const tick of yticks){line(c,[[left,y(tick)],[right,y(tick)]],p.grid,.8);text(c,String(tick),left-5,y(tick),p.soft,10,'right')}
  line(c,[[left,top],[left,bottom],[right,bottom]],p.strong,1)
  for(const tick of xticks){line(c,[[x(tick),bottom],[x(tick),bottom+4]],p.strong);text(c,String(tick),x(tick),bottom+13,p.soft,10,'center')}
  return {x,y,xy:(a:number,b:number):Vec2=>[x(a),y(b)]}
}
export function bins(values:number[],lo:number,hi:number,n:number){
  const counts=Array<number>(n).fill(0)
  values.forEach(v=>counts[Math.max(0,Math.min(n-1,Math.floor((v-lo)/(hi-lo)*n)))]+=1)
  return counts
}
export function badge(f:Frame,label:string,x:number,y:number,color=f.p.teal){text(f.c,label,x,y,color,f.w<480?11:13)}
export function dashed(f:Frame,points:Vec2[],color:string){line(f.c,points,color,1.3,[5,4])}
