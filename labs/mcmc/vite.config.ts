import { readdirSync, readFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'offline-fonts',
      enforce: 'pre',
      transform(source, id) {
        if (!id.replaceAll('\\', '/').endsWith('/katex/dist/katex.min.css')) {
          return;
        }
        // All supported browsers read WOFF2. Embed each face once for local file viewing.
        return source.replace(/(url\([^)]*\.woff2\)\s*format\(["']?woff2["']?\)),[^;}]+/g, '$1');
      },
    },
    {
      name: 'offline-html',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'assets/katex-0.16.25.min.js',
          source: readFileSync('node_modules/katex/dist/katex.min.js'),
        });
        const notices = ['react', 'react-dom', 'scheduler', 'katex'].map(
          (name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'),
        );
        this.emitFile({
          type: 'asset',
          fileName: 'assets/licenses.txt',
          source: notices.join('\n\n'),
        });
      },
      writeBundle({ dir }, bundle) {
        if (!dir) {
          return;
        }
        // On Windows a recursive rm can leave prior hashes in non-ASCII paths.
        const assets = join(dir, 'assets');
        for (const entry of readdirSync(assets, { withFileTypes: true })) {
          const previous = /^(?:index-[\w-]+\.js|style-[\w-]+\.css)$/.test(entry.name);
          if (entry.isFile() && previous && !Object.hasOwn(bundle, 'assets/' + entry.name)) {
            unlinkSync(join(assets, entry.name));
          }
        }
      },
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html
            .replace(
              /<script type="module" crossorigin/g,
              '<script defer src="./assets/katex-0.16.25.min.js"></script>\n  <script defer',
            )
            .replace(/rel="stylesheet" crossorigin/g, 'rel="stylesheet"'),
      },
    },
  ],
  build: {
    emptyOutDir: true,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100000,
    rollupOptions: {
      external: ['katex'],
      output: { format: 'iife', globals: { katex: 'katex' }, inlineDynamicImports: true },
    },
  },
});
