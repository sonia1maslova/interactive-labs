// Build and validate every selected entry before replacing the assembled site.

import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { root, selectedLabs, selectedTracks } from './labs.mjs';

function build(dir) {
  const windows = process.platform === 'win32';
  const result = spawnSync(
    windows ? 'cmd.exe' : 'npm',
    windows ? ['/d', '/c', 'npm.cmd run build'] : ['run', 'build'],
    { cwd: dir, stdio: 'inherit' },
  );
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw Error('Build failed in ' + dir);
  }
}
const selected = selectedLabs();
const trackIds = selectedTracks();
const portal = join(root, 'portal');
build(portal);
const built = [];
for (const id of selected) {
  const dir = join(root, 'labs', id);
  if (existsSync(join(dir, 'package.json'))) {
    build(dir);
  } else if (!existsSync(join(dir, 'dist'))) {
    continue;
  }
  if (!existsSync(join(dir, 'dist', 'index.html'))) {
    throw Error('Missing build entry for ' + id);
  }
  built.push(id);
}
for (const id of trackIds) {
  const dir = join(root, 'tracks', id);
  build(dir);
  if (!existsSync(join(dir, 'dist', 'index.html'))) {
    throw Error('Missing track build entry for ' + id);
  }
}
const out = resolve(root, 'dist');
rmSync(out, { recursive: true, force: true });
cpSync(join(portal, 'dist'), out, { recursive: true });
for (const id of built) {
  cpSync(join(root, 'labs', id, 'dist'), join(out, id), { recursive: true });
}
for (const id of trackIds) {
  cpSync(join(root, 'tracks', id, 'dist'), join(out, 'tracks', id), { recursive: true });
}
writeFileSync(join(out, '.nojekyll'), '');
console.log(
  'Packaged portal, labs [' + built.join(', ') + '] and tracks [' + trackIds.join(', ') + ']',
);
