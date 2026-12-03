import { defineConfig, type Plugin } from 'vite';

// Keep the HTML usable directly via file://, including math fonts and the runtime.
const standalone: Plugin = {
  name: 'standalone-atlas',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') {
        throw new Error('Missing HTML entry');
      }
      let doc = String(html.source);
      for (const [name, asset] of Object.entries(bundle)) {
        if (asset.type === 'chunk') {
          doc = doc.replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/, '');
          doc = doc.replace(
            '</body>',
            () => '<script>' + asset.code.replace(/<\/script/gi, '<\\/script') + '</script></body>',
          );
          delete bundle[name];
        } else if (name.endsWith('.css')) {
          doc = doc.replace(/<link\b[^>]*\bhref="[^"]+\.css"[^>]*>/g, '');
          doc = doc.replace(
            '</head>',
            () =>
              '<style>' +
              String(asset.source).replace(/font-display:block/g, 'font-display:swap') +
              '</style></head>',
          );
          delete bundle[name];
        }
      }
      html.source = doc;
    },
  },
};
export default defineConfig({
  base: './',
  plugins: [standalone],
  build: {
    assetsInlineLimit: Infinity,
    modulePreload: false,
    rollupOptions: {
      output: { format: 'iife', name: 'NeuralSignalAtlas', inlineDynamicImports: true },
    },
  },
});
