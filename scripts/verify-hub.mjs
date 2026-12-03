// Exercise the packaged site over HTTP so navigation matches a Pages deployment.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { launchBrowser, waitForDrawing } from './browser.mjs';
import { root, selectedLabs, selectedTracks } from './labs.mjs';

const dist = resolve(root, 'dist');
const qa = join(root, '.qa');
mkdirSync(qa, { recursive: true });
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = resolve(dist, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(dist + sep)) {
      res.writeHead(403).end();
      return;
    }
    const body = await readFile(file);
    res
      .writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
      .end(body);
  } catch {
    res.writeHead(404).end();
  }
});
async function verifyLabNavigation(page, home) {
  for (const id of selectedLabs()) {
    await page.locator('[data-lab="' + id + '"] .enter').click();
    await page.waitForURL(home + id + '/');
    await waitForDrawing(page);
    const back = page.getByRole('link', { name: '← 总览', exact: true });
    await back.waitFor();
    if (id === 'mcmc' || id === 'matrix') {
      assert.equal(
        await page
          .locator('header')
          .first()
          .evaluate((element) => element.offsetHeight),
        52,
      );
    }
    await back.click();
    await page.waitForURL(home);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.goto(home + id + '/?embed=1');
    await waitForDrawing(page);
    assert.equal(await back.count(), 0);
    await page.goto(home);
    console.log('Verified navigation and canvas for ' + id);
  }
}

async function verifyTrackNavigation(page, home, desktop, assertFitsViewport) {
  const chapters = {
    'linear-algebra': ['03-regularization', '给系数画一个预算圈'],
    'bayesian-info': ['05-hierarchical', '层级模型与部分池化'],
    'statistical-inference': ['06-causal-dag', '控制 Z 之后发生了什么？'],
    'signal-dynamics': ['06-phase-plane', '把变化率画成一张地图'],
  };
  await page.locator('.tracks-live [data-track]').first().waitFor();
  assert.equal(await page.locator('.tracks-live [data-track]').count(), 4);
  assert.equal(await page.locator('.tracks-roadmap').count(), 0);
  for (const id of selectedTracks()) {
    const [slug, title] = chapters[id];
    const url = home + 'tracks/' + id + '/';
    await page.locator('[data-track="' + id + '"] .enter').click();
    await page.waitForURL(url);
    await waitForDrawing(page);
    await assertFitsViewport();
    const back = page.getByRole('link', { name: '← 返回总览', exact: true });
    await back.waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await assertFitsViewport();
    await page.setViewportSize(desktop);
    await page.goto(url + '#/' + slug);
    await waitForDrawing(page);
    await page.getByRole('heading', { level: 1, name: title, exact: true }).waitFor();
    await back.click();
    await page.waitForURL(home);
    await page.getByRole('heading', { level: 1, name: '交互实验室图集', exact: true }).waitFor();
    await page.goto(url + '?embed=1');
    await waitForDrawing(page);
    assert.equal(await back.count(), 0);
    await page.goto(home);
    console.log('Verified ' + id + ' overview, ' + slug + ' chapter, return link and embed mode.');
  }
}

const browser = await launchBrowser();
try {
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const home = 'http://127.0.0.1:' + server.address().port + '/';
  const desktop = { width: 1440, height: 900 };
  const page = await browser.newPage({ viewport: desktop });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 400) {
      errors.push(response.status() + ' ' + response.url());
    }
  });
  const assertFitsViewport = async () =>
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Horizontal overflow',
    );
  const cards = page.locator('.grid article[data-lab]');
  await page.goto(home);
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') {
      await page.keyboard.press('t');
    }
    await page.locator('html[data-theme="' + theme + '"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const viewport of [{ width: 390, height: 844 }, { width: 1024, height: 768 }, desktop]) {
      await page.setViewportSize(viewport);
      await assertFitsViewport();
    }
    await page.screenshot({ path: join(qa, 'portal-' + theme + '-1440.png') });
    if (theme === 'light') {
      await page.screenshot({ path: join(qa, 'portal-full-light-1440.png'), fullPage: true });
    }
  }
  await page.reload();
  await page.locator('html[data-theme="dark"]').waitFor();
  await page.getByRole('button', { name: '切换主题' }).click();
  assert.equal(await page.getByRole('button', { name: /筹建中/ }).count(), 0);
  for (const name of ['已上线 (5)', '全部 (5)']) {
    await page.getByRole('button', { name, exact: true }).click();
    assert.equal(await cards.count(), 5);
  }
  const domain = page.getByLabel('按研究领域筛选');
  await domain.selectOption('线性代数');
  assert.equal(await cards.count(), 1);
  assert.equal(await cards.first().getAttribute('data-lab'), 'matrix');
  await domain.selectOption('');
  assert.equal(await cards.count(), 5);
  await page.setViewportSize({ width: 390, height: 844 });
  await assertFitsViewport();
  assert.equal(
    await page
      .locator('.grid')
      .evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length),
    1,
  );
  await page.setViewportSize(desktop);
  await verifyLabNavigation(page, home);
  await verifyTrackNavigation(page, home, desktop, assertFitsViewport);
  assert.deepEqual(errors, []);
  console.log('Desktop, mobile, themes, filters and error checks passed.');
} finally {
  await browser.close();
  if (server.listening) {
    await new Promise((ok) => server.close(ok));
  }
}
