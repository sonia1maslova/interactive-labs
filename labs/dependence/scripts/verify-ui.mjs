import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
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
].find((p) => p && existsSync(p));
assert.ok(executablePath, 'Set CHROME_PATH to an installed Chrome or Edge.');
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--disable-background-networking', '--disable-component-update'],
});
const ctx = await browser.newContext({ offline: true });
const page = await ctx.newPage();
const errors = [];
const consoleErrors = [];
const external = [];
const failed = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') {
    consoleErrors.push(m.text());
  }
});
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) {
    external.push(r.url());
  }
});
page.on('requestfailed', (r) => failed.push([r.url(), r.failure()?.errorText]));
const url = pathToFileURL(resolve('dist/index.html')).href;
const presets = [
  'pseudorep',
  'random_slope',
  'simpson',
  'smooth_null',
  'subcortical_msr',
  'ar1_drift',
  'phase_surrogate',
];
const settle = () =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
async function open(q) {
  await page.goto(url + '?' + q);
  await page.locator('.canvas-shell canvas').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await settle();
}
async function metrics() {
  return await page.evaluate(() => {
    const el = (s) => document.querySelector(s);
    const root = document.documentElement;
    return {
      page: [root.scrollWidth, root.scrollHeight],
      mast: el('.masthead').getBoundingClientRect().height,
      rails: ['.rail', '.diagnostics'].map((s) => el(s).getBoundingClientRect().width),
      inner: ['.rail', '.diagnostics'].flatMap((s) => {
        const e = el(s);
        return [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight];
      }),
      insightBottom: el('.insight').getBoundingClientRect().bottom,
      buttons: [...document.querySelectorAll('button')]
        .filter((b) => b.clientWidth > 0 && b.scrollWidth > b.clientWidth)
        .map((b) => b.textContent),
      katex: document.querySelectorAll('.katex').length,
      broken: document.querySelectorAll('.katex-error').length,
    };
  });
}
const compareImg = () => page.locator('.canvas-shell canvas').evaluate((c) => c.toDataURL());
const sigmaImg = () => page.locator('.fingerprint canvas').evaluate((c) => c.toDataURL());
const byName = (name) => page.getByRole('button', { name, exact: true });
try {
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    for (const id of presets) {
      await open('preset=' + id);
      assert.equal(await page.locator('.direction-badge').count(), id === 'simpson' ? 1 : 0);
      const m = await metrics();
      assert.deepEqual(m.page, [width, height], id + ' outer');
      assert.equal(m.mast, 52);
      assert.deepEqual(m.rails, [276, 364]);
      assert.deepEqual(m.inner, [0, 0, 0, 0], id + ' inner ' + JSON.stringify(m));
      assert.ok(m.insightBottom <= height, id + ' insight ' + JSON.stringify(m));
      assert.deepEqual(m.buttons, [], id + ' buttons');
      assert.ok(m.katex >= 2);
      assert.equal(m.broken, 0);
      assert.equal(await page.locator('.hub-back').count(), 0);
      const name =
        width === 1440
          ? {
              pseudorep: 'lmm-light-1440',
              simpson: 'lmm-simpson-1440',
              smooth_null: 'spatial-spin-light-1440',
              ar1_drift: 'temporal-ar1-1440',
            }[id]
          : id === 'pseudorep'
            ? 'lmm-1280'
            : null;
      if (name) {
        await page.screenshot({ path: join(output, name + '.png') });
      }
      if (id === 'smooth_null' && width === 1440) {
        await page.keyboard.press('t');
        await settle();
        assert.equal(await page.locator('.app').getAttribute('data-theme'), 'dark');
        await page.screenshot({ path: join(output, 'spatial-spin-dark-1440.png') });
      }
      console.log(
        width + '×' + height,
        id,
        'mast=' + m.mast,
        'inner=' + m.inner.join('/'),
        'insight=' + m.insightBottom.toFixed(1),
        'buttonOverflow=' + m.buttons.length,
      );
    }
  }
  await page.setViewportSize({ width: 1200, height: 740 });
  for (const id of ['random_slope', 'subcortical_msr']) {
    await open('preset=' + id);
    const m = await metrics();
    assert.deepEqual(m.page, [1200, 740]);
    assert.deepEqual(m.inner, [0, 0, 0, 0]);
    assert.ok(m.insightBottom <= 740);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await open('module=lmm&preset=random_slope&theme=dark&embed=1');
  assert.equal((await metrics()).mast, 40);
  assert.equal(await page.locator('.hub-back').count(), 0);
  await page.locator('.insight button').click();
  assert.equal(await byName('截距与斜率 1+x|g').getAttribute('aria-pressed'), 'true');
  await byName('100').click();
  assert.match(await page.locator('.calibration h2').innerText(), /100/);
  await page.getByLabel('真实斜率').focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('.fpr').innerText(), /检验功效/);
  await page.keyboard.press('2');
  assert.equal(await page.locator('.canvas-shell.lmm').count(), 1);
  await byName('ƒ 统一框架').click();
  assert.equal(await page.locator('dialog .katex').count(), 4);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog').count(), 0);
  await open('module=temporal&preset=ar1_drift');
  const before = await sigmaImg();
  const series = await compareImg();
  await page.locator('.insight button').click();
  await settle();
  assert.notEqual(await sigmaImg(), before);
  assert.notEqual(await compareImg(), series);
  assert.match(await page.locator('.fingerprint small').innerText(), /预白化/);
  assert.equal(await page.locator('#seed').inputValue(), '2032');
  await page.locator('#seed').fill('4100');
  await byName('↻ 换样本').click();
  assert.equal(await page.locator('#seed').inputValue(), '4101');
  await page.keyboard.press('2');
  assert.equal(await page.locator('#seed').inputValue(), '2027');
  const map = await compareImg();
  const box = await page.locator('.spatial canvas').boundingBox();
  await page.mouse.move(box.x + 80, box.y + 130);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 150, { steps: 4 });
  await page.mouse.up();
  await settle();
  assert.notEqual(await compareImg(), map);
  await page.locator('.insight button').click();
  assert.equal(await byName('置换').getAttribute('aria-pressed'), 'true');
  await page.locator('.insight button').click();
  assert.equal(await byName('Spin').getAttribute('aria-pressed'), 'true');
  await byName('查看变异图').click();
  await settle();
  assert.equal(await byName('查看球面').count(), 1);
  await page.keyboard.press('Space');
  await page.waitForTimeout(180);
  assert.equal(await byName('Ⅱ 暂停').count(), 1);
  await page.keyboard.press('Space');
  await page.keyboard.press('p');
  assert.equal(await page.locator('.rail').isVisible(), false);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.rail').isVisible(), true);
  await open('module=spatial&preset=subcortical_msr&present=1');
  assert.equal(await page.locator('.rail').isVisible(), false);
  await open('module=temporal');
  await byName('循环移位').click();
  assert.equal(await page.locator('.method-kpi').innerText(), '循环移位');
  await page.keyboard.press('1');
  const beforeSlope = await compareImg();
  await page.locator('.insight button').click();
  await settle();
  assert.notEqual(await compareImg(), beforeSlope);
  assert.deepEqual(errors, []);
  assert.deepEqual(consoleErrors, []);
  assert.deepEqual(external, []);
  assert.deepEqual(failed, []);
  // Fulfil nested HTTP URLs entirely from disk; this also tests the hub link without running a server.
  const http = await browser.newContext();
  await http.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    assert.equal(u.origin, 'http://atlas.test');
    const path = u.pathname.replace('/interactive-labs/dependence/', '') || 'index.html';
    const type = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.woff2': 'font/woff2',
      '.ttf': 'font/ttf',
      '.woff': 'font/woff',
    }[extname(path)];
    await route.fulfill({ body: readFileSync(resolve('dist', path)), contentType: type });
  });
  const hp = await http.newPage();
  for (const embed of [false, true]) {
    await hp.goto('http://atlas.test/interactive-labs/dependence/' + (embed ? '?embed=1' : ''));
    await hp.locator('.stage').waitFor();
    assert.equal(await hp.locator('a.hub-back[href="../"]').count(), embed ? 0 : 1);
  }
  await http.close();
  console.log(
    'Offline page errors=0; console errors=0; external HTTP(S)=0; failed requests=0. Both sizes, seven presets, CTA / shortcuts / drag / presentation / embed / nested HTTP passed. Six PNG screenshots saved in .qa/.',
  );
} finally {
  await browser.close();
}
