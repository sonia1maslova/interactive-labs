import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const htmlPath = path.join(root, 'dist', 'index.html');
const url = pathToFileURL(htmlPath).href;
const qa = path.join(root, '.qa');
await mkdir(qa, { recursive: true });
const candidates = [
  process.env.CHROME_PATH,
  process.env.EDGE_PATH,
  ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .flatMap((p) => [
      path.join(p, 'Google/Chrome/Application/chrome.exe'),
      path.join(p, 'Microsoft/Edge/Application/msedge.exe'),
    ]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];
const executablePath = candidates.find((p) => p && existsSync(p));
assert.ok(executablePath, 'Set CHROME_PATH or EDGE_PATH to an installed browser');
const html = await readFile(htmlPath, 'utf8');
assert.ok(!/<script\b[^>]*\b(?:type="module"|src=)/.test(html));
assert.ok(!/<link\b[^>]*rel="stylesheet"/.test(html));
assert.ok(html.includes('font-display:swap'));
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--disable-background-networking', '--no-first-run'],
});
const errors = [];
const requests = [];
const shots = [];
const sizes = new Map();
function monitor(page) {
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
}
const ready = async (page) => {
  await page.locator('.stage canvas').waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
};
async function geometry(page, embed = false) {
  const m = await page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = (el) =>
      Math.max(0, el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth);
    const rails = [...document.querySelectorAll('.rail,.diagnostics')].filter(
      (el) => el.getClientRects().length,
    );
    const buttons = [...document.querySelectorAll('button')].filter(
      (el) => el.getClientRects().length,
    );
    const clipped = buttons
      .filter((el) => {
        if (overflow(el) > 0) {
          return true;
        }
        const range = document.createRange();
        range.selectNodeContents(el);
        const rect = el.getBoundingClientRect();
        const text = range.getBoundingClientRect();
        return (
          text.width > 0 &&
          (text.left < rect.left - 0.5 ||
            text.right > rect.right + 0.5 ||
            text.top < rect.top - 0.5 ||
            text.bottom > rect.bottom + 0.5)
        );
      })
      .map((el) => el.textContent);
    const canvas = document.querySelector('canvas');
    const cr = canvas.getBoundingClientRect();
    return {
      outer: Math.max(0, doc.scrollWidth - innerWidth, doc.scrollHeight - innerHeight),
      inner: Math.max(...rails.map(overflow)),
      clipped,
      mast: document.querySelector('.masthead').getBoundingClientRect().height,
      width: innerWidth,
      height: innerHeight,
      rail: rails.map((el) => el.getBoundingClientRect().width),
      hud: document.querySelector('.hud').getBoundingClientRect().height,
      stage: document.querySelector('.stage').getBoundingClientRect().width,
      retina:
        Math.abs(canvas.width - cr.width * devicePixelRatio) <= 1 &&
        Math.abs(canvas.height - cr.height * devicePixelRatio) <= 1,
    };
  });
  assert.equal(m.outer, 0, JSON.stringify(m));
  assert.equal(m.inner, 0, JSON.stringify(m));
  assert.deepEqual(m.clipped, [], JSON.stringify(m));
  assert.equal(m.mast, embed ? 40 : 52);
  assert.equal(m.hud, 34);
  assert.ok(m.stage >= 520 && m.retina);
  if (m.rail.length === 2) {
    assert.deepEqual(m.rail, [276, 364]);
  }
  const id = m.width + '×' + m.height;
  sizes.set(id, (sizes.get(id) ?? 0) + 1);
}
async function capture(page, name) {
  await ready(page);
  await geometry(page);
  await page.locator('.stage-heading h2').click();
  await page.screenshot({ path: path.join(qa, name), animations: 'disabled' });
  shots.push(name);
}
const cta = (p) => p.locator('button.cta');
const metric = (p, name) =>
  p
    .locator('.kpis > div')
    .filter({ has: p.getByText(name, { exact: true }) })
    .locator('dd')
    .innerText();
const clickPreset = (p, id) => p.locator('[data-preset="' + id + '"]').click();
const chooseUnit = (p, id) =>
  p.getByRole('group', { name: '信息单位' }).getByRole('button', { name: id }).click();
