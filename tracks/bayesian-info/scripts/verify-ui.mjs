import assert from 'node:assert/strict'
import {existsSync,mkdirSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const out=resolve('.qa'),temp=join(out,'temp')
mkdirSync(temp,{recursive:true})
for(const key of ['TEMP','TMP','TMPDIR'])process.env[key]=temp
const {chromium}=await import('playwright-core')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(v=>v&&existsSync(v))
assert.ok(executablePath,'Set CHROME_PATH to an installed Chromium browser')
const documentPath=resolve('dist/index.html'),url=pathToFileURL(documentPath).href
assert.deepEqual(readdirSync(resolve('dist')),['index.html'])
const html=readFileSync(documentPath,'utf8')
assert.doesNotMatch(html,/<script[^>]*(?:type="module"|\bsrc=)/)
const slugs=['','01-maxent','02-bayes-conjugate','03-mcmc','04-vi','05-hierarchical','06-bayes-factor','07-loo-cv']
const hash=i=>'#/'+slugs[i]
const shotNames={0:'00-overview-light',2:'02-bayes-conjugate-light',3:'03-mcmc-dark',4:'04-vi-light',5:'05-hierarchical-light',7:'07-loo-cv-light'}
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking','--disable-component-update']})
const errors=[],requests=[],screens=[]
function listen(page,offline){
  page.on('pageerror',e=>errors.push('page: '+e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())})
  page.on('requestfailed',r=>errors.push('request: '+r.url()+' '+r.failure()?.errorText))
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
}
async function settle(page){
  await page.evaluate(()=>document.fonts.ready)
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
}
async function ready(page,i){
  await page.waitForFunction(h=>location.hash===h&&document.querySelector('nav [aria-current=page]')?.getAttribute('href')===h,hash(i))
  await page.locator(i?'.stage canvas':'.cover-plate canvas').waitFor()
  await settle(page)
}
async function metrics(page,i){
  const m=await page.evaluate(()=>{
    const canvas=document.querySelector('main canvas'),c=canvas.getContext('2d')
    const {data}=c.getImageData(0,0,canvas.width,canvas.height),colors=new Set()
    for(let j=0;j<data.length;j+=4*11)colors.add((data[j]<<16)+(data[j+1]<<8)+data[j+2])
    const fonts=Array.from(document.styleSheets).flatMap(s=>Array.from(s.cssRules)).filter(r=>r.type===CSSRule.FONT_FACE_RULE)
    return {overflow:document.documentElement.scrollWidth-innerWidth,colors:colors.size,top:document.querySelector('.top').offsetHeight,
      dpr:canvas.width/canvas.clientWidth,ratio:devicePixelRatio,formulas:document.querySelectorAll('.katex').length,
      errors:document.querySelectorAll('.katex-error').length,mathOverflow:[...document.querySelectorAll('.math')].some(e=>e.scrollWidth>e.clientWidth+1),
      fontCount:fonts.length,localSwap:fonts.every(r=>r.style.getPropertyValue('font-display')==='swap'&&r.style.getPropertyValue('src').includes('data:'))}
  })
  assert.equal(m.overflow,0,'page overflow '+hash(i));assert.equal(m.mathOverflow,false,'formula overflow '+hash(i))
  assert.equal(m.top,56);assert.ok(m.colors>20,'blank canvas '+hash(i));assert.ok(Math.abs(m.dpr-m.ratio)<.02)
  assert.equal(m.formulas,Number(i!==0));assert.equal(m.errors,0);assert.ok(m.fontCount>10&&m.localSwap,'embedded swap fonts')
  assert.equal(await page.locator('.hub-back,.companion-link').count(),0)
}
const read=page=>page.locator('.readouts').innerText()
const raster=page=>page.locator('.stage canvas').evaluate(c=>c.toDataURL())
async function guide(page,i,n){
  const b=page.locator('[data-step="'+n+'"]'),before=await raster(page)
  await b.click()
  await page.waitForTimeout([4,5].includes(i)?700:75)
  assert.equal(await b.getAttribute('aria-pressed'),'true')
  assert.notEqual(await raster(page),before,'unchanged guide '+hash(i)+' step '+n)
}
async function shot(page,i){
  const name=shotNames[i]+'.png'
  await page.evaluate(()=>window.scrollTo(0,0));await settle(page)
  await page.screenshot({path:join(out,name),animations:'disabled'})
  const size=statSync(join(out,name)).size
  assert.ok(size>15000);screens.push(name)
  console.log('Screenshot .qa/'+name+'  '+size+' bytes')
}
async function fps(page,buttonName,width){
  await page.getByRole('button',{name:buttonName,exact:true}).click()
  const m=await page.evaluate(async()=>{
    const canvas=document.querySelector('.stage canvas'),ctx=canvas.getContext('2d'),clear=ctx.clearRect,frames=[]
    const before=canvas.toDataURL()
    ctx.clearRect=function(...args){frames.push(performance.now());return clear.apply(this,args)}
    try{
      await new Promise(done=>setTimeout(done,1450))
      const deltas=frames.slice(1).map((v,i)=>v-frames[i]).sort((a,b)=>a-b)
      return {fps:1000*(frames.length-1)/(frames.at(-1)-frames[0]),count:frames.length,p95:deltas[Math.floor(deltas.length*.95)],changed:before!==canvas.toDataURL()}
    }finally{delete ctx.clearRect}
  })
  console.log(width+' px '+buttonName+'  '+m.fps.toFixed(1)+' canvas fps, '+m.count+' painted frames, p95 '+m.p95?.toFixed(1)+' ms')
  assert.ok(m.changed&&m.count>=50&&m.fps>=45,'animation gate '+JSON.stringify(m))
  await page.getByRole('button',{name:/Ⅱ 暂停/}).click()
  const stopped=await raster(page);await page.waitForTimeout(100);assert.equal(await raster(page),stopped,'pause did not freeze')
}
async function tweenFps(page,step,width,chapter){
  const m=await page.evaluate(async n=>{
    const canvas=document.querySelector('.stage canvas'),context=canvas.getContext('2d'),clear=context.clearRect
    const frames=[],before=canvas.toDataURL()
    context.clearRect=function(...args){frames.push(performance.now());return clear.apply(this,args)}
    try{
      document.querySelector('[data-step="'+n+'"]').click()
      await new Promise(done=>setTimeout(done,800))
      const times=frames.filter((t,i)=>!i||t-frames[i-1]>4)
      return {fps:1000*(times.length-1)/(times.at(-1)-times[0]),count:times.length,changed:before!==canvas.toDataURL()}
    }finally{delete context.clearRect}
  },step)
  console.log(width+' px chapter '+chapter+' easing '+m.fps.toFixed(1)+' canvas fps, '+m.count+' painted frames')
  assert.ok(m.changed&&m.count>20&&m.fps>=45,'eased transition '+JSON.stringify(m))
}
async function controls(page,i,width){
  if(i===1){
    await page.getByRole('button',{name:'仅知范围',exact:true}).click()
    assert.equal(await page.getByRole('slider',{name:'约束均值 μ'}).isDisabled(),true)
    await page.getByRole('slider',{name:'额外偏好 α'}).press('Home')
    assert.match(await read(page),/KL 散度\s*0\.0000/)
  }
  if(i===2){
    const n=page.getByRole('slider',{name:'已观察次数 n'})
    await n.press('Home');await page.getByRole('button',{name:'怀疑 Beta(2,8)'}).click()
    assert.match(await read(page),/0\.200/)
    await fps(page,'▶ 逐次观察',width)
    await page.locator('[data-step="2"]').click()
    await n.press('End');assert.equal(await n.inputValue(),'80')
    await page.getByRole('button',{name:'乐观 Beta(8,2)'}).click()
    await page.locator('[data-step="2"]').click()
  }
  if(i===3){
    await page.getByRole('button',{name:'并排对比',exact:true}).click()
    assert.match(await read(page),/MH/);assert.match(await read(page),/HMC/)
    await page.locator('[data-step="2"]').click()
    await fps(page,'▶ 播放轨迹',width)
  }
  if(i===4){
    assert.match(await read(page),/5\.263/)
    await page.getByRole('button',{name:'相关椭圆',exact:true}).click()
    await page.getByRole('slider',{name:'相关性 ρ'}).press('Home')
    assert.match(await read(page),/1\.000/)
    await tweenFps(page,1,width,'04')
  }
  if(i===5){
    const box=page.getByRole('checkbox',{name:'显示真实潜值'}),before=await raster(page)
    await box.uncheck();assert.notEqual(await raster(page),before);await box.check()
    const beforeRead=await read(page)
    await page.getByRole('slider').press('End');assert.notEqual(await read(page),beforeRead)
    await tweenFps(page,3,width,'05')
  }
  if(i===6){
    await page.getByRole('slider',{name:'先验宽度 s₀'}).press('End');assert.match(await read(page),/偏向 H₀/)
    await page.getByRole('button',{name:'奥卡姆剃刀 M₁–M₃'}).click()
    assert.match(await read(page),/证据最高/)
  }
  if(i===7){
    await page.locator('[data-step="2"]').click();assert.match(await read(page),/需核查/)
    const box=page.getByRole('checkbox'),before=await raster(page)
    await box.uncheck();assert.notEqual(await raster(page),before);await box.check()
  }
}
try{
  for(const [width,height,dpr] of [[1440,900,1],[390,844,2]]){
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,offline:true}),page=await ctx.newPage()
    listen(page,true)
    for(let i=0;i<slugs.length;i++){
      await page.goto(url+hash(i));await ready(page,i);await metrics(page,i)
      if(!i){
        assert.equal(await page.locator('.roadmap li').count(),7)
        if(width===390){
          await page.locator('.menu').click();await page.getByRole('dialog').locator('a[href="#/03-mcmc"]').click();await ready(page,3)
          assert.equal(await page.getByRole('dialog').count(),0)
          await page.goto(url+hash(0));await ready(page,0)
        }else{
          assert.equal(await page.locator('aside').evaluate(e=>e.offsetWidth),248)
          await page.locator('.menu').click();assert.equal(await page.locator('aside').isVisible(),false);await page.locator('.menu').click()
          await shot(page,0)
        }
        await page.locator('.cta').click();await ready(page,1)
      }else{
        assert.equal(await page.locator('[data-step]').count(),3)
        for(const n of [1,2,3])await guide(page,i,n)
        await controls(page,i,width);await metrics(page,i)
        if(i===3){
          await page.locator('main').focus();await page.keyboard.press('t')
          assert.equal(await page.evaluate(()=>localStorage.getItem('interactive-labs-theme')),'dark')
          await page.reload();await ready(page,i);assert.equal(await page.locator('html').getAttribute('data-theme'),'dark')
          await page.locator('[data-step="2"]').click();if(width===1440)await shot(page,i)
          await page.locator('.theme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
        }else if(width===1440&&shotNames[i])await shot(page,i)
        await page.locator('a[rel=prev]').click();await ready(page,i-1)
        await page.locator('main').focus();await page.keyboard.press('ArrowRight');await ready(page,i)
        await page.locator('a[rel=next]').click();await ready(page,i===7?0:i+1)
      }
      console.log(width+'×'+height+' '+hash(i)+' PASS')
    }
    await ctx.close()
  }
  const ctx=await browser.newContext()
  await ctx.route('**/*',async route=>{
    const u=new URL(route.request().url())
    assert.equal(u.origin,'https://book.test');assert.equal(u.pathname,'/atlas/tracks/bayesian-info/')
    await route.fulfill({contentType:'text/html; charset=utf-8',body:html})
  })
  const p=await ctx.newPage();listen(p,false)
  for(const embed of [false,true]){
    await p.goto('https://book.test/atlas/tracks/bayesian-info/'+(embed?'?embed=1':'')+hash(2));await ready(p,2)
    assert.equal(await p.locator('a.hub-back[href="../../"]').count(),embed?0:1)
    for(const name of ['info-prior','mcmc'])assert.equal(await p.locator('a.companion-link[href="../../'+name+'/"]').count(),1)
    console.log('HTTP route'+(embed?' ?embed=1':'')+' link visibility PASS')
  }
  await ctx.close();assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);assert.equal(screens.length,6)
  console.log('16/16 offline routes. Page/console/network errors=0, external HTTP requests=0, overflow=0. KaTeX, embedded fonts, canvas, controls, guides, drawer, navigation and theme persistence PASS.')
  console.log('dist/index.html '+statSync(documentPath).size+' bytes; screenshots '+screens.length+'/6.')
}finally{await browser.close()}
