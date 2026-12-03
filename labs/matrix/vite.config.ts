import { defineConfig } from 'vite';

// A single classic script can load from file:// as well as from a nested web path.
export default defineConfig({
  base: './',
  build: {
    emptyOutDir: true,
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: 0,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: 'katex-font-display',
      enforce: 'pre',
      transform(css, id) {
        if (!id.split('?')[0].endsWith('/katex/dist/katex.min.css')) {
          return;
        }
        return css.replace(/@font-face\s*\{([^}]*)\}/g, (_, declarations: string) => {
          const rest = declarations.replace(/font-display\s*:[^;}]*(?:;|$)/gi, '');
          return '@font-face{font-display:swap;' + rest + '}';
        });
      },
    },
    {
      name: 'offline-entry',
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html
            .replace(
              /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
              '<script defer src="$1"></script>',
            )
            .replace(/(<link[^>]+) crossorigin/g, '$1'),
      },
    },
  ],
});
