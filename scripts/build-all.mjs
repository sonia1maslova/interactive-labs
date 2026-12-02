import { cpSync, existsSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { root, selectedLabs } from './labs.mjs'

function build(dir) {
  const windows = process.platform === 'win32'
  const result = spawnSync(windows ? 'cmd.exe' : 'npm', windows ? ['/d', '/c', 'npm.cmd run build'] : ['run', 'build'], { cwd: dir, stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error('Build failed in ' + dir)
}
const selected = selectedLabs()
const portal = join(root, 'portal')
build(portal)
const built = []
for (const id of selected) {
  const dir = join(root, 'labs', id)
  if (existsSync(join(dir, 'package.json'))) build(dir)
  else if (!existsSync(join(dir, 'dist'))) continue
  if (!existsSync(join(dir, 'dist', 'index.html'))) throw Error('Missing build entry for ' + id)
  built.push(id)
}
const out = resolve(root, 'dist')
rmSync(out, { recursive: true, force: true })
cpSync(join(portal, 'dist'), out, { recursive: true })
for (const id of built) cpSync(join(root, 'labs', id, 'dist'), join(out, id), { recursive: true })
writeFileSync(join(out, '.nojekyll'), '')
console.log('Packaged portal and ' + built.join(', '))
