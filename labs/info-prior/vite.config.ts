import { defineConfig, type Plugin } from 'vite';

// A classic inline script, inline styles and data-URL fonts also work over file://.
function standalone(): Plugin {
  return {
    name: 'standalone-offline-html',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const page = bundle['index.html'];
        if (page?.type !== 'asset') {
          throw new Error('Missing HTML entry');
        }
        let html = String(page.source);
        for (const [name, item] of Object.entries(bundle)) {
          if (item.type === 'chunk') {
            html = html.replace(/<script\b[^>]*\bsrc="[^"]*"[^>]*><\/script>/, () => '');
            const code = item.code.replace(/<\/script/gi, '<\\/script');
            html = html.replace('</body>', () => '<script>' + code + '</script></body>');
          } else if (name.endsWith('.css')) {
            const css = String(item.source).replace(
              /@font-face\s*\{/g,
              '@font-face{font-display:swap;',
            );
            html = html.replace(
              /<link\b[^>]*rel="stylesheet"[^>]*>/,
              () => '<style>' + css + '</style>',
            );
          } else {
            continue;
          }
          delete bundle[name];
        }
        page.source = html;
      },
    },
  };
}
export default defineConfig({
  base: './',
  plugins: [standalone()],
  build: {
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: 10_000_000,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
});
