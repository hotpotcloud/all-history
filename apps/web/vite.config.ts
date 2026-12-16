import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@all-history/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
      '@': path.resolve(__dirname, 'src')
    }
  },
  server: {
    // 与线上一致：前端 6166、后端 6167。本地不再另起一套端口，省得调试时对不上号
    port: 6166,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:6167', changeOrigin: true }
    }
  },
  build: { outDir: 'dist', sourcemap: false }
});