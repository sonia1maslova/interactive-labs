import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { root, queries, selectedLabs, selectedTracks, trackQueries } from './labs.mjs'
import { launchBrowser, waitForDrawing } from './browser.mjs'

const output = join(root, 'portal/public/previews')
mkdirSync(output, {recursive: true})
const browser = await launchBrowser()
try {
  const entries = [
    ...selectedLabs().map(id => ({dir: 'labs', id, suffix: '?' + queries[id], name: id})),
    ...selectedTracks().map(id => ({dir: 'tracks', id, suffix: trackQueries[id], name: 'track-' + id})),
  ]
  for (const {dir, id, suffix, name} of entries) {
    const index = join(root, dir, id, 'dist/index.html')
    if (dir === 'labs' && !existsSync(index)) continue
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1})
    await page.goto(pathToFileURL(index).href + suffix)
    await waitForDrawing(page)
    await page.screenshot({path: join(output, name + '.png'), animations: 'disabled'})
    await page.close()
    console.log('Captured ' + name)
  }
} finally { await browser.close() }
