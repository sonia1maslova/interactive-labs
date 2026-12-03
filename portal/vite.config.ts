import { existsSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

const previewDirectory = new URL('./public/previews/', import.meta.url);
const previewFiles = existsSync(previewDirectory) ? readdirSync(previewDirectory) : [];

export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic' },
  define: { __PREVIEW_FILES__: JSON.stringify(previewFiles) },
});
