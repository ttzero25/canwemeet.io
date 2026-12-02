import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('./frontend',import.meta.url)),
  base: '/canwemeet.io/',
  plugins: [react()],
  build: { outDir: '../pages-dist', emptyOutDir: true },
});
