import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const outputDirectory = resolve('.qa');
const temp = join(outputDirectory, 'temp');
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
  '01-glm',
  '02-power-curse',
  '03-multiple-testing',
  '04-lmm',
  '05-permutation-spatial',
  '06-causal-dag',
  '07-simpson-backdoor',
];
const url = pathToFileURL(resolve('dist/index.html')).href;
const hash = (i) => '#/' + names[i];
const errors = [];
const consoleErrors = [];
const network = [];
const failed = [];
const screens = [];
const listen = (page) => {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('requestfailed', (request) =>
    failed.push(request.url() + ' ' + request.failure()?.errorText),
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
const readTelemetry = async (page) =>
  (await page.locator('.readouts').innerText()).replace(/\s+/g, ' ');
const canvasImage = (page) =>
  page.locator('.stage canvas').evaluate((canvas) => canvas.toDataURL());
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
        (element) => element.scrollWidth > element.clientWidth + 1,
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
  assert.ok(metrics.colors > 12, 'blank canvas ' + JSON.stringify(metrics));
  assert.ok(Math.abs(metrics.dpr - metrics.ratio) < 0.02, 'canvas backing scale');
  assert.equal(metrics.broken, 0);
  assert.equal(metrics.formulaOverflow, false, 'formula overflow ' + hash(index));
  if (index) {
    assert.equal(metrics.katex, 1);
  }
  assert.ok(metrics.fontCount > 10 && metrics.allSwap, 'offline KaTeX fonts');
  assert.equal(await page.locator('.hub-back,.companion-link').count(), 0);
}
async function guide(page, n) {
  const button = page.locator('[data-step="' + n + '"]');
  await button.click();
  await page.waitForTimeout(775);
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
}
async function screenshot(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  await page.screenshot({ animations: 'disabled', path: join(outputDirectory, name + '.png') });
  screens.push(name);
  console.log(name + '.png ' + statSync(join(outputDirectory, name + '.png')).size + ' bytes');
}
// Count actual stage repaints in distinct animation frames. The pixel-difference
// check separately catches a continuously scheduled but stationary canvas.
async function measure(page, label, trigger) {
  await page.locator('.stage canvas').scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const ctx = document.querySelector('.stage canvas').getContext('2d');
    const originalClearRect = ctx.clearRect;
    const last = [];
    const initial = ctx.canvas.toDataURL();
    ctx.clearRect = function (...args) {
      last.push(performance.now());
      return originalClearRect.apply(this, args);
    };
    window.startMeasurement = () => {
      last.length = 0;
      let start;
      return new Promise((resolve) => {
        let frames = 0;
        let previous = 0;
        function tick(now) {
          if (start === undefined) {
            start = now;
          } else if (last.length > previous) {
            frames++;
          }
          previous = last.length;
          if (now - start < 550) {
            requestAnimationFrame(tick);
            return;
          }
          ctx.clearRect = originalClearRect;
          resolve({
            fps: (frames * 1000) / (now - start),
            changed: ctx.canvas.toDataURL() !== initial,
          });
        }
        requestAnimationFrame(tick);
      });
    };
  });
  const info = await page.evaluate((trigger) => {
    const button = document.querySelector(trigger);
    button.click();
    return window.startMeasurement();
  }, trigger);
  console.log(label + ' ' + info.fps.toFixed(1) + ' rendered fps');
  assert.ok(info.changed, label + ' pixels did not change');
  assert.ok(info.fps >= 45, label + ' below 45 fps');
}
async function controls(page, i) {
  const slider = page.getByRole('slider').first();
  if (i === 1) {
    await guide(page, 1);
    const t = await readTelemetry(page);
    assert.match(t, /t /);
    await page.getByRole('button', { name: 'ANCOVA', exact: true }).click();
    assert.match(await readTelemetry(page), /36 × 3/);
    await slider.press('End');
  } else if (i === 2) {
    await guide(page, 1);
    assert.match(await readTelemetry(page), /2.87×/);
    const old = await canvasImage(page);
    await page.getByRole('button', { name: '重抽 500 项研究' }).click();
    assert.notEqual(await canvasImage(page), old);
  } else if (i === 3) {
    await guide(page, 3);
    assert.match(await readTelemetry(page), /假阳性 0/);
    const before = await canvasImage(page);
    await page.getByRole('button', { name: '叠加真实激活范围' }).click();
    assert.notEqual(await canvasImage(page), before);
    await page.getByRole('button', { name: '叠加真实激活范围' }).click();
    await page.getByRole('button', { name: 'Cluster 簇', exact: true }).click();
    const cut = await readTelemetry(page);
    await slider.press('End');
    assert.notEqual(await readTelemetry(page), cut);
    await guide(page, 3);
  } else if (i === 4) {
    await guide(page, 3);
    assert.match(await readTelemetry(page), /15.40/);
    assert.match(await readTelemetry(page), /4.5%/);
  } else if (i === 5) {
    await guide(page, 2);
    await measure(page, 'Spin', '.controls button[aria-pressed]');
    await page.getByRole('button', { name: 'Ⅱ 暂停旋转' }).click();
    const before = await readTelemetry(page);
    await page.getByRole('button', { name: '换一对独立平滑脑图' }).click();
    assert.notEqual(await readTelemetry(page), before);
  } else {
    if (i === 7) {
      await guide(page, 2);
      const slopes = await readTelemetry(page);
      await page.getByRole('button', { name: '故事 B · 后置中介' }).click();
      assert.equal(await readTelemetry(page), slopes);
      await page.getByRole('button', { name: '故事 A · 前置混淆' }).click();
    }
    await measure(page, i === 6 ? 'DAG slope' : 'Simpson slope', '.switch');
    await page.waitForTimeout(230);
    if (i === 6) {
      await guide(page, 3);
    } else {
      await guide(page, 2);
    }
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
            .getByRole('link', { name: /03 多重比较/ })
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
          const before = await canvasImage(page);
          await guide(page, n);
          if (i !== 7 || n !== 1) {
            assert.notEqual(
              await canvasImage(page),
              before,
              'guided scene unchanged ' + hash(i) + ' #' + n,
            );
          }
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
            await screenshot(page, '04-lmm-dark');
          }
          await page.keyboard.press('t');
          assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
        }
        const filenames = {
          2: '02-power-curse-light',
          3: '03-multiple-testing-light',
          6: '06-causal-dag-light',
          7: '07-simpson-backdoor-light',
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
      console.log(width + '×' + height + ' ' + hash(i) + '  PASS');
    }
    await browserContext.close();
  }
  // No listener or external server: fulfill even the navigation from the local artifact.
  const http = await browser.newContext();
  await http.route('**/*', async (route) => {
    const parsed = new URL(route.request().url());
    assert.equal(parsed.origin, 'https://book.test');
    assert.equal(parsed.pathname, '/atlas/tracks/statistical-inference/');
    await route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: readFileSync(resolve('dist/index.html')),
    });
  });
  const hostedPage = await http.newPage();
  listen(hostedPage);
  for (const embed of [false, true]) {
    await hostedPage.goto(
      'https://book.test/atlas/tracks/statistical-inference/' + (embed ? '?embed=1' : '') + hash(2),
    );
    await checkRoute(hostedPage, 2);
    assert.equal(await hostedPage.locator('a.hub-back[href="../../"]').count(), embed ? 0 : 1);
    assert.equal(await hostedPage.locator('a.companion-link[href="../../dependence/"]').count(), 1);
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
  assert.deepEqual(readdirSync(resolve('dist')), ['index.html']);
  console.log(
    'Single-file IIFE: ' +
      statSync(resolve('dist/index.html')).size +
      ' bytes. Canvas, KaTeX, controls, animation, navigation, drawer, theme and hosted/embed links passed.',
  );
  console.log('Screenshots: ' + screens.map((name) => '.qa/' + name + '.png').join(', '));
} finally {
  await browser.close();
}
