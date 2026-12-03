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
].find((path) => path && existsSync(path));
assert.ok(executablePath, 'Set CHROME_PATH to an installed Chromium executable');
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-renderer-backgrounding',
  ],
});
const slugs = [
  '',
  '01-fourier-conv',
  '02-filter-phase',
  '03-time-freq',
  '04-aperiodic',
  '05-coupling',
  '06-phase-plane',
  '07-limit-cycle',
];
const hash = (routeIndex) => `#/${slugs[routeIndex]}`;
const local = pathToFileURL(resolve('dist/index.html')).href;
const errors = [];
const network = [];
const failed = [];
const shots = [];
const doc = readFileSync(resolve('dist/index.html'));
assert.deepEqual(readdirSync('dist'), ['index.html']);
assert.doesNotMatch(doc.toString(), /<script[^>]+(?:src=|type="module")/);
console.log(`Single offline classic document: ${doc.byteLength} bytes`);
function listen(page) {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('requestfailed', (request) =>
    failed.push(`${request.url()} ${request.failure()?.errorText}`),
  );
}
async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
async function route(page, routeIndex) {
  await page.waitForFunction(
    (hash) => document.querySelector('nav [aria-current="page"]')?.getAttribute('href') === hash,
    hash(routeIndex),
  );
  await page.locator('main canvas').waitFor();
  await settle(page);
}
async function metrics(page, routeIndex) {
  const data = await page.evaluate(() => {
    const canvas = document.querySelector('main canvas');
    const context = canvas.getContext('2d');
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const colors = new Set();
    for (let j = 0; j < data.length; j += 4 * 13) {
      colors.add((data[j] << 16) + (data[j + 1] << 8) + data[j + 2]);
    }
    const fonts = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter((rule) => rule.type === CSSRule.FONT_FACE_RULE);
    const math = document.querySelector('.math');
    const aside = document.querySelector('aside');
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      formulaOverflow: math ? math.scrollWidth - math.clientWidth : 0,
      colors: colors.size,
      formulas: document.querySelectorAll('.katex').length,
      broken: document.querySelectorAll('.katex-error').length,
      dpr: Math.abs(canvas.width / canvas.clientWidth - devicePixelRatio),
      top: document.querySelector('.top').offsetHeight,
      sidebar: aside.offsetWidth,
      fonts: fonts.length,
      localFonts: fonts.every(
        (rule) => rule.style.fontDisplay === 'swap' && rule.style.src.includes('data:'),
      ),
      invalid: /NaN|Infinity/.test(document.querySelector('main').innerText),
    };
  });
  const context = `${hash(routeIndex)} ${JSON.stringify(data)}`;
  assert.equal(data.overflow, 0, context);
  assert.ok(data.formulaOverflow <= 1, context);
  assert.ok(data.colors > 12, context);
  assert.equal(data.formulas, routeIndex ? 1 : 0, context);
  assert.equal(data.broken, 0, context);
  assert.ok(
    data.dpr < 0.02 && data.top === 56 && data.fonts > 10 && data.localFonts && !data.invalid,
    context,
  );
  assert.equal(data.sidebar, page.viewportSize().width >= 1024 ? 248 : 0);
  assert.equal(await page.locator('.hub-back,.companion-link').count(), 0);
}
const readout = (page) => page.locator('.readouts').innerText();
async function guide(page, step) {
  const button = page.locator(`[data-step="${step}"]`);
  await button.click();
  await settle(page);
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
}
async function capture(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  const file = join(out, `${name}.png`);
  await page.screenshot({ path: file, animations: 'disabled' });
  const bytes = statSync(file).size;
  assert.ok(bytes > 15000);
  shots.push(name);
  console.log(`Screenshot ${name}.png: ${bytes} bytes`);
}
async function fps(page, label) {
  const canvas = page.locator('.stage canvas');
  await canvas.scrollIntoViewIfNeeded();
  const result = await canvas.evaluate(async (canvasElement) => {
    const before = canvasElement.toDataURL();
    window.paintTimes = [];
    await new Promise((resolve) => setTimeout(resolve, 1450));
    const times = window.paintTimes
      .filter((paint) => paint.canvas === canvasElement)
      .map((paint) => paint.t);
    window.paintTimes = null;
    const delta = times
      .slice(1)
      .map((t, index) => t - times[index])
      .sort((a, b) => a - b);
    return {
      frames: times.length,
      fps: ((times.length - 1) * 1000) / (times.at(-1) - times[0]),
      p95: delta[Math.floor(delta.length * 0.95)],
      changed: before !== canvasElement.toDataURL(),
    };
  });
  console.log(
    label +
      ': ' +
      result.frames +
      ' canvas paints, ' +
      result.fps.toFixed(1) +
      ' fps, p95 ' +
      result.p95?.toFixed(1) +
      ' ms',
  );
  assert.ok(result.changed && result.fps >= 45, `${label} ${JSON.stringify(result)}`);
}
async function interactions(page, routeIndex, desktop) {
  if (routeIndex === 1) {
    await guide(page, 1);
    assert.match(await readout(page), /0\.4000/);
    await guide(page, 2);
    assert.match(await readout(page), /0\.0000/);
    await guide(page, 3);
    assert.equal(await page.getByRole('slider').inputValue(), '94');
    await guide(page, 1);
    await page.getByRole('button', { name: '▶ 自动扫描' }).click();
    await page.waitForFunction(() => +document.querySelector('input[type=range]').value > 4.15);
    if (desktop) {
      await fps(page, '1440 winding sweep');
    }
    await page.getByRole('button', { name: 'Ⅱ 暂停' }).click();
  } else if (routeIndex === 2) {
    await guide(page, 1);
    assert.equal(await page.locator('select').inputValue(), '6');
    assert.match(await readout(page), /85\.0 ms/);
    await guide(page, 2);
    assert.equal(
      await page.getByRole('button', { name: '仅看零相位' }).getAttribute('aria-pressed'),
      'true',
    );
    await guide(page, 3);
    assert.equal(await page.locator('select').inputValue(), '2');
    await page.locator('select').selectOption('6');
    if (desktop) {
      await capture(page, '02-filter-phase-light');
    }
  } else if (routeIndex === 3) {
    await guide(page, 1);
    const narrow = await readout(page);
    await guide(page, 2);
    assert.notEqual(await readout(page), narrow);
    await guide(page, 3);
    assert.equal(await page.getByRole('slider').inputValue(), '9');
    await page.getByRole('button', { name: '并排比较', exact: true }).click();
    if (desktop) {
      await capture(page, '03-time-freq-light');
    }
  } else if (routeIndex === 4) {
    await guide(page, 1);
    await guide(page, 2);
    assert.equal(
      await page.getByRole('button', { name: '扣除背景 开' }).getAttribute('aria-pressed'),
      'true',
    );
    await guide(page, 3);
    assert.equal(await page.getByRole('slider', { name: 'α 峰高 A' }).inputValue(), '0');
    await page.locator('main').focus();
    await page.keyboard.press('t');
    assert.equal(await page.evaluate(() => localStorage.getItem('interactive-labs-theme')), 'dark');
    await page.reload();
    await route(page, routeIndex);
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await guide(page, 2);
    if (desktop) {
      await capture(page, '04-aperiodic-dark');
    }
    await page.getByRole('button', { name: '切换明暗主题（T）' }).click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  } else if (routeIndex === 5) {
    await guide(page, 1);
    const smooth = await readout(page);
    await guide(page, 2);
    assert.notEqual(await readout(page), smooth);
    await guide(page, 3);
    assert.match(await readout(page), /0\.784 \/ -0\.779/);
    assert.match(await readout(page), /0\.239 \/ 0\.228/);
    await page.getByRole('slider', { name: '单向驱动强度' }).press('Home');
    assert.doesNotMatch(await readout(page), /0\.784/);
  } else if (routeIndex === 6) {
    await guide(page, 1);
    await guide(page, 2);
    const canvas = page.locator('.stage canvas');
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    const x = box.x + box.width * 0.3;
    const y = box.y + box.height * 0.33;
    const initial = await page.locator('.caption').innerText();
    await page.mouse.move(x, y);
    await page.mouse.down();
    const clicked = await page.locator('.caption').innerText();
    assert.notEqual(clicked, initial, 'click reseeds phase plane');
    await page.mouse.move(x + 18, y + 12, { steps: 3 });
    await page.mouse.up();
    assert.notEqual(
      await page.locator('.caption').innerText(),
      clicked,
      'drag changes the launch point',
    );
    await guide(page, 3);
    assert.match(await readout(page), /失稳/);
    await fps(page, `${desktop ? '1440' : '390'} phase-plane RK4`);
    if (desktop) {
      await capture(page, '06-phase-plane-light');
    }
  } else if (routeIndex === 7) {
    await guide(page, 1);
    await guide(page, 2);
    await fps(page, `${desktop ? '1440' : '390'} dual limit-cycle RK4`);
    if (desktop) {
      await capture(page, '07-limit-cycle-light');
    }
    await guide(page, 3);
    const state = page.getByLabel('输入和记忆状态');
    await page.waitForFunction(() =>
      /h = 0\.0.*x = [01]\./.test(
        document.querySelector('[aria-label="输入和记忆状态"]')?.textContent ?? '',
      ),
    );
    await page.getByRole('button', { name: '负脉冲 −' }).click();
    await page.waitForFunction(() =>
      /h = 0\.0.*x = -/.test(
        document.querySelector('[aria-label="输入和记忆状态"]')?.textContent ?? '',
      ),
    );
    assert.match(await state.textContent(), /x = -/);
  }
}
try {
  for (const [width, height, dpr] of [
    [1440, 900, 1],
    [390, 844, 2],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: dpr,
      offline: true,
    });
    await context.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const original = proto.clearRect;
      proto.clearRect = function (...args) {
        if (window.paintTimes) {
          window.paintTimes.push({ canvas: this.canvas, t: performance.now() });
        }
        return original.apply(this, args);
      };
    });
    const page = await context.newPage();
    listen(page);
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) {
        network.push(request.url());
      }
    });
    for (let routeIndex = 0; routeIndex < 8; routeIndex++) {
      await page.goto(local + hash(routeIndex));
      await route(page, routeIndex);
      await metrics(page, routeIndex);
      if (routeIndex === 0) {
        assert.equal(await page.locator('.roadmap li').count(), 7);
        if (width === 1440) {
          await capture(page, '00-overview-light');
          await page.getByRole('button', { name: '收起章节目录' }).click();
          assert.equal(await page.locator('aside').isVisible(), false);
          await page.getByRole('button', { name: '展开章节目录' }).click();
        } else {
          await page.getByRole('button', { name: '展开章节目录' }).click();
          await page
            .getByRole('dialog')
            .getByRole('link', { name: /03 时频分辨率/ })
            .click();
          await route(page, 3);
          assert.equal(await page.getByRole('dialog').count(), 0);
          await page.goto(local + hash(0));
          await route(page, 0);
        }
        await page.locator('.cta').click();
        await route(page, 1);
      } else {
        assert.equal(await page.locator('[data-step]').count(), 3);
        await interactions(page, routeIndex, width === 1440);
        await metrics(page, routeIndex);
        await page.locator('a[rel=prev]').click();
        await route(page, routeIndex - 1);
        await page.locator('main').focus();
        await page.keyboard.press('ArrowRight');
        await route(page, routeIndex);
        await page.locator('a[rel=next]').click();
        await route(page, routeIndex === 7 ? 0 : routeIndex + 1);
      }
      console.log(`${width}×${height} ${hash(routeIndex)} PASS`);
    }
    await context.close();
  }
  const http = await browser.newContext();
  await http.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    assert.equal(url.origin, 'https://book.test');
    assert.equal(url.pathname, '/atlas/tracks/signal-dynamics/');
    await route.fulfill({ contentType: 'text/html; charset=utf-8', body: doc });
  });
  const page = await http.newPage();
  listen(page);
  for (const embed of [false, true]) {
    await page.goto(
      `https://book.test/atlas/tracks/signal-dynamics/${embed ? '?embed=1' : ''}${hash(2)}`,
    );
    await route(page, 2);
    assert.equal(await page.locator('a.hub-back[href="../../"]').count(), embed ? 0 : 1);
    assert.equal(await page.locator('a.companion-link[href="../../neural-signal/"]').count(), 1);
  }
  await http.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  assert.deepEqual(failed, []);
  assert.equal(shots.length, 6);
  console.log(
    '16/16 offline routes passed; page/console errors=0, external HTTP(S)=0, failed requests=0, horizontal overflow=0.',
  );
  console.log(
    'KaTeX fonts, canvas content, controls, navigation, drawer, theme persistence, HTTP/embed links and six screenshots passed.',
  );
} finally {
  await browser.close();
}
