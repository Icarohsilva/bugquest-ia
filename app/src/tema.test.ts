import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Cores próprias do tema (uva, limao). Uma classe com tom que não existe vira fundo transparente sem aviso. */
const PALETAS = ['uva', 'limao'];

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : /\.(tsx?|css)$/.test(nome) ? [caminho] : [];
  });
}

describe('tema', () => {
  it('toda cor própria usada nas telas está definida no index.css', () => {
    const css = readFileSync(join(__dirname, 'index.css'), 'utf8');
    const definidas = new Set([...css.matchAll(/--color-([a-z]+-\d+):/g)].map((m) => m[1]));
    const usadas = new Set<string>();
    const regra = new RegExp(`-(${PALETAS.join('|')})-(\\d+)\\b`, 'g');
    for (const arquivo of arquivos(__dirname)) {
      for (const m of readFileSync(arquivo, 'utf8').matchAll(regra)) usadas.add(`${m[1]}-${m[2]}`);
    }
    expect(usadas.size).toBeGreaterThan(5);
    expect([...usadas].filter((c) => !definidas.has(c))).toEqual([]);
  });
});
