import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { root, queries, selectedLabs } from './labs.mjs'
import { launchBrowser, waitForDrawing } from './browser.mjs'

const output = join(root, 'portal/public/previews')
mkdirSync(output, {recursive: true})
const browser = await launchBrowser()
try {
  for (const id of selectedLabs()) {
    const index = join(root, 'labs', id, 'dist/index.html')
    if (!existsSync(index)) continue
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1})
    await page.goto(pathToFileURL(index).href + '?' + queries[id])
    await waitForDrawing(page)
    await page.screenshot({path: join(output, id + '.png'), animations: 'disabled'})
    await page.close()
    console.log('Captured ' + id)
  }
} finally { await browser.close() }
