import { copyFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

const assetExtensions = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg',
  '.mp3', '.ogg', '.wav', '.m4a', '.mp4', '.webm',
  '.woff', '.woff2', '.ttf', '.otf',
]);

function copyLegacyAssets() {
  function copyTree(source, target) {
    for (const entry of readdirSync(source, { withFileTypes: true })) {
      const sourcePath = path.join(source, entry.name);
      const targetPath = path.join(target, entry.name);
      if (entry.isDirectory()) {
        copyTree(sourcePath, targetPath);
      } else if (
        assetExtensions.has(path.extname(entry.name).toLowerCase()) ||
        (path.extname(entry.name).toLowerCase() === '.js' && entry.name !== 'nomad_animation_art.js')
      ) {
        mkdirSync(target, { recursive: true });
        copyFileSync(sourcePath, targetPath);
      }
    }
  }

  return {
    name: 'copy-legacy-game-assets',
    closeBundle() {
      copyTree(path.resolve('src'), path.resolve('dist/src'));
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [copyLegacyAssets()],
  server: {
    host: '127.0.0.1',
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve('index.html'),
        spriteViewer: path.resolve('sprite-viewer.html'),
      },
    },
  },
});
