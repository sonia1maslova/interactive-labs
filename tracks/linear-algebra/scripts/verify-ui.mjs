import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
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
assert.ok(executablePath, 'Set CHROME_PATH to installed Chrome or Edge');
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--disable-background-networking', '--disable-component-update'],
});
const names = [
  '',
  '01-transforms',
  '02-projection',
  '03-regularization',
  '04-eigen',
  '05-svd',
  '06-decompositions',
  '07-high-dim',
];
const url = pathToFileURL(resolve('dist/index.html')).href;
const hash = (i) => `#/${names[i]}`;
const errors = [];
const consoleErrors = [];
const network = [];
const failed = [];
const screens = [];
const listen = (page) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('requestfailed', (request) =>
    failed.push(`${request.url()} ${request.failure()?.errorText}`),
  );
};
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}
async function checkRoute(page, index) {
  await page.waitForFunction((expected) => location.hash === expected, hash(index));
  await page.locator(index ? '.stage canvas' : '.roadmap ol').waitFor();
  await page.waitForFunction(
    (expected) =>
      document.querySelector('nav [aria-current="page"]')?.getAttribute('href') === expected,
    hash(index),
  );
  await settle(page);
}
const cost = (page) => page.locator('.readouts').innerText();
const image = (page) => page.locator('.stage canvas').evaluate((canvas) => canvas.toDataURL());
async function verifyMetrics(page, index) {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const canvas = document.querySelector('main canvas');
    const ctx = canvas.getContext('2d');
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4 * 13) {
      colors.add((data[i] << 16) + (data[i + 1] << 8) + data[i + 2]);
    }
    const fonts = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter((rule) => rule.type === CSSRule.FONT_FACE_RULE);
    return {
      width: innerWidth,
      overflow: root.scrollWidth - innerWidth,
      colors: colors.size,
      katex: document.querySelectorAll('.katex').length,
      broken: document.querySelectorAll('.katex-error').length,
      formulaOverflow: [...document.querySelectorAll('.math')].some(
        (e) => e.scrollWidth > e.clientWidth + 1,
      ),
      dpr: canvas.width / canvas.clientWidth,
      ratio: devicePixelRatio,
      fontCount: fonts.length,
      allSwap: fonts.every((rule) => rule.style.getPropertyValue('font-display') === 'swap'),
      top: document.querySelector('.top').getBoundingClientRect().height,
    };
  });
  assert.equal(metrics.overflow, 0, JSON.stringify(metrics));
  assert.equal(metrics.top, 56);
  assert.ok(metrics.colors > 12, `blank canvas ${JSON.stringify(metrics)}`);
  assert.ok(Math.abs(metrics.dpr - metrics.ratio) < 0.02, 'canvas backing scale');
  assert.equal(metrics.broken, 0);
  assert.equal(metrics.formulaOverflow, false, `formula overflow ${hash(index)}`);
  if (index) {
    assert.equal(metrics.katex, 1);
  }
  assert.ok(metrics.fontCount > 10 && metrics.allSwap, 'offline KaTeX fonts');
  assert.equal(await page.locator('.hub-back,.matrix-link').count(), 0);
}
async function guide(page, n) {
  const button = page.locator(`[data-step="${n}"]`);
  await button.click();
  await page.waitForTimeout(700);
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
}
async function screenshot(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  await page.screenshot({ animations: 'disabled', path: join(out, `${name}.png`) });
  screens.push(name);
}
async function drag(page, from, to) {
  const canvas = page.locator('.stage canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + from[0], box.y + from[1]);
  await page.mouse.down();
  await page.mouse.move(box.x + to[0], box.y + to[1], { steps: 5 });
  await page.mouse.up();
  await settle(page);
}
async function controls(page, i) {
  if (i === 1) {
    await page.getByLabel('矩阵预设', { exact: true }).selectOption('0');
    await page.waitForTimeout(700);
    const box = await page.locator('.stage canvas').boundingBox();
    const u = Math.min(box.width / 7.2, box.height / 4.9);
    const origin = [box.width * 0.48, box.height * 0.55];
    for (const [x, y, dx, dy] of [
      [u, 0, 14, -15],
      [0, -u, -15, 16],
    ]) {
      const before = await cost(page);
      await drag(page, [origin[0] + x, origin[1] + y], [origin[0] + x + dx, origin[1] + y + dy]);
      assert.notEqual(await cost(page), before, 'basis drag');
    }
    await page.getByLabel('矩阵预设', { exact: true }).selectOption('4');
    await page.waitForTimeout(700);
    assert.match(await cost(page), /翻转/);
    await page.getByRole('button', { name: '▶ 播放变形' }).click();
    await page.waitForTimeout(700);
  }
  if (i === 2) {
    await guide(page, 3);
    const box = await page.locator('.stage canvas').boundingBox();
    const u = Math.min((box.width * 0.65) / 5, box.height / 4.7);
    const origin = [box.width * 0.245, box.height * 0.62];
    // Guide 1 moved y to (-.45,1.55). Candidate is at its exact foot.
    const foot = (-0.45 + 0.4 * 1.55) / 1.16;
    for (const [x, y, dx, dy] of [
      [-0.45, 1.55, 13, 8],
      [
        foot + (0.4 * (-8 / u) + 13 / u) / 1.16,
        (foot + (0.4 * (-8 / u) + 13 / u) / 1.16) * 0.4,
        19,
        -5,
      ],
    ]) {
      const before = await cost(page);
      await drag(
        page,
        [origin[0] + x * u, origin[1] - y * u],
        [origin[0] + x * u + dx, origin[1] - y * u + dy],
      );
      assert.notEqual(await cost(page), before, 'projection drag');
    }
  }
  if (i === 3) {
    await guide(page, 2);
    assert.match(await cost(page), /0.000 \(稀疏筛选\)/);
    await page.getByRole('button', { name: 'Ridge L₂', exact: true }).click();
    assert.doesNotMatch(await cost(page), /Lasso/);
    await page.getByRole('button', { name: '并排对比' }).click();
  }
  if (i === 4) {
    await guide(page, 1);
    assert.match(await cost(page), /已锁定/);
    await guide(page, 3);
    const box = await page.locator('.stage canvas').boundingBox();
    const u = Math.min(box.width / 6.7, box.height / 4.9);
    const ox = box.width * 0.5;
    const oy = box.height * 0.53;
    const before = await cost(page);
    await drag(page, [ox + 1.35 * u, oy - 0.92 * u], [ox + 0.8 * u, oy - 0.55 * u]);
    assert.notEqual(await cost(page), before);
    const a = await image(page);
    await page.waitForTimeout(120);
    assert.notEqual(await image(page), a, 'flow animation');
    await page.getByRole('button', { name: 'Ⅱ 暂停', exact: true }).click();
  }
  if (i === 5) {
    await page.getByRole('button', { name: '直觉几何' }).click();
    const before = await image(page);
    await page.getByRole('slider', { name: '三幕进度 t' }).press('End');
    await settle(page);
    assert.notEqual(await image(page), before);
    await guide(page, 2);
    assert.match(await cost(page), /3 \/ 28/);
  }
  if (i === 6) {
    await guide(page, 3);
    assert.equal(await page.getByRole('slider', { name: '脑特征间相关 ρ' }).inputValue(), '0.96');
    const before = await cost(page);
    await page.getByRole('slider', { name: '脑特征间相关 ρ' }).press('Home');
    await settle(page);
    assert.notEqual(await cost(page), before);
    await guide(page, 2);
    assert.match(await cost(page), /节律回收/);
  }
  if (i === 7) {
    await guide(page, 1);
    await page.getByRole('button', { name: '▶ 从 d=2 增至 d=500' }).click();
    await page.waitForFunction(() => +document.querySelector('input[type=range]').value > 3);
    await page.getByRole('button', { name: 'Ⅱ 暂停' }).click();
    const d = await page.getByRole('slider', { name: '维度 d' }).inputValue();
    await page.waitForTimeout(100);
    assert.equal(await page.getByRole('slider', { name: '维度 d' }).inputValue(), d);
    await page.getByRole('button', { name: '▶ 继续播放' }).click();
    const intervals = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const deltas = [];
          let previous;
          function tick(now) {
            if (previous !== undefined) {
              deltas.push(now - previous);
            }
            previous = now;
            if (deltas.length < 60) {
              requestAnimationFrame(tick);
            } else {
              resolve(deltas.sort((a, b) => a - b));
            }
          }
          requestAnimationFrame(tick);
        }),
    );
    console.log(
      'High-dimensional playback: ' +
        (1000 / intervals[30]).toFixed(1) +
        ' median fps, p95 frame ' +
        intervals[56].toFixed(1) +
        ' ms',
    );
    await page.waitForFunction(
      () => document.querySelector('input[type=range]').value === '500',
      {},
      { timeout: 15000 },
    );
    await guide(page, 3);
    assert.equal(await page.getByRole('slider', { name: '维度 d' }).inputValue(), '400');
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
    const page = await context.newPage();
    listen(page);
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) {
        network.push(request.url());
      }
    });
    for (let i = 0; i < names.length; i++) {
      await page.goto(url + hash(i));
      await checkRoute(page, i);
      await verifyMetrics(page, i);
      if (!i) {
        assert.equal(await page.locator('.roadmap li').count(), 7);
        if (width === 1440) {
          await screenshot(page, '00-overview-light');
        } else {
          await page.getByRole('button', { name: '展开章节目录' }).click();
          await page
            .getByRole('dialog')
            .getByRole('link', { name: /03 正则化/ })
            .click();
          await checkRoute(page, 3);
          assert.equal(await page.getByRole('dialog').count(), 0);
          await page.goto(url + hash(0));
          await checkRoute(page, 0);
        }
        await page.locator('.cta').click();
        await checkRoute(page, 1);
      } else {
        assert.equal(await page.locator('[data-step]').count(), 3);
        for (const n of [1, 2, 3]) {
          const before = await image(page);
          await guide(page, n);
          assert.notEqual(await image(page), before, `guided scene unchanged ${hash(i)} #${n}`);
          await verifyMetrics(page, i);
        }
        await controls(page, i);
        await verifyMetrics(page, i);
        if (i === 4) {
          await page.locator('main').focus();
          await page.keyboard.press('t');
          assert.equal(
            await page.evaluate(() => localStorage.getItem('interactive-labs-theme')),
            'dark',
          );
          await page.reload();
          await checkRoute(page, i);
          assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
          await guide(page, 3);
          if (width === 1440) {
            await screenshot(page, '04-eigen-dark');
          }
          await page.keyboard.press('t');
          assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
        }
        const filenames = {
          3: '03-regularization-light',
          5: '05-svd-lowrank-light',
          6: '06-ica-vs-pca-light',
          7: '07-high-dim-light',
        };
        if (width === 1440 && filenames[i]) {
          await screenshot(page, filenames[i]);
        }
        await page.locator('a[rel=prev]').click();
        await checkRoute(page, i - 1);
        await page.locator('main').focus();
        await page.keyboard.press('ArrowRight');
        await checkRoute(page, i);
        const next = i === 7 ? 0 : i + 1;
        await page.locator('a[rel=next]').click();
        await checkRoute(page, next);
        if (next) {
          await page.locator('main').focus();
          await page.keyboard.press('ArrowLeft');
          await checkRoute(page, i);
        }
      }
      console.log(`${width}×${height} ${hash(i)}  PASS`);
    }
    await context.close();
  }
  // No listener or external server: fulfill even the navigation from the local artifact.
  const http = await browser.newContext();
  await http.route('**/*', async (route) => {
    const parsed = new URL(route.request().url());
    assert.equal(parsed.origin, 'https://book.test');
    assert.equal(parsed.pathname, '/atlas/tracks/linear-algebra/');
    await route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: readFileSync(resolve('dist/index.html')),
    });
  });
  const hostedPage = await http.newPage();
  listen(hostedPage);
  for (const embed of [false, true]) {
    await hostedPage.goto(
      `https://book.test/atlas/tracks/linear-algebra/${embed ? '?embed=1' : ''}${hash(2)}`,
    );
    await checkRoute(hostedPage, 2);
    assert.equal(await hostedPage.locator('a.hub-back[href="../../"]').count(), embed ? 0 : 1);
    assert.equal(await hostedPage.locator('a.matrix-link[href="../../matrix/"]').count(), 1);
  }
  await http.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(consoleErrors, []);
  assert.deepEqual(network, []);
  assert.deepEqual(failed, []);
  assert.equal(screens.length, 6);
  console.log(
    '16 offline route/viewport checks passed. Page errors=0, console errors=0, external HTTP(S)=0, failed requests=0, horizontal overflow=0.',
  );
  console.log(
    'Canvas, KaTeX, guided steps, draggable handles, modes, playback, chapter navigation, mobile drawer, theme persistence and nested HTTP/embed links passed.',
  );
  console.log(`Screenshots: ${screens.map((name) => `.qa/${name}.png`).join(', ')}`);
} finally {
  await browser.close();
}
