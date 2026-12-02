import { existsSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'

const previews = new URL('./public/previews/', import.meta.url)
export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic' },
  define: { __PREVIEW_FILES__: JSON.stringify(existsSync(previews) ? readdirSync(previews) : []) },
})
