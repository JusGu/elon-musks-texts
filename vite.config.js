import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/elon-musks-texts/',
  plugins: [react()],
  build: { outDir: 'build' },
  server: { open: true },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
});
