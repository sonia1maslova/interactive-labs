import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { labs, type Lab } from './data/labs'
import { tracks, type Track } from './data/tracks'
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
function TrackLinks({links}: {links: Track['companionLabs']}) {
  return links.map(link => <a key={link.href} href={link.href}>{link.label} ↗</a>)
}

function FeaturedTrack({track}: {track: Extract<Track, {status: 'live'}>}) {
  const [failed, setFailed] = useState(false)
  const hasPreview = __PREVIEW_FILES__.includes(track.preview.split('/').pop()!)
  return <article className="track-featured" data-track={track.id}>
    <div className="visual"><a href={track.href} aria-label={'阅读' + track.title}>
      {hasPreview && !failed
        ? <img src={track.preview} alt={track.title + '专题导读页面'} onError={() => setFailed(true)}/>
        : <Plate kind="preview"/>}
    </a></div>
    <div className="track-details">
      <div className="caption"><span><b>专题 {track.roman}</b> ／ {track.chaptersCount} 章交互读本</span><span className="status live">已上线</span></div>
      <p className="en" lang="en">{track.en}</p>
      <h3>{track.title}</h3>
      <p className="track-summary">{track.summary}</p>
      <p className="tags">{track.tags.join('　·　')}</p>
      <div className="chapter-jumps">{track.chapterLinks.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</div>
      <div className="links"><a className="enter" href={track.href}>进入专题读本 →</a><div className="jumps"><TrackLinks links={track.companionLabs}/></div></div>
    </div>
  </article>
}

function TracksSection() {
  const liveTracks = tracks.filter(track => track.status === 'live')
  const upcomingTracks = tracks.filter(track => track.status === 'upcoming')
  return <section className="tracks-section" aria-label="系统化交互专题">
    <div className="section-head"><small lang="en">INTERACTIVE TRACKS</small><h2>系统化交互专题</h2><p>每章聚焦一个问题，从图形直觉逐步推导到数学表达。</p></div>
    <div className={'tracks-live' + (liveTracks.length > 1 ? ' multi' : '')}>
      {liveTracks.map(track => <FeaturedTrack key={track.id} track={track}/>)}
    </div>
    {upcomingTracks.length > 0 && <div className="tracks-roadmap">{upcomingTracks.map(track =>
      <article className="track-upcoming" key={track.id} data-track={track.id}>
        <div className="caption"><b>专题 {track.roman}</b><span className="status">筹建中</span></div>
        <p className="en" lang="en">{track.en}</p><h3>{track.title}</h3>
        <p className="track-summary">{track.summary}</p>
        <p className="tags">{track.tags.join('　·　')}</p>
        <div className="links"><span>先行实验台：</span><TrackLinks links={track.companionLabs}/></div>
      </article>)}</div>}
  </section>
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
    <main><section className="hero"><div><h1>交互实验室图集</h1><p>沿专题读本逐章建立直觉，也可以进入独立实验台，调节参数，观察采样轨迹与统计推断。</p></div><Surface/></section>
    <TracksSection/>
    <section className="labs-section" aria-label="独立交互实验台">
    <div className="section-head"><small lang="en">STANDALONE LABS</small><h2>独立交互实验台</h2><p>选择研究问题，或从预设场景开始实验。</p></div>
    <div className="filters"><div>{visibleFilters.map(([id,label])=><button key={id} aria-pressed={status===id} onClick={()=>setStatus(id)}>{label} <span>({labs.filter(l=>id==='all'||l.status===id).length})</span></button>)}</div>
    <select aria-label="按研究领域筛选" value={domain} onChange={e=>setDomain(e.target.value)}><option value="">全部领域</option>{[...new Set(labs.map(l=>l.domain))].map(d=><option key={d}>{d}</option>)}</select></div>
    <section className="grid" aria-label="实验室目录">{shown.map(l=><Card key={l.id} lab={l}/>)}{!shown.length&&<p>当前筛选条件下没有实验室。<button onClick={()=>{setDomain('');setStatus('all')}}>清除筛选</button></p>}</section>
    </section></main><footer>每间实验室均可独立构建，在本地离线运行。随着研究问题的演进，实验室会按需拆分或合并。</footer></>
}
createRoot(document.getElementById('root')!).render(<App/>)
