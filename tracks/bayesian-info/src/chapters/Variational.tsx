import {useMemo,useState} from 'react'
import {bimodal,meanField,mixtureDensity} from '../engine/vi'
import {normalLog} from '../engine/numeric'
import {Canvas,Formula,Modes,Range,Stage,Stat,useTween} from '../ui/stage'
import {path} from '../ui/graphics'
import {plot,split,whole} from '../ui/plot'
const fits=[bimodal('reverse'),bimodal('forward')]
export function Variational(){
  const [mode,setMode]=useState(0),[rho,setRho]=useState(.62),[dir,setDir]=useState(0)
  const [fit,setFit]=useState(fits[0]),tween=useTween()
  const m=useMemo(()=>meanField(rho),[rho])
  function ellipse(value:number){setMode(0);tween.animate(s=>setRho(rho+(value-rho)*s))}
  function mixture(i:number){
    setMode(1);setDir(i);const target=fits[i]
    tween.animate(t=>setFit({mu:fit.mu+t*(target.mu-fit.mu),sd:fit.sd+t*(target.sd-fit.sd)}))
  }
  return <><Stage title={mode?'同一个双峰，两个近似方向':'当后验倾斜，独立近似会缩小多少？'} caption={mode?'琥珀色双峰是真实目标，青线是单个高斯近似。反向 KL 从右峰附近启动；对称的左峰也有同样好的解。正向 KL 把两峰之间的距离计入总体方差。':'琥珀椭圆沿相关方向倾斜，青色等高线表示两个参数独立的近似。内外线对应一倍和两倍尺度。右图交替更新两个近似因子，显示证据下界（ELBO）逐步提高。'}
    canvas={<Canvas label="相关目标与均值场椭圆、ELBO 收敛或双峰 KL 方向对比" draw={f=>{
      if(mode){
        const a=plot(f,whole(f),-5,5,0,.75,'双峰后验与高斯近似','潜变量 x')
        a.area([[-5,0],...path(160,u=>{const x=10*u-5;return [x,mixtureDensity(x)]}),[5,0]],f.p.gold)
        a.curve(mixtureDensity,f.p.gold,2.5);a.curve(x=>Math.exp(normalLog(x,fit.mu,fit.sd**2)),f.p.teal,3)
        return
      }
      const [left,right]=split(f,.66)
      // Equal data-unit scales preserve the shape of each covariance ellipse.
      const pixelW=left.w-56,pixelH=left.h-67,ux=2.9*Math.max(1,pixelW/pixelH),uy=2.9*Math.max(1,pixelH/pixelW)
      const a=plot(f,left,-ux,ux,-uy,uy,'目标后验与均值场近似','参数 z₁','z₂')
      for(const level of [2,1]){
        const target=path(120,u=>{const q=u*2*Math.PI;return [level*Math.cos(q),level*(rho*Math.cos(q)+m.sd*Math.sin(q))]})
        const approx=path(120,u=>[level*m.sd*Math.cos(2*Math.PI*u),level*m.sd*Math.sin(2*Math.PI*u)])
        a.area(target,f.p.gold,.055);a.trace(target,f.p.gold,2);a.trace(approx,f.p.teal,2,[5,3])
      }
      const b=plot(f,right,0,m.history.length-1,m.history[0]*1.08,.1,'证据下界 · ELBO','坐标更新','nat')
      b.trace(m.history.map((v,i)=>[i,v]),f.p.red,2)
      b.point(m.history.length-1,m.history.at(-1)!,f.p.red)
    }}/>}
    telemetry={mode?<><Stat label="近似均值" value={fit.mu.toFixed(3)}/><Stat label="近似方差" value={(fit.sd**2).toFixed(3)}/><Stat label="目标方差" value="5.263" color="var(--accent-amber)"/></>:<><Stat label="目标边际标准差" value="1.000" color="var(--accent-amber)"/><Stat label="近似标准差" value={m.sd.toFixed(3)}/><Stat label="反向 KL" value={m.kl.toFixed(3)+' nat'} color="var(--semantic-danger)"/></>}
    controls={<><Modes label="近似目标" names={['相关椭圆','双峰后验']} value={mode} onChange={v=>v?mixture(dir):ellipse(rho)}/>{mode?<Modes label="KL 方向" names={['反向 KL · 锁单峰','正向 KL · 跨双峰']} value={dir} onChange={mixture}/>:<Range label="相关性 ρ" min={0} max={.92} step={.01} digits={2} value={rho} onChange={v=>{tween.stop();setRho(v)}}/>}</>}
    steps={[[ '① 提高相关性，观察标准差收缩',()=>ellipse(.92)],['② 反向 KL 抓住右峰',()=>mixture(0)],['③ 正向 KL 匹配总体矩',()=>mixture(1)]]}/>
    <Formula tex={String.raw`\begin{aligned}\mathrm{ELBO}(q)&=\mathbb E_q[\ln p(x,z)]-\mathbb E_q[\ln q(z)]\\ &=\ln p(x)-\htmlClass{red}{D_{\rm KL}}(\htmlClass{teal}{q(z)}\,\|\,\htmlClass{gold}{p(z\mid x)})\end{aligned}`} symbols={[['teal','q · 近似分布'],['gold','p · 目标后验'],['red','KL · 下界与证据的距离']]} note="ELBO 是对数证据的下界，最小化反向 KL 等于最大化它。椭圆例中目标边际方差都是 1，最优独立近似的标准差为 √(1−ρ²)。图中以归一化目标计算下界，相当于把对数证据设为零。双峰例用 21 点高斯–厄米特求积近似反向 KL，正向 KL 的均值与方差可精确求出。"/></>
}
