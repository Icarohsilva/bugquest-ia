/** Utilitários compartilhados dos evals (Node, sem Vite). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { RAIZ } from '../scripts/repo';
import type { Templates } from '../app/src/ia/servicos';

export const lerTemplates = (): Templates => {
  const l = (n: string) => readFileSync(join(RAIZ, 'app/src/ia/prompts', n), 'utf8');
  return { curador: l('curador.md'), geradorIlha: l('gerador-ilha.md'), reforco: l('reforco.md'), avaliador: l('avaliador.md'), notaPrompt: l('nota-prompt.md') };
};

export const CasoAvaliadorSchema = z.object({
  nome: z.string(),
  descricao: z.string(),
  espera: z.object({ aprovado: z.boolean(), notaMin: z.number().optional(), notaMax: z.number().optional() }),
  respostasDecisao: z.array(z.string()).length(3),
  entrega: z.string().min(50),
});

export const lerCasos = () => z.array(CasoAvaliadorSchema).parse(parse(readFileSync(join(RAIZ, 'evals/casos/avaliador.yaml'), 'utf8')));

/** Variáveis declaradas no cabeçalho do prompt. */
export function variaveisDeclaradas(template: string): string[] {
  const cab = /<!--([\s\S]*?)-->/.exec(template)?.[1] ?? '';
  const trecho = cab.slice(cab.indexOf('Variáveis'), cab.indexOf('A saída') > 0 ? cab.indexOf('A saída') : undefined);
  return [...trecho.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
}
