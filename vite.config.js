import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ruscolor-configurator/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    chunkSizeWarningLimit: 800,
  },
});
