import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function gaHeadTagPlugin(): Plugin {
  const rawId = (process.env.VITE_GA_MEASUREMENT_ID || '').trim().toUpperCase();
  const validId = /^G-[A-Z0-9]{6,16}$/.test(rawId) ? rawId : null;
  return {
    name: 'merryme-ga-head-tag',
    transformIndexHtml(html) {
      if (!validId) return html;
      return {
        html,
        tags: [
          {
            tag: 'script',
            attrs: {
              async: true,
              src: `https://www.googletagmanager.com/gtag/js?id=${validId}`,
            },
            injectTo: 'head',
          },
        ],
      };
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss(), gaHeadTagPlugin()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/g': 'http://127.0.0.1:8787',
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          utils: ['lz-string', 'qrcode', 'lucide-react'],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
});
