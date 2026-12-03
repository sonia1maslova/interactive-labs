import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: Infinity,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: 'local-katex-fonts',
      enforce: 'pre',
      transform(css, id) {
        if (!id.replaceAll('\\', '/').endsWith('/katex/dist/katex.min.css')) {
          return;
        }
        return css
          .replace(/font-display:[^;}]+/g, 'font-display:swap')
          .replace(/(url\([^)]*\.woff2\)\s*format\(["']?woff2["']?\))[^;}]+/g, '$1');
      },
    },
    {
      name: 'single-offline-document',
      enforce: 'post',
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const document = bundle['index.html'];
          if (document?.type !== 'asset') {
            throw Error('Missing entry document');
          }
          let html = String(document.source);
          for (const [name, entry] of Object.entries(bundle)) {
            if (entry.type === 'chunk' && entry.isEntry) {
              html = html
                .replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/, '')
                .replace(
                  '</body>',
                  () =>
                    '<script>' +
                    entry.code.replace(/<\/script/gi, '<\\/script') +
                    '</script></body>',
                );
              delete bundle[name];
            } else if (entry.type === 'asset' && name.endsWith('.css')) {
              html = html.replace(
                /<link\b[^>]*rel="stylesheet"[^>]*>/,
                () => '<style>' + entry.source + '</style>',
              );
              delete bundle[name];
            }
          }
          document.source = html;
        },
      },
    },
  ],
});
