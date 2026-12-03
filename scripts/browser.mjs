import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

export function launchBrowser() {
  const executablePath = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((candidate) => candidate && existsSync(candidate));
  if (!executablePath) {
    throw Error('Set CHROME_PATH to a local Chrome, Chromium or Edge executable.');
  }
  return chromium.launch({ executablePath, headless: true });
}

// Sample visible canvas pixels to avoid capturing an empty drawing surface.
export async function waitForDrawing(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('canvas')).some((canvas) => {
      if (!canvas.width || !canvas.height || !canvas.getBoundingClientRect().width) {
        return false;
      }
      const sample = document.createElement('canvas');
      sample.width = sample.height = 64;
      const context = sample.getContext('2d');
      context.drawImage(canvas, 0, 0, 64, 64);
      const pixels = new Uint32Array(context.getImageData(0, 0, 64, 64).data.buffer);
      return new Set(pixels).size > 4;
    }),
  );
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}
