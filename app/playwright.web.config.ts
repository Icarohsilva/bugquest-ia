import { defineConfig, devices } from '@playwright/test';

/** Testes da versão web de verdade (com o build do site): instalar, abrir sem internet e atualizar. */
export default defineConfig({
  testDir: './e2e-web',
  globalSetup: './e2e-web/montar.ts',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { locale: 'pt-BR', trace: 'off' },
  projects: [{ name: 'celular', use: { ...devices['Pixel 7'] } }],
});
