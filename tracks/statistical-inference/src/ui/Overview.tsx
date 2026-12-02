import {chapters,num,href} from '../chapters/content'
import {Canvas,type Frame} from './stage'
import {line,arrow,circle,text,path,fill} from './graphics'
function plate({c,w,h}:Frame){
  const step=w/3,cy=h*.48,r=Math.min(step*.29,h*.31),blue='#62c6d7',gold='#f7b965',white='#e3ecee'
  c.fillStyle='#1b2a35';c.fillRect(0,0,w,h)
  c.strokeStyle='#33434b';c.lineWidth=.55
  for(let i=0;i<w;i+=14){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke()}
  for(let i=0;i<h;i+=14){c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}
  const x=step*.5
  for(let j=0;j<3;j++)for(let i=0;i<10;i++){
    c.globalAlpha=.22+.73*(j===0?1:j===1?+(i>4):(i%4)/3);c.fillStyle=j===1?gold:blue;c.fillRect(x-r+j*r*.25,cy-r*.8+i*r*.16,r*.21,r*.12)
  }
  c.globalAlpha=1
  const origin:[number,number]=[x-r*.12,cy+r*.66],foot:[number,number]=[x+r*.67,cy+r*.26],tip:[number,number]=[x+r*.22,cy-r*.53]
  line(c,[origin,[x+r,cy+r*.09]],white,1);arrow(c,origin,tip,blue,2);line(c,[tip,foot],gold,1.6,[3,3]);circle(c,...foot,2.6,gold)
  const center=1.5*step,base=cy+r*.7
  const curve=(mu:number,t:number):[number,number]=>[center+(2*t-1)*r*1.3,base-r*1.45*Math.exp(-.5*((t-mu)/.18)**2)]
  const tail=path(35,t=>curve(.62,.68+t*.32))
  fill(c,[[tail[0][0],base],...tail,[tail.at(-1)![0],base]],gold,.45)
  line(c,path(70,t=>curve(.36,t)),blue,2);line(c,path(70,t=>curve(.62,t)),gold,2);line(c,[[center-1.3*r,base],[center+1.3*r,base]],white,.8)
  const mid=2.5*step
  const dag=(dx:number,dy:number,collider:boolean)=>{
    const node=(i:number):[number,number]=>[mid+dx+(i-1)*r*.58,cy+dy+(i===1?-1:1)*r*.18]
    for(const i of [0,2]){const a=node(collider?i:1),b=node(collider?1:i);arrow(c,a,b,collider?gold:blue,1.5)}
    for(let i=0;i<3;i++)circle(c,...node(i),4.2,white)
  }
  dag(-r*.13,-r*.4,false);dag(r*.13,r*.4,true)
  ;['设计矩阵与投影','显著门槛与功效','开放与阻断路径'].forEach((label,i)=>text(c,label,step*(i+.5),h-20,white,w<480?10:13,'center'))
  for(const i of [1,2])text(c,'→',i*step,cy,'#95aab4',15,'center')
}
export function Overview(){return <article className="overview">
  <div className="chapter-meta"><span className="chapter-pill">专题 III</span><span>交互式统计读本</span></div>
  <h1>统计推断、实验设计<br/>与因果图</h1><p className="english-title">Track III · Statistical Inference, Design &amp; Causal DAGs</p>
  <p className="cover-lead">从一次记忆训练实验出发，看设计怎样决定比较，误差怎样改变结论，以及同一张散点图为什么容得下两种因果解释。</p>
  <a className="cta" href={href(1)}>从第 01 章开始 <span>→</span></a>
  <figure className="cover-plate"><Canvas draw={plate} label="从一般线性模型设计矩阵、统计功效检验力分布到三节点因果有向无环图"/><figcaption>从观测到因果解释<span>七个可重复的实验</span></figcaption></figure>
  <section className="roadmap"><h2>七章路线图</h2><p>先建立比较，再检查显著性筛选与观测之间的依赖。最后引入因果图，决定哪些变量应该控制。</p><ol>{chapters.map((ch,i)=><li key={ch.slug}><a href={href(i+1)}><span className="road-number">{num(i+1)}</span><div><div className="road-meta">前置依赖 · {ch.prereq}</div><h3>{ch.short}<small>{ch.sub}</small></h3><p>{ch.question}</p></div><span className="road-arrow">↗</span></a></li>)}</ol></section></article>}
