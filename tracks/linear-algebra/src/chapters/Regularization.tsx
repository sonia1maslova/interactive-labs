import {useMemo,useState} from 'react'
import {apply2,dot,norm,symmetricEigen,type Vec2} from '../engine/linalg'
import {design,lasso,ridge} from '../engine/regularization'
import {circle,clip,fill,fmt,handle,line,path,plane,text} from '../ui/graphics'
import {Canvas,Formula,Modes,Range,Stage,Stat,useTween,type Frame} from '../ui/stage'
export function Regularization(){
  const [mode,setMode]=useState(0),[lambda,setLambda]=useState(.42),[rho,setRho]=useState(.24)
  const {animate,stop}=useTween(),d=useMemo(()=>design(rho),[rho])
  const {values,vectors}=useMemo(()=>symmetricEigen(d.G),[d])
  const ols=ridge(d,0), r=ridge(d,lambda), l=lasso(d,lambda)
  function draw({c,w,h,p}:Frame){
    const models=mode===0?[1,2]:[mode],panel=w/models.length
    models.forEach((model,i)=>{
      const left=panel*i,mid=left+panel/2,ridgeMode=model===1,col=ridgeMode?p.teal:p.gold
      const beta=ridgeMode?r:l,radius=ridgeMode?norm(r):Math.abs(l[0])+Math.abs(l[1])
      const fr=plane(mid-.05*panel,h*.55,Math.min((panel-18)/3.45,(h-66)/3)),pt=fr.xy,O=pt([0,0])
      const dif:Vec2=[beta[0]-ols[0],beta[1]-ols[1]],energy=dot(dif,apply2(d.G,dif))
      const contour=(level:number)=>path(140,t=>{
        const theta=2*Math.PI*t,local:Vec2=[Math.sqrt(level/values[0])*Math.cos(theta),Math.sqrt(level/values[1])*Math.sin(theta)]
        const v=apply2(vectors,local);return pt([ols[0]+v[0],ols[1]+v[1]])
      })
      clip(c,left+2,48,panel-4,h-65,()=>{
        for(let k=-4;k<=4;k++){
          line(c,[pt([k,-6]),pt([k,6])],p.grid,.7);line(c,[pt([-6,k]),pt([6,k])],p.grid,.7)
        }
        line(c,[pt([-6,0]),pt([6,0])],p.strong,1.3);line(c,[pt([0,-6]),pt([0,6])],p.strong,1.3)
        for(const e of [.035,.12,.33,.72,1.22,2.25])line(c,contour(e),p.strong,1)
        const budget=ridgeMode?path(110,t=>pt([radius*Math.cos(2*Math.PI*t),radius*Math.sin(2*Math.PI*t)])):
          [[radius,0],[0,radius],[-radius,0],[0,-radius],[radius,0]].map(v=>pt(v as Vec2))
        fill(c,budget,col,.12);line(c,budget,col,2)
        if(energy>1e-8)line(c,contour(energy),p.violet,1.8)
        circle(c,...pt(ols),3.2,p.ink);text(c,'OLS',pt(ols)[0]-2,pt(ols)[1]-12,p.ink,11,'center')
        handle(c,pt(beta),col,p.bg)
        text(c,'β₁',left+panel-12,O[1]+14,p.soft,14,'right',true)
        text(c,'β₂',O[0]+8,58,p.soft,14,'left',true)
      })
      text(c,ridgeMode?'Ridge · L₂':'Lasso · L₁',mid,25,col,w<470?15:18,'center',true)
      text(c,'预算半径  '+fmt(radius,3),mid,h-13,p.soft,12,'center')
      if(i>0)line(c,[[left,12],[left,h-12]],p.grid)
    })
  }
  function guide(lam:number,cor:number){setMode(0);animate(t=>{setLambda(lambda+(lam-lambda)*t);setRho(rho+(cor-rho)*t)})}
  return <><Stage title="误差等高线第一次碰到预算边界" caption="黑点是普通最小二乘解（OLS）。同一条细椭圆上的拟合误差相等。紫色等高线经过当前解，圆或菱形的大小由解的范数算出。" canvas={<Canvas draw={draw} label="相切的误差等高线、Ridge 圆和 Lasso 菱形"/>}
  telemetry={<>{mode!==2&&<Stat label="Ridge β" value={'('+fmt(r[0],3)+', '+fmt(r[1],3)+')'}/>}
    {mode!==1&&<Stat label="Lasso β" value={'('+fmt(l[0],3)+', '+fmt(l[1],3)+')'} color="var(--accent-amber)"/>}
    {mode!==1&&l[1]===0&&<Stat label="β₂ =" value="0.000 (稀疏筛选)" color="var(--semantic-ok)"/>}</>}
  controls={<><Modes label="正则化方法" names={['并排对比','Ridge L₂','Lasso L₁']} value={mode} onChange={setMode}/>
    <Range label="惩罚强度 λ" min={0} max={.9} step={.01} digits={2} value={lambda} onChange={v=>{stop();setLambda(v)}}/>
    <Range label="预测变量相关性 ρ" min={0} max={.9} step={.01} digits={2} value={rho} onChange={v=>{stop();setRho(v)}}/></>}
    steps={[['① 零惩罚 = OLS 无约束',()=>guide(0,.2)],['② 中等惩罚：Lasso 撞角置零，Ridge 仍非零',()=>guide(.55,.2)],['③ 拉高共线性看椭圆变扁',()=>guide(.55,.9)]]}/>
  <Formula tex={String.raw`\begin{gathered}\hat\beta=\arg\min_\beta\left\{ \frac{\|y-X\beta\|_2^2}{2n}+P_\lambda(\beta)\right\}\\ P_\lambda=\htmlClass{teal}{\tfrac{\lambda}{2}\|\beta\|_2^2}\quad\text{或}\quad\htmlClass{gold}{\lambda\|\beta\|_1}\end{gathered}`} symbols={[['teal','Ridge · 圆形预算'],['gold','Lasso · 菱形预算'],['violet','与预算相切的误差等高线']]} note="这里固定 80 个样本，将两列预测变量标准化。图上两种方法共用惩罚强度 λ，各自的预算半径可以不同。在现实模型中，系数归零也可能随样本和变量尺度改变。"/></>
}
