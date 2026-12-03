import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const out = resolve('.qa');
const temp = join(out, 'temp');
mkdirSync(temp, { recursive: true });
for (const key of ['TEMP', 'TMP', 'TMPDIR']) {
  process.env[key] = temp;
}
const { chromium } = await import('playwright-core');
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
].find((v) => v && existsSync(v));
assert.ok(executablePath, 'Set CHROME_PATH to an installed Chromium browser');
const documentPath = resolve('dist/index.html');
const url = pathToFileURL(documentPath).href;
assert.deepEqual(readdirSync(resolve('dist')), ['index.html']);
const html = readFileSync(documentPath, 'utf8');
assert.doesNotMatch(html, /<script[^>]*(?:type="module"|\bsrc=)/);
const slugs = [
  '',
  '01-maxent',
  '02-bayes-conjugate',
  '03-mcmc',
  '04-vi',
  '05-hierarchical',
  '06-bayes-factor',
  '07-loo-cv',
];
const hash = (i) => `#/${slugs[i]}`;
const shotNames = {
  0: '00-overview-light',
  2: '02-bayes-conjugate-light',
  3: '03-mcmc-dark',
  4: '04-vi-light',
  5: '05-hierarchical-light',
  7: '07-loo-cv-light',
};
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--disable-background-networking', '--disable-component-update'],
});
const errors = [];
const requests = [];
const screens = [];
function listen(page, offline) {
  page.on('pageerror', (error) => {
    console.error(error);
    errors.push(`page: ${error.message}`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(`console: ${message.text()}`);
    }
  });
  page.on('requestfailed', (request) =>
    errors.push(`request: ${request.url()} ${request.failure()?.errorText}`),
  );
  if (offline) {
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) {
        requests.push(request.url());
      }
    });
  }
}
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}
async function ready(page, chapterIndex) {
  await page.waitForFunction(
    (h) =>
      location.hash === h &&
      document.querySelector('nav [aria-current=page]')?.getAttribute('href') === h,
    hash(chapterIndex),
  );
  await page.locator(chapterIndex ? '.stage canvas' : '.cover-plate canvas').waitFor();
  await settle(page);
}
async function metrics(page, chapterIndex) {
  const measurements = await page.evaluate(() => {
    const canvas = document.querySelector('main canvas');
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const colors = new Set();
    for (let j = 0; j < data.length; j += 4 * 11) {
      colors.add((data[j] << 16) + (data[j + 1] << 8) + data[j + 2]);
    }
    const fonts = Array.from(document.styleSheets)
      .flatMap((s) => Array.from(s.cssRules))
      .filter((rule) => rule.type === CSSRule.FONT_FACE_RULE);
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      colors: colors.size,
      top: document.querySelector('.top').offsetHeight,
      dpr: canvas.width / canvas.clientWidth,
      ratio: devicePixelRatio,
      formulas: document.querySelectorAll('.katex').length,
      errors: document.querySelectorAll('.katex-error').length,
      mathOverflow: [...document.querySelectorAll('.math')].some(
        (e) => e.scrollWidth > e.clientWidth + 1,
      ),
      fontCount: fonts.length,
      localSwap: fonts.every(
        (rule) =>
          rule.style.getPropertyValue('font-display') === 'swap' &&
          rule.style.getPropertyValue('src').includes('data:'),
      ),
    };
  });
  assert.equal(measurements.overflow, 0, `page overflow ${hash(chapterIndex)}`);
  assert.equal(measurements.mathOverflow, false, `formula overflow ${hash(chapterIndex)}`);
  assert.equal(measurements.top, 56);
  assert.ok(measurements.colors > 20, `blank canvas ${hash(chapterIndex)}`);
  assert.ok(Math.abs(measurements.dpr - measurements.ratio) < 0.02);
  assert.equal(measurements.formulas, Number(chapterIndex !== 0));
  assert.equal(measurements.errors, 0);
  assert.ok(measurements.fontCount > 10 && measurements.localSwap, 'embedded swap fonts');
  assert.equal(await page.locator('.hub-back,.companion-link').count(), 0);
}
const read = (page) => page.locator('.readouts').innerText();
const raster = (page) => page.locator('.stage canvas').evaluate((canvas) => canvas.toDataURL());
async function guide(page, chapterIndex, n) {
  const stepButton = page.locator(`[data-step="${n}"]`);
  const before = await raster(page);
  await stepButton.click();
  await page.waitForTimeout([4, 5].includes(chapterIndex) ? 700 : 75);
  assert.equal(await stepButton.getAttribute('aria-pressed'), 'true');
  assert.notEqual(await raster(page), before, `unchanged guide ${hash(chapterIndex)} step ${n}`);
}
async function shot(page, chapterIndex) {
  const name = `${shotNames[chapterIndex]}.png`;
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  await page.screenshot({ path: join(out, name), animations: 'disabled' });
  const size = statSync(join(out, name)).size;
  assert.ok(size > 15000);
  screens.push(name);
  console.log(`Screenshot .qa/${name}  ${size} bytes`);
}
async function fps(page, buttonName, width) {
  await page.getByRole('button', { name: buttonName, exact: true }).click();
  const measurements = await page.evaluate(async () => {
    const canvas = document.querySelector('.stage canvas');
    const ctx = canvas.getContext('2d');
    const clear = ctx.clearRect;
    const frames = [];
    const before = canvas.toDataURL();
    ctx.clearRect = function (...args) {
      frames.push(performance.now());
      return clear.apply(this, args);
    };
    try {
      await new Promise((done) => setTimeout(done, 1450));
      const deltas = frames
        .slice(1)
        .map((v, i) => v - frames[i])
        .sort((a, b) => a - b);
      return {
        fps: (1000 * (frames.length - 1)) / (frames.at(-1) - frames[0]),
        count: frames.length,
        p95: deltas[Math.floor(deltas.length * 0.95)],
        changed: before !== canvas.toDataURL(),
      };
    } finally {
      delete ctx.clearRect;
    }
  });
  console.log(
    width +
      ' px ' +
      buttonName +
      '  ' +
      measurements.fps.toFixed(1) +
      ' canvas fps, ' +
      measurements.count +
      ' painted frames, p95 ' +
      measurements.p95?.toFixed(1) +
      ' ms',
  );
  assert.ok(
    measurements.changed && measurements.count >= 50 && measurements.fps >= 45,
    `animation gate ${JSON.stringify(measurements)}`,
  );
  await page.getByRole('button', { name: /Ⅱ 暂停/ }).click();
  const stopped = await raster(page);
  await page.waitForTimeout(100);
  assert.equal(await raster(page), stopped, 'pause did not freeze');
}
async function tweenFps(page, step, width, chapter) {
  const measurements = await page.evaluate(async (n) => {
    const canvas = document.querySelector('.stage canvas');
    const context = canvas.getContext('2d');
    const clear = context.clearRect;
    const frames = [];
    const before = canvas.toDataURL();
    context.clearRect = function (...args) {
      frames.push(performance.now());
      return clear.apply(this, args);
    };
    try {
      document.querySelector(`[data-step="${n}"]`).click();
      await new Promise((done) => setTimeout(done, 800));
      const times = frames.filter((t, i) => !i || t - frames[i - 1] > 4);
      return {
        fps: (1000 * (times.length - 1)) / (times.at(-1) - times[0]),
        count: times.length,
        changed: before !== canvas.toDataURL(),
      };
    } finally {
      delete context.clearRect;
    }
  }, step);
  console.log(
    width +
      ' px chapter ' +
      chapter +
      ' easing ' +
      measurements.fps.toFixed(1) +
      ' canvas fps, ' +
      measurements.count +
      ' painted frames',
  );
  assert.ok(
    measurements.changed && measurements.count > 20 && measurements.fps >= 45,
    `eased transition ${JSON.stringify(measurements)}`,
  );
}
async function controls(page, chapterIndex, width) {
  if (chapterIndex === 1) {
    await page.getByRole('button', { name: '仅知范围', exact: true }).click();
    assert.equal(await page.getByRole('slider', { name: '约束均值 μ' }).isDisabled(), true);
    await page.getByRole('slider', { name: '额外偏好 α' }).press('Home');
    assert.match(await read(page), /KL 散度\s*0\.0000/);
  }
  if (chapterIndex === 2) {
    const n = page.getByRole('slider', { name: '已观察次数 n' });
    await n.press('Home');
    await page.getByRole('button', { name: '怀疑 Beta(2,8)' }).click();
    assert.match(await read(page), /0\.200/);
    await fps(page, '▶ 逐次观察', width);
    await page.locator('[data-step="2"]').click();
    await n.press('End');
    assert.equal(await n.inputValue(), '80');
    await page.getByRole('button', { name: '乐观 Beta(8,2)' }).click();
    await page.locator('[data-step="2"]').click();
  }
  if (chapterIndex === 3) {
    await page.getByRole('button', { name: '并排对比', exact: true }).click();
    assert.match(await read(page), /MH/);
    assert.match(await read(page), /HMC/);
    await page.locator('[data-step="2"]').click();
    await fps(page, '▶ 播放轨迹', width);
  }
  if (chapterIndex === 4) {
    assert.match(await read(page), /5\.263/);
    await page.getByRole('button', { name: '相关椭圆', exact: true }).click();
    await page.getByRole('slider', { name: '相关性 ρ' }).press('Home');
    assert.match(await read(page), /1\.000/);
    await tweenFps(page, 1, width, '04');
  }
  if (chapterIndex === 5) {
    const box = page.getByRole('checkbox', { name: '显示真实潜值' });
    const before = await raster(page);
    await box.uncheck();
    assert.notEqual(await raster(page), before);
    await box.check();
    const beforeRead = await read(page);
    await page.getByRole('slider').press('End');
    assert.notEqual(await read(page), beforeRead);
    await tweenFps(page, 3, width, '05');
  }
  if (chapterIndex === 6) {
    await page.getByRole('slider', { name: '先验宽度 s₀' }).press('End');
    assert.match(await read(page), /偏向 H₀/);
    await page.getByRole('button', { name: '奥卡姆剃刀 M₁–M₃' }).click();
    assert.match(await read(page), /证据最高/);
  }
  if (chapterIndex === 7) {
    await page.locator('[data-step="2"]').click();
    assert.match(await read(page), /需核查/);
    const box = page.getByRole('checkbox');
    const before = await raster(page);
    await box.uncheck();
    assert.notEqual(await raster(page), before);
    await box.check();
  }
}
try {
  for (const [width, height, dpr] of [
    [1440, 900, 1],
    [390, 844, 2],
  ]) {
    const browserContext = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      offline: true,
    });
    const page = await browserContext.newPage();
    listen(page, true);
    for (let i = 0; i < slugs.length; i++) {
      await page.goto(url + hash(i));
      await ready(page, i);
      await metrics(page, i);
      if (!i) {
        assert.equal(await page.locator('.roadmap li').count(), 7);
        if (width === 390) {
          await page.locator('.menu').click();
          await page.getByRole('dialog').locator('a[href="#/03-mcmc"]').click();
          await ready(page, 3);
          assert.equal(await page.getByRole('dialog').count(), 0);
          await page.goto(url + hash(0));
          await ready(page, 0);
        } else {
          assert.equal(await page.locator('aside').evaluate((e) => e.offsetWidth), 248);
          await page.locator('.menu').click();
          assert.equal(await page.locator('aside').isVisible(), false);
          await page.locator('.menu').click();
          await shot(page, 0);
        }
        await page.locator('.cta').click();
        await ready(page, 1);
      } else {
        assert.equal(await page.locator('[data-step]').count(), 3);
        for (const n of [1, 2, 3]) {
          await guide(page, i, n);
        }
        await controls(page, i, width);
        await metrics(page, i);
        if (i === 3) {
          await page.locator('main').focus();
          await page.keyboard.press('t');
          assert.equal(
            await page.evaluate(() => localStorage.getItem('interactive-labs-theme')),
            'dark',
          );
          await page.reload();
          await ready(page, i);
          assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
          await page.locator('[data-step="2"]').click();
          if (width === 1440) {
            await shot(page, i);
          }
          await page.locator('.theme').click();
          assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
        } else if (width === 1440 && shotNames[i]) {
          await shot(page, i);
        }
        await page.locator('a[rel=prev]').click();
        await ready(page, i - 1);
        await page.locator('main').focus();
        await page.keyboard.press('ArrowRight');
        await ready(page, i);
        await page.locator('a[rel=next]').click();
        await ready(page, i === 7 ? 0 : i + 1);
      }
      console.log(`${width}×${height} ${hash(i)} PASS`);
    }
    await browserContext.close();
  }
  const browserContext = await browser.newContext();
  await browserContext.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    assert.equal(url.origin, 'https://book.test');
    assert.equal(url.pathname, '/atlas/tracks/bayesian-info/');
    await route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
  });
  const page = await browserContext.newPage();
  listen(page, false);
  for (const embed of [false, true]) {
    await page.goto(
      `https://book.test/atlas/tracks/bayesian-info/${embed ? '?embed=1' : ''}${hash(2)}`,
    );
    await ready(page, 2);
    assert.equal(await page.locator('a.hub-back[href="../../"]').count(), embed ? 0 : 1);
    for (const name of ['info-prior', 'mcmc']) {
      assert.equal(await page.locator(`a.companion-link[href="../../${name}/"]`).count(), 1);
    }
    console.log(`HTTP route${embed ? ' ?embed=1' : ''} link visibility PASS`);
  }
  await browserContext.close();
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  assert.equal(screens.length, 6);
  console.log(
    '16/16 offline routes. Page/console/network errors=0, external HTTP requests=0, overflow=0. KaTeX, embedded fonts, canvas, controls, guides, drawer, navigation and theme persistence PASS.',
  );
  console.log(
    'dist/index.html ' +
      statSync(documentPath).size +
      ' bytes; screenshots ' +
      screens.length +
      '/6.',
  );
} finally {
  await browser.close();
}
