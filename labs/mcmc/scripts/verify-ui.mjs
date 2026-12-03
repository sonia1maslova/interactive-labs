// Run after npm run build. CHROME_PATH can point to a Chromium installation on any platform.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const output = resolve('.qa');
const temp = join(output, 'temp');
mkdirSync(temp, { recursive: true });
for (const key of ['TEMP', 'TMP', 'TMPDIR']) {
  process.env[key] = temp;
}
const { chromium } = await import('playwright-core');
const executablePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));
assert.ok(executablePath, 'Set CHROME_PATH to an installed Chromium browser.');
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--disable-background-networking', '--disable-component-update'],
});
const ctx = await browser.newContext({ offline: true });
const page = await ctx.newPage();
const errors = [];
const network = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (req) => {
  if (/^https?:/.test(req.url())) {
    network.push(req.url());
  }
});
const url = pathToFileURL(resolve('dist/index.html')).href;
const cases = { canyon: 320, explosion: 160, funnel: 360, bimodal: 560, regression: 320 };
const button = (name) => page.getByRole('button', { name, exact: true });
const kpi = () => page.locator('.kpi>b').allTextContents();
async function open(query) {
  await page.goto(url + '?' + query);
  await page.locator('.field canvas').waitFor();
  await page.evaluate(() => document.fonts.ready);
}
async function settle() {
  await page.evaluate(
    () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))),
  );
}
try {
  for (const [width, height] of [
    [1280, 800],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [id, expected] of Object.entries(cases)) {
      await open('preset=' + id);
      await settle();
      assert.equal(await page.locator('.emblem b').innerText(), String(expected));
      const health = await kpi();
      assert.ok(
        health.every((v) => v !== '—') &&
          !(await page.locator('.kpi').nth(1).innerText()).includes('Tail —'),
        id + ' initial metrics',
      );
      const l = await page.evaluate(() => {
        const el = (s) => document.querySelector(s);
        const rect = (s) => el(s).getBoundingClientRect();
        const axis = rect('.x-axis');
        const bar = rect('.transport');
        const field = rect('.field');
        const mx = rect('.marg-x');
        const my = rect('.marg-y');
        return {
          page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
          mast: rect('.masthead').height,
          rails: [rect('.rail').width, rect('.diagnostics').width],
          innerScroll: ['.rail', '.diagnostics'].map(
            (s) => el(s).scrollHeight - el(s).clientHeight,
          ),
          align: [
            field.left - mx.left,
            field.right - mx.right,
            field.top - my.top,
            field.bottom - my.bottom,
          ],
          tickGap: bar.top - axis.bottom,
          insightBottom: rect('.insight').bottom,
          buttonOverflow: [...document.querySelectorAll('button')]
            .filter((b) => b.clientWidth > 0 && b.scrollWidth > b.clientWidth + 1)
            .map((b) => b.textContent),
        };
      });
      assert.deepEqual(l.page, [width, height]);
      assert.equal(l.mast, 52);
      assert.deepEqual(l.rails, [276, 364]);
      assert.ok(l.align.every((x) => Math.abs(x) < 0.02) && l.tickGap > 0, JSON.stringify(l));
      assert.ok(
        l.innerScroll.every((n) => n <= 1) && l.insightBottom <= height,
        JSON.stringify({ width, height, id, ...l }),
      );
      assert.deepEqual(l.buttonOverflow, []);
      if ((id === 'canyon' && width === 1440) || (id === 'regression' && width === 1280)) {
        await page.screenshot({ path: join(output, id + '-' + width + '.png') });
      }
      console.log(width + '×' + height, id, health.join(' | '), 'alignment', l.align.join(','));
    }
  }
  await open('preset=explosion&tab=energy');
  assert.equal(await page.locator('.energy-chart svg').count(), 1);
  assert.ok(+(await kpi())[3] > 0);
  await page.locator('.insight button').click();
  assert.equal((await kpi())[3], '0');
  await open('preset=funnel&param=ncp&view=sampling&theme=dark&embed=1&tab=energy');
  assert.equal(await page.locator('.masthead').evaluate((el) => el.clientHeight + 1), 40);
  assert.equal(await page.locator('.app').getAttribute('data-theme'), 'dark');
  assert.equal((await kpi())[3], '0');
  assert.equal(await page.locator('.x-axis .axis-label').textContent(), 'z');
  await button('原始').click();
  assert.equal(await page.locator('.x-axis .axis-label').textContent(), 'x');
  assert.equal(await page.locator('.emblem b').innerText(), '360');
  await page.screenshot({ path: join(output, 'funnel-dark.png') });
  await page.getByRole('button', { name: '切换宣纸墨青' }).click();
  assert.equal(await page.locator('.app').getAttribute('data-theme'), 'light');
  await page.getByRole('button', { name: /公式与原理/ }).click();
  assert.ok((await page.locator('dialog .katex').count()) >= 12);
  assert.equal(await page.locator('.katex-error').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog').count(), 0);
  await open('preset=canyon&burst=0&tab=energy');
  assert.equal(await page.locator('.emblem b').innerText(), '0');
  assert.ok((await page.locator('.lower-block').innerText()).includes('动量'));
  await button('+1 步').click();
  assert.match(await page.locator('.stage-status').innerText(), /迭代\s*1\b/);
  await button('+200').click();
  assert.equal(await page.locator('.emblem b').innerText(), '242');
  await button('快').click();
  await button('▶ 播放').click();
  await page.waitForTimeout(330);
  await button('Ⅱ 暂停').click();
  assert.ok(+(await page.locator('.emblem b').innerText()) > 242);
  await page.locator('.field').hover({ position: { x: 63, y: 64 } });
  assert.match(await page.locator('.coords').innerText(), /log p/);
  const beforeRestart = Number(await page.locator('.emblem b').innerText());
  await page.locator('.field').click({ position: { x: 63, y: 64 } });
  assert.equal(Number(await page.locator('.emblem b').innerText()), beforeRestart / 2);
  await button('交互回归').click();
  const scatter = page.locator('.reg-card svg');
  const dots = page.locator('.data-point');
  const circle = dots.first().locator('circle').first();
  const cx = await circle.getAttribute('cx');
  const bb = await circle.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.mouse.move(bb.x + bb.width / 2 + 23, bb.y + bb.height / 2 - 8, { steps: 5 });
  await page.mouse.up();
  assert.notEqual(await circle.getAttribute('cx'), cx, 'drag updates the observed data');
  await scatter.click({ position: { x: 65, y: 42 } });
  assert.equal(await dots.count(), 9);
  await dots.last().click({ modifiers: ['Shift'] });
  assert.equal(await dots.count(), 8);
  await button('加离群点').click();
  assert.equal(await dots.count(), 9);
  await button('中心化 x').click();
  await button('重置点').click();
  assert.equal(await dots.count(), 8);
  for (let i = 8; i < 16; i++) {
    await button('加离群点').click();
  }
  assert.equal(await dots.count(), 16);
  assert.ok(await button('加离群点').isDisabled());
  await button('重置点').click();
  for (let i = 8; i > 3; i--) {
    await dots.last().click({ button: 'right' });
  }
  await dots.last().click({ button: 'right' });
  assert.equal(await dots.count(), 3);
  await button('双峰困陷').click();
  await button('三峰').click();
  await page.locator('.algos button').filter({ hasText: 'Gibbs' }).click();
  await button('香蕉形分布').click();
  await button('+1 步').click();
  assert.equal((await kpi())[2], '100.0%');
  await button('峡谷漫步').click();
  await page.locator('.insight button').click();
  assert.match(await page.locator('.algos [aria-pressed=true]').innerText(), /NUTS/);
  await page.setViewportSize({ width: 390, height: 844 });
  await settle();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(network, []);
  assert.deepEqual(errors, []);
  // Serve the actual bytes through request interception to exercise URL resolution inside an iframe.
  const embedded = await ctx.newPage();
  const requests = [];
  const prefix = '/teaching/bayes/atlas/';
  embedded.on('pageerror', (e) => errors.push(e.message));
  await embedded.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    assert.equal(u.origin, 'http://atlas.test');
    requests.push(u.pathname);
    if (u.pathname === '/lesson') {
      await route.fulfill({
        contentType: 'text/html',
        body:
          '<iframe width="1280" height="800" src="' +
          prefix +
          '?preset=funnel&amp;param=ncp&amp;embed=1&amp;tab=energy"></iframe>',
      });
      return;
    }
    assert.ok(u.pathname.startsWith(prefix));
    const asset = u.pathname.slice(prefix.length) || 'index.html';
    const mime = asset.endsWith('html')
      ? 'text/html'
      : asset.endsWith('css')
        ? 'text/css'
        : 'text/javascript';
    await route.fulfill({ contentType: mime, body: readFileSync(join('dist', asset)) });
  });
  await embedded.goto('http://atlas.test/lesson');
  const frame = embedded.frameLocator('iframe');
  await frame.locator('.energy-chart svg').waitFor();
  assert.equal(await frame.locator('.emblem b').innerText(), '360');
  assert.equal(await frame.locator('.masthead').evaluate((el) => el.offsetHeight), 40);
  assert.ok(requests.filter((path) => path.includes('/assets/')).length >= 3);
  assert.deepEqual(errors, []);
  console.log(
    'Offline file launch, controls, comparisons, regression editing, formula modal, nested iframe and mobile width passed.',
  );
} finally {
  await browser.close();
}
