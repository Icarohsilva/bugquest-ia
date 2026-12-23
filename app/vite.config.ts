/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { pluginArquivos } from './vite-plugin-arquivos.ts';
import { pluginPwa } from './vite-plugin-pwa.ts';

const raizRepo = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  // Na versão web o jogo fica em https://<dono>.github.io/<repo>/jogar/
  base: process.env.BUGQUEST_BASE ?? '/',
  plugins: [react(), tailwindcss(), pluginArquivos(raizRepo), pluginPwa(process.env.VITE_MODO_WEB === '1')],
  server: {
    port: 5173,
    strictPort: true,
    host: 'localhost',
    fs: { allow: [raizRepo] },
  },
  preview: { port: 4173, host: 'localhost' },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'vite-plugin-*.test.ts'],
  },
});
