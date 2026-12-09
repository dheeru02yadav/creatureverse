import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.PAGES_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: { port: 5185, host: true, proxy: { '/api': 'http://127.0.0.1:8794' } },
  preview: { port: 5185, proxy: { '/api': 'http://127.0.0.1:8794' } },
});
