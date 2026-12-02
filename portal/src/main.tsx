import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { labs, type Lab } from './data/labs'
import { Surface, Plate } from './Plates'
import './style.css'

declare const __PREVIEW_FILES__: string[]
const themeKey = 'interactive-labs-theme'
const filters = [['all','全部'], ['live','已上线'], ['upcoming','筹建中']] as const

const visibleFilters = filters.filter(([id]) => id !== 'upcoming' || labs.some(l => l.status === 'upcoming'))

function Card({lab}: {lab: Lab}) {
  const [failed, setFailed] = useState(false)
  const preview = lab.status === 'live' && __PREVIEW_FILES__.includes(lab.preview.split('/').pop()!)
  return <article data-lab={lab.id}>
    <div className="caption"><span><b>{lab.number}</b> ／ {lab.domain}</span><span className={'status '+lab.status}>{lab.status === 'live' ? '已上线' : '筹建中'}</span></div>
    <div className="visual">{lab.status === 'live' ? <a href={lab.href} aria-label={'进入'+lab.title}>
      {preview && !failed ? <img src={lab.preview} alt={lab.title+'操作界面'} onError={()=>setFailed(true)}/> : <Plate kind="preview"/>}
    </a> : <Plate kind={lab.plate}/>}</div>
    <div className="details"><p className="en" lang="en">{lab.en}</p><h2>{lab.title}</h2><p className="question">{lab.question}</p><p className="tags">{lab.tags.join('　·　')}</p>
    {lab.status==='live' && <div className="links"><a className="enter" href={lab.href}>进入实验室 →</a><div className="jumps">{lab.quickLinks.map(l=><a key={l.href} href={l.href}>{l.label}</a>)}</div></div>}
    </div></article>
}
function App() {
  const [theme,setTheme] = useState<'light'|'dark'>(()=>{try {return localStorage.getItem(themeKey)==='dark'?'dark':'light'}catch{return 'light'}})
  const [status,setStatus]=useState('all')
  const [domain,setDomain]=useState('')
  const toggle=()=>setTheme(prev=>prev==='light'?'dark':'light')
  useEffect(()=>{document.documentElement.dataset.theme=theme
    try {localStorage.setItem(themeKey,theme)} catch { /* Storage may be unavailable offline. */ }
  },[theme])
  useEffect(()=>{const key=(e: KeyboardEvent)=>{
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase()==='t' && !(e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input, textarea, select')))) toggle()
  };window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)},[])
  const shown=labs.filter(l=>(status==='all'||l.status===status)&&(!domain||l.domain===domain))
  return <><header><div className="bar"><div className="identity"><img src="./favicon.svg" alt=""/><div><strong>科研数学与方法直觉实验室</strong><small>INTERACTIVE LABS ATLAS</small></div></div><nav><a href="https://sonia1maslova.github.io/academic-site/">学术主页 ↗</a><a href="https://github.com/sonia1maslova/interactive-labs">GitHub ↗</a><button className="theme" onClick={toggle} aria-label="切换主题" title="切换主题 (T)">{theme==='light'?'☾':'☀'}</button></nav></div></header>
    <main><section className="hero"><div><h1>交互实验室图集</h1><p>从一个研究问题出发，调节参数，观察采样轨迹、空间变换与统计推断。</p></div><Surface/></section>
    <div className="filters"><div>{visibleFilters.map(([id,label])=><button key={id} aria-pressed={status===id} onClick={()=>setStatus(id)}>{label} <span>({labs.filter(l=>id==='all'||l.status===id).length})</span></button>)}</div>
    <select aria-label="按研究领域筛选" value={domain} onChange={e=>setDomain(e.target.value)}><option value="">全部领域</option>{[...new Set(labs.map(l=>l.domain))].map(d=><option key={d}>{d}</option>)}</select></div>
    <section className="grid" aria-label="实验室目录">{shown.map(l=><Card key={l.id} lab={l}/>)}{!shown.length&&<p>当前筛选条件下没有实验室。<button onClick={()=>{setDomain('');setStatus('all')}}>清除筛选</button></p>}</section>
    </main><footer>每间实验室均可独立构建，在本地离线运行。随着研究问题的演进，实验室会按需拆分或合并。</footer></>
}
createRoot(document.getElementById('root')!).render(<App/>)
