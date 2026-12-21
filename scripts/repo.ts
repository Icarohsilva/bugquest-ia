/** Utilitários de leitura do repositório para os scripts (Node). */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

export const ler = (caminho: string) => readFileSync(join(RAIZ, caminho), 'utf8');
export const existe = (caminho: string) => existsSync(join(RAIZ, caminho));

/** Lista arquivos (recursivo) a partir de uma pasta relativa à raiz. */
export function listar(pasta: string, filtro: (arquivo: string) => boolean = () => true): string[] {
  const base = join(RAIZ, pasta);
  if (!existsSync(base)) return [];
  const saida: string[] = [];
  const andar = (dir: string) => {
    for (const nome of readdirSync(dir)) {
      const completo = join(dir, nome);
      if (statSync(completo).isDirectory()) andar(completo);
      else if (filtro(nome)) saida.push(relative(RAIZ, completo).split('\\').join('/'));
    }
  };
  andar(base);
  return saida.sort();
}
