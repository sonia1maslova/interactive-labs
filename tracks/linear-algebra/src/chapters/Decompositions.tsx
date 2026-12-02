import {useMemo,useState} from 'react'
import {cca,corr,cov,eegSample,fastICA,pairedSample,pca,pls} from '../engine/decompositions'
import {norm,transpose,type Vec2} from '../engine/linalg'
import {arrow,circle,clip,fmt,line,plane,text} from '../ui/graphics'
import {Canvas,Formula,Modes,Range,Stage,Stat,useTween,type Frame} from '../ui/stage'
function signals(){
  const data=eegSample(),P=pca(data.X),I=fastICA(data.X),sources=transpose(data.sources)
  const ps=transpose(P.scores),is=transpose(I.scores)
  const order=Math.abs(corr(is[0],sources[0]))>Math.abs(corr(is[1],sources[0]))?[0,1]:[1,0]
  const rhythm=is[order[0]],blink=is[order[1]]
  const standardized=(v:number[])=>{const sd=Math.sqrt(cov(v,v));return v.map(x=>x/sd)}
  const traces=[...ps,rhythm,blink].map(standardized)
  const extent=(v:number[])=>[Math.min(-3,...v)-.2,Math.max(3,...v)+.2]
  const [xb,yb]=transpose(data.X).map(extent)
  const range=[Math.min(...traces.flat()),Math.max(...traces.flat())]
  return {X:data.X,axes:[transpose(P.vectors),transpose(I.mixing)],traces,xb,yb,range,
    recovery:[Math.abs(corr(rhythm,sources[0])),Math.abs(corr(blink,sources[1]))]}
}
let signalCache:ReturnType<typeof signals>|undefined
export function Decompositions(){
  const [tab,setTab]=useState(0),[rho,setRho]=useState(.35),[start,setStart]=useState(.1),[focus,setFocus]=useState(1),{animate,stop}=useTween()
  const eeg=signalCache??(signalCache=signals())
  const paired=useMemo(()=>{const {X,Y}=pairedSample(rho);return [cca(X,Y),pls(X,Y)]},[rho])
  function draw({c,w,h,p}:Frame){
    const small=w<480
    if(tab===0){
      const cut=w*(small?.39:.43),[xmin,xmax]=eeg.xb,[ymin,ymax]=eeg.yb
      const u=Math.min((cut-20)/(xmax-xmin),(h-88)/(ymax-ymin))
      const fr=plane(cut/2-(xmin+xmax)*u/2,h/2+(ymin+ymax)*u/2,u),pt=fr.xy
      text(c,'双通道观测',cut/2,23,p.soft,small?11:14,'center')
      clip(c,0,39,cut,h-50,()=>{
        line(c,[pt([-8,0]),pt([8,0])],p.strong);line(c,[pt([0,-8]),pt([0,8])],p.strong)
        c.save();c.globalAlpha=.26;for(const v of eeg.X)circle(c,...pt(v as Vec2),small?1.5:2,p.muted);c.restore()
        eeg.axes.forEach((axes,i)=>axes.forEach(v=>{
          const r=2.8/norm(v),u:Vec2=[r*v[0],r*v[1]],col=i===0?p.gold:p.teal
          line(c,[pt([-u[0],-u[1]]),pt(u)],col,i===focus?1.5:.9,i===0?[4,3]:[])
          arrow(c,pt([0,0]),pt(u),col,i===focus?2.4:1.2)
        }))
      })
      text(c,'通道 1 × 通道 2',cut/2,h-19,p.soft,small?10:12,'center')
      line(c,[[cut,12],[cut,h-12]],p.grid)
      const x0=cut+(small?9:20),x1=w-(small?9:20),top=44,row=(h-78)/4
      const from=Math.round(start*100),N=160
      text(c,'同一时段的分量',x0,22,p.soft,small?11:14)
      eeg.traces.forEach((trace,i)=>{
        const plotTop=top+i*row+14, gain=(row-20)/(eeg.range[1]-eeg.range[0])
        const base=plotTop+eeg.range[1]*gain,col=i<2?p.gold:p.teal
        text(c,['PCA 1','PCA 2','ICA · 节律','ICA · 眨眼'][i],x0,top+i*row+4,col,small?10:12)
        line(c,[[x0,base],[x1,base]],p.grid)
        clip(c,x0,top+i*row+12,x1-x0,row-12,()=>{
          const points=Array.from({length:N},(_,k):Vec2=>[x0+k/(N-1)*(x1-x0),base-trace[from+k]*gain])
          line(c,points,col,(i<2?0:1)===focus?1.8:1.15)
        })
      })
      text(c,fmt(start,1)+' s',x0,h-17,p.soft,11);text(c,fmt(start+1.6,1)+' s',x1,h-17,p.soft,11,'right')
    }else{
      paired.forEach((v,i)=>{
        const width=w/2,left=i*width,margin=small?14:26,col=i===0?p.teal:p.gold
        const x0=left+margin,x1=left+width-margin,y0=70,y1=h*.63
        const extent=Math.max(...v.tx.map(Math.abs),...v.ty.map(Math.abs))*1.05
        const scale=Math.min(x1-x0,y1-y0)/(2*extent),cx=(x0+x1)/2,cy=(y0+y1)/2
        text(c,i===0?'CCA':'PLS',cx,21,col,19,'center',true)
        text(c,'r '+fmt(v.correlation,3)+'   cov '+fmt(v.covariance,3),cx,46,p.soft,small?10:13,'center')
        line(c,[[x0,cy],[x1,cy]],p.strong);line(c,[[cx,y0],[cx,y1]],p.strong)
        c.save();c.globalAlpha=.58;v.tx.forEach((s,j)=>circle(c,cx+scale*s,cy-scale*v.ty[j],small?1.8:2.2,col));c.restore()
        text(c,'脑得分 × 行为得分',cx,y1+14,p.soft,11,'center')
        const by=h*.84,bw=x1-x0
        text(c,'脑权重范数  '+fmt(v.weightNorm),x0,by-19,p.ink,small?11:13)
        c.fillStyle=p.grid;c.fillRect(x0,by,bw,9)
        c.fillStyle=col;c.fillRect(x0,by,bw*v.weightNorm/6,9)
        text(c,'0',x0,by+23,p.soft,10);text(c,'6',x1,by+23,p.soft,10,'right')
        if(i)line(c,[[left,10],[left,h-10]],p.grid)
      })
    }
  }
  function signal(method:number,to:number){
    setTab(0);setFocus(method);animate(t=>setStart(start+(to-start)*t))
  }
  function compare(){setTab(1);animate(t=>setRho(rho+(.96-rho)*t))}
  return <><Stage title={tab===0?'两路脑电里，谁带着眨眼？':'同一组脑与行为数据，两种最优方向'} caption={tab===0?'两种方法使用相同的 600 次观测。金色虚线表示 PCA 的正交轴，蓝绿色实线表示 ICA 估计的源在传感器空间中的方向。右图将每条分量标准化，四条波形共用时间轴与幅度刻度。':'每个点代表一名模拟受试者。两幅图分别给出脑得分与行为得分的相关和协方差。下方横条按同一尺度显示脑侧权重长度。'}
  canvas={<Canvas draw={draw} label={tab===0?'脑电散点、PCA 和 ICA 方向与四条同步分量时序':'CCA 和 PLS 配对得分散点与权重范数'}/>}
  telemetry={tab===0?<><Stat label="节律回收 |r|" value={fmt(eeg.recovery[0],3)}/><Stat label="眨眼回收 |r|" value={fmt(eeg.recovery[1],3)}/><Stat label="节律" value="8 Hz"/></>:<><Stat label="CCA 相关" value={fmt(paired[0].correlation,3)}/><Stat label="PLS 协方差" value={fmt(paired[1].covariance,3)} color="var(--accent-amber)"/></>}
  controls={<><Modes label="数据结构" names={['单组信号 · PCA / ICA','双模态 · CCA / PLS']} value={tab} onChange={n=>{stop();setTab(n)}}/>
  {tab===0?<Range label="时间窗起点（秒）" min={0} max={4.4} step={.01} digits={2} value={start} onChange={n=>{stop();setStart(n)}}/>:<Range label="脑特征间相关 ρ" min={0} max={.96} step={.01} digits={2} value={rho} onChange={n=>{stop();setRho(n)}}/>}</>}
  steps={[['① 看 PCA 两条分量里的眨眼',()=>signal(0,.03)],['② 对照 ICA 分离出的节律与眨眼',()=>signal(1,1.43)],['③ 提高共线性，比较两组权重',compare]]}/>
  {tab===0?<Formula tex={String.raw`\begin{gathered}\htmlClass{gold}{\mathrm{PCA}}:\ \max_{\|u\|=1}\operatorname{Var}(Xu)\\ \htmlClass{teal}{\mathrm{ICA}}:\quad X=SA^\top,\quad s_i\perp\!\!\!\perp s_j\ (i\ne j)\end{gathered}`} symbols={[['gold','PCA · 最大方差方向'],['teal','ICA · 独立源的混合方向']]} note="PCA 将二阶相关降为零。ICA 在白化后用 tanh 固定点迭代寻找非高斯的独立源。本例是满秩线性混合，恢复结果允许改变符号和排列。独立性是模型假设，真实脑电未必满足。"/>:
  <Formula tex={String.raw`\begin{gathered}\htmlClass{teal}{\mathrm{CCA}}:\ \max_{a,b}\operatorname{Corr}(Xa,Yb)\\ \htmlClass{gold}{\mathrm{PLS}}:\ \max_{\|u\|=\|v\|=1}\operatorname{Cov}(Xu,Yv)\end{gathered}`} symbols={[['teal','CCA · 得分方差归一'],['gold','PLS · 权重长度归一']]} note="CCA 先按各组内部协方差白化，近共线方向的权重可被放大；内部协方差奇异时，普通白化失效。这里的 SVD-PLS 直接分解交叉协方差。两种规范化不同，权重范数也不能单独作为样本外稳定性的证明。"/>}</>
}
