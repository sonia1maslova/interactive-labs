import type {Vec2} from '../engine/linalg'
export interface Palette { bg:string; surface:string; grid:string; strong:string; ink:string; soft:string; muted:string; teal:string; gold:string; violet:string; green:string; red:string; colI:string; colJ:string }
export function readPalette(el:HTMLElement): Palette {
  const style=getComputedStyle(el), get=(name:string)=>style.getPropertyValue('--'+name).trim()
  return {bg:get('bg-canvas'),surface:get('bg-surface'),grid:get('border-subtle'),strong:get('border-strong'),ink:get('ink-primary'),soft:get('ink-secondary'),muted:get('ink-muted'),teal:get('accent-primary'),gold:get('accent-amber'),violet:get('accent-indigo'),green:get('semantic-ok'),red:get('semantic-danger'),colI:get('column-i'),colJ:get('column-j')}
}
export type Ctx=CanvasRenderingContext2D
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export function line(c:Ctx,points:Vec2[],color:string,width=1,dash:number[]=[]){
  if(!points.length) return
  c.save();c.beginPath();c.moveTo(...points[0])
  for(const v of points.slice(1)) c.lineTo(...v)
  c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.restore()
}
export function fill(c:Ctx,points:Vec2[],color:string,alpha=1){
  c.save();c.beginPath();c.moveTo(...points[0]);for(const v of points.slice(1)) c.lineTo(...v)
  c.closePath();c.globalAlpha=alpha;c.fillStyle=color;c.fill();c.restore()
}
export function circle(c:Ctx,x:number,y:number,r:number,color:string,solid=true,width=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  if(solid){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
}
export function text(c:Ctx,value:string,x:number,y:number,color:string,size=12,align:CanvasTextAlign='left',serif=false){
  c.save();c.font=(serif?'italic ':'')+size+'px '+(serif?'Georgia, "SimSun", serif':'"Segoe UI", "Microsoft YaHei", sans-serif')
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y);c.restore()
}
export function arrow(c:Ctx,a:Vec2,b:Vec2,color:string,width=2.4){
  const theta=Math.atan2(b[1]-a[1],b[0]-a[0]), r=8
  line(c,[a,b],color,width)
  fill(c,[b,[b[0]-r*Math.cos(theta-.48),b[1]-r*Math.sin(theta-.48)],[b[0]-r*Math.cos(theta+.48),b[1]-r*Math.sin(theta+.48)]],color)
}
export function handle(c:Ctx,p:Vec2,color:string,bg:string){
  circle(c,...p,7,bg);circle(c,...p,6,color,false,2);circle(c,...p,2.5,color)
}
export function plane(ox:number,oy:number,unit:number){
  const xy=(v:Vec2):Vec2=>[ox+v[0]*unit,oy-v[1]*unit]
  const value=(x:number,y:number):Vec2=>[(x-ox)/unit,(oy-y)/unit]
  return {xy,value,unit}
}
export function grid(c:Ctx,p:ReturnType<typeof plane>,w:number,h:number,pal:Palette){
  const [ox,oy]=p.xy([0,0])
  for(let x=ox%p.unit;x<w;x+=p.unit) line(c,[[x,0],[x,h]],pal.grid,.8)
  for(let y=oy%p.unit;y<h;y+=p.unit) line(c,[[0,y],[w,y]],pal.grid,.8)
  line(c,[[0,oy],[w,oy]],pal.strong,1.3);line(c,[[ox,0],[ox,h]],pal.strong,1.3)
}
export function path(count:number,point:(t:number)=>Vec2) {
  return Array.from({length:count+1},(_,i)=>point(i/count))
}
export function clip(c:Ctx,x:number,y:number,w:number,h:number,draw:()=>void){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();draw();c.restore()
}
export const fmt=(x:number,n=2)=>(Math.abs(x)<.5*10**-n?0:x).toFixed(n)
