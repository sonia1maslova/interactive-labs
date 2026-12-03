import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const qa = path.join(root, '.qa');
const entry = path.join(root, 'dist', 'index.html');
const url = pathToFileURL(entry).href;
const paths = [
  process.env.CHROME_PATH,
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  path.join(process.env.ProgramFiles || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
  path.join(
    process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)',
    'Microsoft/Edge/Application/msedge.exe',
  ),
  path.join(process.env.LOCALAPPDATA || 'C:/', 'Google/Chrome/Application/chrome.exe'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];
const executablePath = paths.find((p) => p && existsSync(p));
assert.ok(executablePath, 'Install a system Chrome/Edge or set CHROME_PATH');
await mkdir(qa, { recursive: true });
const browser = await chromium.launch({ executablePath, headless: true });
const errors = [];
const consoleErrors = [];
const external = [];
const screenshots = [];
const ids = ['pac', 'splice', 'granger', 'aperiodic'];
let checks = 0;
let buttons = 0;
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    offline: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) {
      external.push(request.url());
    }
  });
  async function settle() {
    await page.locator('.hero h1').waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }
  async function layout(height = 52) {
    const data = await page.evaluate(() => {
      const html = document.documentElement;
      const over = (el) => ({
        x: Math.max(0, el.scrollWidth - el.clientWidth),
        y: Math.max(0, el.scrollHeight - el.clientHeight),
      });
      const rect = (el) => el.getBoundingClientRect();
      const overflowButtons = Array.from(document.querySelectorAll('button'))
        .filter((b) => b.offsetWidth && (over(b).x || over(b).y))
        .map((b) => b.textContent);
      const stage = document.querySelector('.stage');
      const c = stage.querySelector('canvas');
      const visible = (v) => (rect(v).width ? over(v) : { x: 0, y: 0 });
      return {
        mast: rect(document.querySelector('.masthead')).height,
        outer: over(html),
        rail: visible(document.querySelector('.rail')),
        diag: visible(document.querySelector('.diagnostics')),
        overflowButtons,
        buttonCount: document.querySelectorAll('button').length,
        stage: [c.width, c.height],
        reserve: rect(stage.querySelector('.dock')).bottom <= rect(c).bottom,
      };
    });
    assert.equal(data.mast, height);
    for (const name of ['outer', 'rail', 'diag']) {
      assert.deepEqual(data[name], { x: 0, y: 0 }, name + ' overflow ' + JSON.stringify(data));
    }
    assert.deepEqual(data.overflowButtons, []);
    assert.ok(data.stage.every((v) => v > 100) && data.reserve);
    checks++;
    buttons += data.buttonCount;
  }
  async function openModule(id, suffix = '') {
    await page.goto(url + '?module=' + id + suffix);
    await settle();
    assert.equal(await page.locator('.atlas').getAttribute('data-module'), id);
    assert.equal(await page.locator('.hub-back').count(), 0);
  }
  async function shot(name) {
    await page.locator('h1').click();
    await page.screenshot({ path: path.join(qa, name) });
    screenshots.push(name);
  }
  async function clickCTA() {
    await page.locator('.cta').click();
    await settle();
  }
  const value = async (name) =>
    Number(await page.getByRole('slider', { name, exact: true }).inputValue());
  const numberAt = async (i) =>
    parseFloat((await page.locator('.metrics dd').nth(i).innerText()).replace('−', '-'));
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size);
    for (const id of ids) {
      await openModule(id);
      await layout();
      if (id === 'pac') {
        await shot('pac-trap-' + size.width + '.png');
        assert.ok((await numberAt(0)) > 0.012 && (await numberAt(1)) <= 0.01);
        await clickCTA();
        assert.equal(await value('波形尖锐度 κ'), 0);
        assert.ok((await numberAt(1)) > 0.1);
        await clickCTA();
        assert.equal(await value('波形尖锐度 κ'), 0.75);
      } else if (id === 'splice') {
        if (size.width === 1440) {
          await shot('splice-tfr-1440.png');
        }
        assert.ok((await numberAt(2)) > 3);
        await clickCTA();
        assert.ok((await numberAt(2)) < 1.5);
        await clickCTA();
      } else if (id === 'granger') {
        if (size.width === 1440) {
          await shot('granger-trgt-1440.png');
        }
        assert.ok((await numberAt(3)) > 0);
        await clickCTA();
        assert.ok((await numberAt(3)) < -0.15);
        await clickCTA();
      } else {
        if (size.width === 1440) {
          await shot('irasa-light-1440.png');
        }
        assert.ok((await numberAt(0)) > 80 && Math.abs(await numberAt(1)) < 25);
        await clickCTA();
        assert.equal(await page.locator('.atlas').getAttribute('data-focus'), 'true');
        await clickCTA();
        await page.keyboard.press('t');
        await settle();
        assert.equal(await page.locator('.atlas').getAttribute('data-theme'), 'dark');
        if (size.width === 1440) {
          await shot('irasa-dark-1440.png');
        }
        await layout();
      }
      const select = page.locator('#preset');
      await select.selectOption({ index: 1 });
      await settle();
      await layout();
    }
    console.log(
      size.width +
        '×' +
        size.height +
        ' · all 4 modules / 8 presets · 0 outer, rail, diagnostics or button overflow',
    );
  }
  await page.setViewportSize({ width: 1200, height: 740 });
  for (const id of ids) {
    await openModule(id);
    await layout();
  }
  console.log('1200×740 · minimum desktop dimensions · all 4 modules fit');
  await page.setViewportSize({ width: 1280, height: 800 });
  await openModule('pac', '&embed=1&theme=dark&preset=true_pac');
  await layout(40);
  assert.equal(await value('真实 γ 振幅'), 0.8);
  await page.getByRole('button', { name: 'ƒ 原理总览' }).click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('dialog').getByRole('button', { name: '拼接伪迹' }).click();
  assert.match(await page.getByRole('dialog').innerText(), /镜像延拓/);
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  await page.keyboard.press('p');
  await settle();
  assert.ok(await page.locator('.rail').isHidden());
  await page.keyboard.press('Escape');
  await settle();
  assert.ok(await page.locator('.rail').isVisible());
  for (let i = 0; i < ids.length; i++) {
    await page.keyboard.press(String(i + 1));
    await settle();
    assert.equal(await page.locator('.atlas').getAttribute('data-module'), ids[i]);
  }
  await page.getByRole('navigation').getByRole('button', { name: '01 假 PAC' }).click();
  await settle();
  assert.equal(await page.locator('.atlas').getAttribute('data-module'), 'pac');
  const slider = page.getByRole('slider', { name: '波形尖锐度 κ' });
  await slider.focus();
  await slider.press('Home');
  assert.equal(await slider.inputValue(), '0');
  assert.ok((await numberAt(1)) > 0.1);
  await page.getByRole('button', { name: '重置', exact: true }).click();
  await settle();
  assert.equal(await slider.inputValue(), '0.75');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => Number(document.querySelector('.dock input').value) > 0);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('.dock button').getAttribute('aria-pressed'), 'false');
  await page.locator('#seed').fill('1234');
  await page.locator('#seed').press('Enter');
  await page.getByRole('button', { name: '↻ 重新采样' }).click();
  assert.notEqual(await page.locator('#seed').inputValue(), '1234');
  await openModule('granger', '&present=1');
  assert.ok(await page.locator('.rail').isHidden());
  // Test HTTP navigation visibility with a fulfilled in-memory document, without a server or network.
  const routeContext = await browser.newContext();
  const http = await routeContext.newPage();
  const doc = await readFile(entry, 'utf8');
  await http.route('**/*', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: doc }),
  );
  await http.goto('https://atlas.invalid/labs/neural-signal/');
  assert.equal(await http.locator('a.hub-back').getAttribute('href'), '../');
  await http.goto('https://atlas.invalid/labs/neural-signal/?embed=1');
  await http.locator('h1').waitFor();
  assert.equal(await http.locator('.hub-back').count(), 0);
  await routeContext.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(consoleErrors, []);
  assert.deepEqual(external, []);
  console.log('Offline file:// · page errors 0 · console errors 0 · external HTTP(S) requests 0');
  console.log(
    'Masthead 52 px / embedded 40 px · all 4 CTAs, theme, modal, presentation, playback, keyboard and hub-back passed',
  );
  console.log(
    checks +
      ' layout checks · ' +
      buttons +
      ' button boxes checked · ' +
      screenshots.length +
      ' screenshots',
  );
  screenshots.forEach((name) => {
    console.log('.qa/' + name);
  });
} finally {
  await browser.close();
}
