import assert from 'node:assert/strict'
import {existsSync,mkdirSync,readFileSync,statSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const out=resolve('.qa'),temp=join(out,'temp')
mkdirSync(temp,{recursive:true})
for(const key of ['TEMP','TMP','TMPDIR'])process.env[key]=temp
const {chromium}=await import('playwright-core')
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
assert.ok(executablePath,'Set CHROME_PATH to an installed Chromium executable')
const browser=await chromium.launch({executablePath,headless:true,args:['--disable-background-networking','--disable-component-update','--disable-renderer-backgrounding']})
const slugs=['','01-fourier-conv','02-filter-phase','03-time-freq','04-aperiodic','05-coupling','06-phase-plane','07-limit-cycle']
const hash=i=>'#/'+slugs[i],local=pathToFileURL(resolve('dist/index.html')).href
const errors=[],network=[],failed=[],shots=[]
const doc=readFileSync(resolve('dist/index.html'))
assert.deepEqual(readdirSync('dist'),['index.html'])
assert.doesNotMatch(doc.toString(),/<script[^>]+(?:src=|type="module")/)
console.log('Single offline classic document: '+doc.byteLength+' bytes')
function listen(page){
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('requestfailed',r=>failed.push(r.url()+' '+r.failure()?.errorText))
}
async function settle(page){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
}
async function route(page,i){
  await page.waitForFunction(h=>document.querySelector('nav [aria-current="page"]')?.getAttribute('href')===h,hash(i))
  await page.locator('main canvas').waitFor()
  await settle(page)
}
async function metrics(page,i){
  const data=await page.evaluate(()=>{
    const canvas=document.querySelector('main canvas'),context=canvas.getContext('2d')
    const {data}=context.getImageData(0,0,canvas.width,canvas.height),colors=new Set()
    for(let j=0;j<data.length;j+=4*13)colors.add((data[j]<<16)+(data[j+1]<<8)+data[j+2])
    const fonts=Array.from(document.styleSheets).flatMap(s=>Array.from(s.cssRules)).filter(r=>r.type===CSSRule.FONT_FACE_RULE)
    const math=document.querySelector('.math'),aside=document.querySelector('aside')
    return {overflow:document.documentElement.scrollWidth-innerWidth,formulaOverflow:math?math.scrollWidth-math.clientWidth:0,
      colors:colors.size,formulas:document.querySelectorAll('.katex').length,broken:document.querySelectorAll('.katex-error').length,
      dpr:Math.abs(canvas.width/canvas.clientWidth-devicePixelRatio),top:document.querySelector('.top').offsetHeight,
      sidebar:aside.offsetWidth,fonts:fonts.length,localFonts:fonts.every(r=>r.style.fontDisplay==='swap'&&r.style.src.includes('data:')),
      invalid:/NaN|Infinity/.test(document.querySelector('main').innerText)}
  })
  const context=hash(i)+' '+JSON.stringify(data)
  assert.equal(data.overflow,0,context);assert.ok(data.formulaOverflow<=1,context)
  assert.ok(data.colors>12,context);assert.equal(data.formulas,i?1:0,context);assert.equal(data.broken,0,context)
  assert.ok(data.dpr<.02&&data.top===56&&data.fonts>10&&data.localFonts&&!data.invalid,context)
  assert.equal(data.sidebar,page.viewportSize().width>=1024?248:0)
  assert.equal(await page.locator('.hub-back,.companion-link').count(),0)
}
const readout=p=>p.locator('.readouts').innerText()
async function guide(p,i){
  const button=p.locator('[data-step="'+i+'"]')
  await button.click();await settle(p);assert.equal(await button.getAttribute('aria-pressed'),'true')
}
async function capture(p,name){
  await p.evaluate(()=>window.scrollTo(0,0));await settle(p)
  const file=join(out,name+'.png');await p.screenshot({path:file,animations:'disabled'})
  const bytes=statSync(file).size;assert.ok(bytes>15000)
  shots.push(name);console.log('Screenshot '+name+'.png: '+bytes+' bytes')
}
async function fps(p,label){
  const canvas=p.locator('.stage canvas');await canvas.scrollIntoViewIfNeeded()
  const result=await canvas.evaluate(async el=>{
    const before=el.toDataURL()
    window.paintTimes=[]
    await new Promise(resolve=>setTimeout(resolve,1450))
    const times=window.paintTimes.filter(v=>v.canvas===el).map(v=>v.t)
    window.paintTimes=null
    const delta=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    return {frames:times.length,fps:(times.length-1)*1000/(times.at(-1)-times[0]),p95:delta[Math.floor(delta.length*.95)],changed:before!==el.toDataURL()}
  })
  console.log(label+': '+result.frames+' canvas paints, '+result.fps.toFixed(1)+' fps, p95 '+result.p95?.toFixed(1)+' ms')
  assert.ok(result.changed&&result.fps>=45,label+' '+JSON.stringify(result))
}
async function interactions(p,i,desktop){
  if(i===1){
    await guide(p,1);assert.match(await readout(p),/0\.4000/)
    await guide(p,2);assert.match(await readout(p),/0\.0000/)
    await guide(p,3);assert.equal(await p.getByRole('slider').inputValue(),'94')
    await guide(p,1);await p.getByRole('button',{name:'▶ 自动扫描'}).click()
    await p.waitForFunction(()=>+document.querySelector('input[type=range]').value>4.15)
    if(desktop)await fps(p,'1440 winding sweep')
    await p.getByRole('button',{name:'Ⅱ 暂停'}).click()
  }else if(i===2){
    await guide(p,1);assert.equal(await p.locator('select').inputValue(),'6');assert.match(await readout(p),/85\.0 ms/)
    await guide(p,2);assert.equal(await p.getByRole('button',{name:'仅看零相位'}).getAttribute('aria-pressed'),'true')
    await guide(p,3);assert.equal(await p.locator('select').inputValue(),'2')
    await p.locator('select').selectOption('6');if(desktop)await capture(p,'02-filter-phase-light')
  }else if(i===3){
    await guide(p,1);const narrow=await readout(p)
    await guide(p,2);assert.notEqual(await readout(p),narrow)
    await guide(p,3);assert.equal(await p.getByRole('slider').inputValue(),'9')
    await p.getByRole('button',{name:'并排比较',exact:true}).click()
    if(desktop)await capture(p,'03-time-freq-light')
  }else if(i===4){
    await guide(p,1);await guide(p,2);assert.equal(await p.getByRole('button',{name:'扣除背景 开'}).getAttribute('aria-pressed'),'true')
    await guide(p,3);assert.equal(await p.getByRole('slider',{name:'α 峰高 A'}).inputValue(),'0')
    await p.locator('main').focus();await p.keyboard.press('t')
    assert.equal(await p.evaluate(()=>localStorage.getItem('interactive-labs-theme')),'dark')
    await p.reload();await route(p,i);assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
    await guide(p,2);if(desktop)await capture(p,'04-aperiodic-dark')
    await p.getByRole('button',{name:'切换明暗主题（T）'}).click()
    assert.equal(await p.locator('html').getAttribute('data-theme'),'light')
  }else if(i===5){
    await guide(p,1);const smooth=await readout(p);await guide(p,2);assert.notEqual(await readout(p),smooth)
    await guide(p,3);assert.match(await readout(p),/0\.784 \/ -0\.779/);assert.match(await readout(p),/0\.239 \/ 0\.228/)
    await p.getByRole('slider',{name:'单向驱动强度'}).press('Home');assert.doesNotMatch(await readout(p),/0\.784/)
  }else if(i===6){
    await guide(p,1);await guide(p,2)
    const canvas=p.locator('.stage canvas');await canvas.scrollIntoViewIfNeeded()
    const b=await canvas.boundingBox(),x=b.x+b.width*.30,y=b.y+b.height*.33
    const initial=await p.locator('.caption').innerText()
    await p.mouse.move(x,y);await p.mouse.down()
    const clicked=await p.locator('.caption').innerText()
    assert.notEqual(clicked,initial,'click reseeds phase plane')
    await p.mouse.move(x+18,y+12,{steps:3});await p.mouse.up()
    assert.notEqual(await p.locator('.caption').innerText(),clicked,'drag changes the launch point')
    await guide(p,3);assert.match(await readout(p),/失稳/)
    await fps(p,(desktop?'1440':'390')+' phase-plane RK4')
    if(desktop)await capture(p,'06-phase-plane-light')
  }else if(i===7){
    await guide(p,1);await guide(p,2)
    await fps(p,(desktop?'1440':'390')+' dual limit-cycle RK4')
    if(desktop)await capture(p,'07-limit-cycle-light')
    await guide(p,3)
    const state=p.getByLabel('输入和记忆状态')
    await p.waitForFunction(()=>/h = 0\.0.*x = [01]\./.test(document.querySelector('[aria-label="输入和记忆状态"]')?.textContent??''))
    await p.getByRole('button',{name:'负脉冲 −'}).click()
    await p.waitForFunction(()=>/h = 0\.0.*x = -/.test(document.querySelector('[aria-label="输入和记忆状态"]')?.textContent??''))
    assert.match(await state.textContent(),/x = -/)
  }
}
try{
  for(const [width,height,dpr] of [[1440,900,1],[390,844,2]]){
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,offline:true})
    await ctx.addInitScript(()=>{
      const proto=CanvasRenderingContext2D.prototype,original=proto.clearRect
      proto.clearRect=function(...args){if(window.paintTimes)window.paintTimes.push({canvas:this.canvas,t:performance.now()});return original.apply(this,args)}
    })
    const p=await ctx.newPage();listen(p);p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
    for(let i=0;i<8;i++){
      await p.goto(local+hash(i));await route(p,i);await metrics(p,i)
      if(i===0){
        assert.equal(await p.locator('.roadmap li').count(),7)
        if(width===1440){
          await capture(p,'00-overview-light')
          await p.getByRole('button',{name:'收起章节目录'}).click();assert.equal(await p.locator('aside').isVisible(),false)
          await p.getByRole('button',{name:'展开章节目录'}).click()
        }else{
          await p.getByRole('button',{name:'展开章节目录'}).click()
          await p.getByRole('dialog').getByRole('link',{name:/03 时频分辨率/}).click();await route(p,3)
          assert.equal(await p.getByRole('dialog').count(),0);await p.goto(local+hash(0));await route(p,0)
        }
        await p.locator('.cta').click();await route(p,1)
      }else{
        assert.equal(await p.locator('[data-step]').count(),3);await interactions(p,i,width===1440);await metrics(p,i)
        await p.locator('a[rel=prev]').click();await route(p,i-1)
        await p.locator('main').focus();await p.keyboard.press('ArrowRight');await route(p,i)
        await p.locator('a[rel=next]').click();await route(p,i===7?0:i+1)
      }
      console.log(width+'×'+height+' '+hash(i)+' PASS')
    }
    await ctx.close()
  }
  const http=await browser.newContext()
  await http.route('**/*',async route=>{
    const url=new URL(route.request().url())
    assert.equal(url.origin,'https://book.test');assert.equal(url.pathname,'/atlas/tracks/signal-dynamics/')
    await route.fulfill({contentType:'text/html; charset=utf-8',body:doc})
  })
  const p=await http.newPage();listen(p)
  for(const embed of [false,true]){
    await p.goto('https://book.test/atlas/tracks/signal-dynamics/'+(embed?'?embed=1':'')+hash(2))
    await route(p,2)
    assert.equal(await p.locator('a.hub-back[href="../../"]').count(),embed?0:1)
    assert.equal(await p.locator('a.companion-link[href="../../neural-signal/"]').count(),1)
  }
  await http.close()
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.deepEqual(failed,[]);assert.equal(shots.length,6)
  console.log('16/16 offline routes passed; page/console errors=0, external HTTP(S)=0, failed requests=0, horizontal overflow=0.')
  console.log('KaTeX fonts, canvas content, controls, navigation, drawer, theme persistence, HTTP/embed links and six screenshots passed.')
}finally{await browser.close()}
