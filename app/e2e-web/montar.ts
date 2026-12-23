import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

export const BASE = '/bugquest-ia/jogar/';

/** Monta a versão web igual à do GitHub Pages, numa pasta temporária. */
export default async function montar() {
  const pasta = mkdtempSync(join(tmpdir(), 'bugquest-web-'));
  process.env.BUGQUEST_BASE = BASE;
  process.env.VITE_MODO_WEB = '1';
  const antes = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  await build({ root: fileURLToPath(new URL('..', import.meta.url)), logLevel: 'error', build: { outDir: pasta, emptyOutDir: true } });
  process.env.NODE_ENV = antes;
  process.env.BUGQUEST_PASTA_WEB = pasta;
  return () => rmSync(pasta, { recursive: true, force: true });
}