const select = (p, name) => p.getByLabel(name, { exact: true });
const setRange = async (p, name, value) => {
  await p.getByRole('slider', { name, exact: true }).focus();
  await p.keyboard.press(value === 'min' ? 'Home' : 'End');
};
async function visit(p, query = '') {
  await p.goto(url + (query ? '?' + query : ''));
  await ready(p);
  assert.equal(await p.locator('.hub-back').count(), 0);
}
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    offline: true,
  });
  const page = await ctx.newPage();
  monitor(page);
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) {
      requests.push(r.url());
    }
  });
  await visit(page);
  await capture(page, 'entropy-kl-1440.png');
  const base = Number(await metric(page, '正向 KL · P → Q'));
  const broad = Number(await metric(page, '反向 KL · Q → P'));
  await cta(page).click();
  assert.ok(Number(await metric(page, '反向 KL · Q → P')) < broad - 0.5);
  assert.ok(
    Math.abs(Number(await page.getByRole('slider', { name: '中心位置 m' }).inputValue())) > 2.4,
  );
  await cta(page).click();
  assert.equal(Number(await metric(page, '正向 KL · P → Q')), base);
  await chooseUnit(page, 'bits');
  assert.ok(Math.abs(Number(await metric(page, '正向 KL · P → Q')) - base / Math.LN2) < 0.002);
  await chooseUnit(page, 'nats');
  // Drag both handles on the default Gaussian using the visible chart coordinates.
  const box = await page.locator('canvas').boundingBox();
  const left = 48;
  const right = box.width - 26;
  const top = 32;
  const bottom = box.height * 0.59 - 12;
  const sd = Math.sqrt(2.6 ** 2 + 0.65 ** 2);
  const peak = 1 / (Math.sqrt(2 * Math.PI) * sd);
  const px = (x) => box.x + left + ((x + 6.5) / 13) * (right - left);
  const py = (y) => box.y + bottom - (y / 0.75) * (bottom - top);
  async function drag(x, y, shift) {
    await page.mouse.move(px(x), py(y));
    await page.mouse.down();
    await page.mouse.move(px(x) + shift, py(y), { steps: 6 });
    await page.mouse.up();
  }
  await drag(0, peak, 35);
  assert.ok(Number(await page.getByRole('slider', { name: '中心位置 m' }).inputValue()) > 0.2);
  await clickPreset(page, 'kl_asymmetry');
  await drag(sd * Math.sqrt(2 * Math.LN2), peak / 2, -26);
  assert.ok(Number(await page.getByRole('slider', { name: '标准差 s' }).inputValue()) < sd - 0.15);
  await clickPreset(page, 'mutual_info');
  assert.ok(Number(await metric(page, '总体 Pearson r')) === 0.85);
  await cta(page).click();
  assert.equal(Number(await metric(page, '总体 Pearson r')), 0);
  await setRange(page, '噪声标准差 σε', 'min');
  await page.locator('.negative-note').waitFor();
  assert.ok(Number(await page.locator('.signed-bars output').nth(1).innerText()) < 0);
  await capture(page, 'entropy-mi-1440.png');
  await cta(page).click();
  assert.equal(Number(await metric(page, '总体 Pearson r')), 0.85);
  await page.keyboard.press('2');
  await capture(page, 'jeffreys-flat-trap-1440.png');
  assert.ok(Number(await metric(page, '推送 → 直接 · KL')) > 0.2);
  await cta(page).click();
  assert.equal(Number(await metric(page, '推送 → 直接 · KL')), 0);
  await clickPreset(page, 'arcsin_geometry');
  await page.keyboard.press('t');
  assert.equal(await page.locator('.app').getAttribute('data-theme'), 'dark');
  await capture(page, 'jeffreys-dark-1440.png');
  for (const family of ['binomial', 'normal_sd', 'poisson']) {
    await select(page, '似然族').selectOption(family);
    for (const t of await select(page, '新坐标')
      .locator('option')
      .evaluateAll((options) => options.map((o) => o.value))) {
      await select(page, '新坐标').selectOption(t);
      assert.equal(Number(await metric(page, '推送 → 直接 · KL')), 0);
      await geometry(page);
    }
  }
  await page.locator('h1').click();
  await page.keyboard.press('t');
  await page.keyboard.press('3');
  assert.equal(await metric(page, '样本数 n'), '10');
  await cta(page).click();
  assert.equal(await metric(page, '样本数 n'), '90');
  await capture(page, 'conjugate-update-1440.png');
  for (const n of [1, 10, 80]) {
    const old = Number(await metric(page, '样本数 n'));
    await page.getByRole('button', { name: '+' + n + ' 样本', exact: true }).click();
    assert.equal(Number(await metric(page, '样本数 n')), old + n);
  }
  await clickPreset(page, 'surprise_spike');
  assert.equal(await metric(page, '样本数 n'), '14');
  await cta(page).click();
  assert.equal(await metric(page, '样本数 n'), '15');
  await select(page, '共轭族').selectOption('gamma');
  await page.getByRole('button', { name: '↺ 重置至 n = 0' }).click();
  assert.equal(await metric(page, '样本数 n'), '0');
  assert.equal(await page.locator('.race-table').getByText('0.000', { exact: true }).count(), 4);
  await page.locator('h1').click();
  await page.keyboard.press('Space');
  await page.waitForFunction(() => Number(document.querySelector('.kpis dd').textContent) > 0);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('.play').getAttribute('aria-pressed'), 'false');
  await page.keyboard.press('p');
  assert.ok(await page.locator('.rail').isHidden());
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('.rail').isVisible());
  await page.getByRole('button', { name: 'ƒ 公式原理' }).click();
  assert.ok(await page.locator('dialog').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('dialog').isHidden());
  await page.setViewportSize({ width: 1280, height: 800 });
  await visit(page, 'module=entropy&preset=kl_asymmetry');
  await capture(page, 'entropy-kl-1280.png');
  // Check both desktop sizes for every named preset and both signed/unsigned MI cases.
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [1200, 740],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [module, presets] of Object.entries({
      entropy: ['kl_asymmetry', 'mutual_info'],
      jeffreys: ['flat_trap', 'arcsin_geometry', 'variance_scale'],
      conjugate: ['prior_vs_data', 'surprise_spike'],
    })) {
      for (const preset of presets) {
        await visit(page, 'module=' + module + '&preset=' + preset);
        await geometry(page);
        if (preset === 'mutual_info') {
          await cta(page).click();
          await setRange(page, '噪声标准差 σε', 'min');
          await geometry(page);
        }
      }
    }
    await visit(page, 'module=jeffreys&preset=variance_scale&theme=dark&embed=1&present=1');
    await geometry(page, true);
    assert.equal(await page.locator('.app').getAttribute('data-theme'), 'dark');
    assert.ok(await page.locator('.rail').isHidden());
  }
  await ctx.close();
  // Exercise the hosted back-link branch in memory. No server or live network.
  const hosted = await browser.newContext({
    deviceScaleFactor: 2,
    viewport: { width: 1280, height: 800 },
  });
  await hosted.route('**/*', (route) =>
    route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
      : route.abort(),
  );
  const p = await hosted.newPage();
  monitor(p);
  for (const embed of [false, true]) {
    await p.goto('https://atlas.invalid/labs/info-prior/' + (embed ? '?embed=1' : ''));
    await ready(p);
    assert.equal(await p.locator('.hub-back').count(), embed ? 0 : 1);
    if (!embed) {
      assert.equal(await p.locator('.hub-back').getAttribute('href'), '../');
    }
    await geometry(p, embed);
  }
  await hosted.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  assert.equal(shots.length, 6);
  console.log('Browser: ' + executablePath);
  console.log('Offline file://: page/console errors=0; external HTTP(S) requests=0.');
  for (const [size, n] of sizes) {
    console.log(
      size +
        ': ' +
        n +
        ' layout checks; outer overflow=0; rail/diagnostics overflow=0; button text overflow=0.',
    );
  }
  console.log(
    'Masthead 52px / embed 40px; rail 276px; diagnostics 364px; HUD 34px; Retina canvas verified.',
  );
  console.log(
    'PASS: CTA toggles, units, both draggable handles, signed MI, all transformations, sample transport, shortcuts, modal, deep links and conditional hub link.',
  );
  shots.forEach((name) => {
    console.log('.qa/' + name);
  });
} finally {
  await browser.close();
}
