import { defineConfig, type Plugin } from 'vite';

const singleFile = (): Plugin => ({
  name: 'single-file',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const html = Object.values(bundle).find((f) => f.fileName.endsWith('.html'));
    if (!html || html.type !== 'asset') return;
    let source = String(html.source);
    for (const [name, chunk] of Object.entries(bundle)) {
      if (chunk.type !== 'chunk') continue;
      const tag = new RegExp(`<script type="module" crossorigin src="[^"]*${chunk.fileName.replace(/[.]/g, '\.')}"></script>`);
      const code = chunk.code.replace(/<\/script/gi, '<\/script');
      source = source.replace(tag, () => `<script type="module">${code}</script>`);
      delete bundle[name];
    }
    html.source = source;
  },
});

export default defineConfig({
  base: './',
  plugins: [singleFile()],
  build: {
    copyPublicDir: false,
    chunkSizeWarningLimit: 4000,
    assetsInlineLimit: Infinity,
    modulePreload: false,
  },
});
