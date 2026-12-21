/**
 * npm run consolidar-fontes
 * Lê as pesquisas da comunidade (comunidade/ilha-XX/*.yaml) e sugere quais
 * fontes promover para curadoria/fontes-verificadas.yaml.
 * Nada é promovido automaticamente: um mantenedor confere link, preço e
 * certificado e abre o PR. O relatório sai em curadoria/sugestoes-comunidade.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { parseFontes } from '../app/src/conteudo/parse';
import { PesquisaComunidadeSchema, type PesquisaComunidade } from '../app/src/schemas';
import { RAIZ, ler, listar } from './repo';

export interface Sugestao {
  url: string;
  titulo: string;
  ilhas: number[];
  indicacoes: number;
  utilidadeMedia: number | null;
  votos: { meAjudou: number; linkQuebrado: number; precoMudou: number };
  jaVerificada: boolean;
}

export function consolidar(pesquisas: PesquisaComunidade[], urlsVerificadas: Set<string>): Sugestao[] {
  const mapa = new Map<string, Sugestao & { utilidades: number[]; ids: Set<string> }>();
  for (const p of pesquisas) {
    for (const f of p.fontes) {
      const s = mapa.get(f.url) ?? { url: f.url, titulo: f.titulo, ilhas: [], indicacoes: 0, utilidadeMedia: null, votos: { meAjudou: 0, linkQuebrado: 0, precoMudou: 0 }, jaVerificada: urlsVerificadas.has(f.url), utilidades: [], ids: new Set<string>() };
      s.indicacoes++;
      s.ids.add(f.id);
      if (!s.ilhas.includes(p.ilha)) s.ilhas.push(p.ilha);
      if (f.utilidade) s.utilidades.push(f.utilidade);
      mapa.set(f.url, s);
    }
  }
  for (const p of pesquisas) {
    for (const a of p.avaliacoes) {
      for (const s of mapa.values()) {
        if (!s.ids.has(a.fonte)) continue;
        if (a.voto === 'me-ajudou') s.votos.meAjudou++;
        if (a.voto === 'link-quebrado') s.votos.linkQuebrado++;
        if (a.voto === 'preco-mudou') s.votos.precoMudou++;
      }
    }
  }
  return [...mapa.values()]
    .map(({ utilidades, ids: _ids, ...s }) => ({ ...s, utilidadeMedia: utilidades.length ? Math.round((utilidades.reduce((x, y) => x + y, 0) / utilidades.length) * 10) / 10 : null }))
    .sort((a, b) => b.indicacoes - a.indicacoes || (b.utilidadeMedia ?? 0) - (a.utilidadeMedia ?? 0));
}

export const promover = (s: Sugestao) => !s.jaVerificada && s.indicacoes >= 2 && (s.utilidadeMedia ?? 0) >= 4 && s.votos.linkQuebrado === 0;

if (process.argv[1]?.endsWith('consolidar-fontes.ts')) {
  const pesquisas = listar('comunidade', (n) => n.endsWith('.yaml'))
    .map((a) => PesquisaComunidadeSchema.safeParse(parse(ler(a))))
    .filter((r) => r.success)
    .map((r) => r.data);
  const verificadas = new Set(parseFontes(ler('curadoria/fontes-verificadas.yaml')).map((f) => f.url));
  const lista = consolidar(pesquisas, verificadas);
  const linha = (s: Sugestao) => `| ${promover(s) ? '⭐' : ''} | [${s.titulo}](${s.url}) | ${s.ilhas.join(', ')} | ${s.indicacoes} | ${s.utilidadeMedia ?? '-'} | ${s.votos.meAjudou}/${s.votos.linkQuebrado}/${s.votos.precoMudou} | ${s.jaVerificada ? 'sim' : 'não'} |`;
  const md = [
    `# Sugestões da comunidade (${new Date().toISOString().slice(0, 10)})`,
    '',
    '⭐ = candidata a entrar em `fontes-verificadas.yaml` (2+ indicações, utilidade média ≥ 4, sem link quebrado).',
    'Antes de promover: abra o link, confira preço, idioma e certificado, e preencha `verificadoEm` com a data de hoje.',
    '',
    '| | Fonte | Ilhas | Indicações | Utilidade | Ajudou/Quebrado/Preço mudou | Já verificada |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...lista.map(linha),
    '',
  ].join('\n');
  writeFileSync(join(RAIZ, 'curadoria', 'sugestoes-comunidade.md'), md);
  console.log(`✔ ${lista.length} fonte(s) consolidadas, ${lista.filter(promover).length} candidata(s).`);
}
