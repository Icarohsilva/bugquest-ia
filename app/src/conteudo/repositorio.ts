/**
 * Conteúdo versionado no repositório, carregado pelo Vite no navegador.
 * (Os scripts em Node leem os mesmos arquivos com fs; veja scripts/repo.ts.)
 */
import { parse } from 'yaml';
import { DesafioSchema, PesquisaComunidadeSchema, type ConteudoIlha, type Desafio, type Fonte, type Grade, type PesquisaComunidade, type Rubrica } from '../schemas';
import { montarConteudoIlha, parseFontes, parseGrade, parseRubrica } from './parse';
import gradeYaml from '../../../conteudo/grade.yaml?raw';
import fontesYaml from '../../../curadoria/fontes-verificadas.yaml?raw';

const rubricasRaw = import.meta.glob('../../../conteudo/rubricas/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const baseRaw = import.meta.glob('../../../conteudo/base/*/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const desafiosRaw = import.meta.glob('../../../desafios/ativos/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const comunidadeRaw = import.meta.glob('../../../comunidade/**/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export const grade: Grade = parseGrade(gradeYaml);
export const fontesVerificadas: Fonte[] = parseFontes(fontesYaml);

export const rubricas: Record<string, Rubrica> = Object.fromEntries(
  Object.entries(rubricasRaw).map(([arq, yaml]) => {
    const r = parseRubrica(yaml, arq);
    return [r.id, r];
  }),
);

function montarBase(): Record<number, ConteudoIlha> {
  const pastas = new Map<string, { ilha?: string; licoes: { arquivo: string; yaml: string }[] }>();
  for (const [arq, yaml] of Object.entries(baseRaw)) {
    const partes = arq.split('/');
    const pasta = partes.at(-2) as string;
    const nome = partes.at(-1) as string;
    const item = pastas.get(pasta) ?? { licoes: [] };
    if (nome === 'ilha.yaml') item.ilha = yaml;
    else if (/^licao-\d{2}\.yaml$/.test(nome)) item.licoes.push({ arquivo: nome, yaml });
    pastas.set(pasta, item);
  }
  const saida: Record<number, ConteudoIlha> = {};
  for (const item of pastas.values()) {
    if (!item.ilha) continue;
    const c = montarConteudoIlha(item.ilha, item.licoes, fontesVerificadas);
    saida[c.ilha] = c;
  }
  return saida;
}

export const ilhasBase: Record<number, ConteudoIlha> = montarBase();

export const desafiosAtivos: Desafio[] = Object.values(desafiosRaw)
  .map((y) => DesafioSchema.safeParse(parse(y)))
  .filter((r) => r.success)
  .map((r) => r.data as Desafio);

export const pesquisasComunidade: PesquisaComunidade[] = Object.values(comunidadeRaw)
  .map((y) => PesquisaComunidadeSchema.safeParse(parse(y)))
  .filter((r) => r.success)
  .map((r) => r.data as PesquisaComunidade);

/** Fontes conhecidas para o Curador: verificadas + pesquisas da comunidade. */
export function fontesConhecidas(): Fonte[] {
  const porUrl = new Map<string, Fonte>();
  for (const f of fontesVerificadas) porUrl.set(f.url, f);
  for (const p of pesquisasComunidade) {
    for (const f of p.fontes) {
      const atual = porUrl.get(f.url);
      if (!atual || atual.verificadoEm < f.verificadoEm) porUrl.set(f.url, f);
    }
  }
  return [...porUrl.values()];
}

export const ilhaDaGrade = (n: number) => grade.ilhas.find((i) => i.numero === n);
