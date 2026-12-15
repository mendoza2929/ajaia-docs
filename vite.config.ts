import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'client',
  plugins: [react()],
  // Dev: Vite serves the UI on :5173 and proxies API calls to Express on :8080.
  // Prod: `npm run build` emits client/dist copy handled by the build script below.
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});
