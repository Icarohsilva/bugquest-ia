import type { CorrecaoIA, EnunciadoAvaliacao, Rubrica } from '../schemas';
import { criarAleatorio } from './aleatorio';
import { diaLocal } from './datas';
import { jsonEstavel, sha256 } from './hash';

export const MAX_TENTATIVAS_DIA = 3;

/** Sorteia as partes variáveis do enunciado com semente = aluno + ilha. */
export function sortearVariaveis(enunciado: EnunciadoAvaliacao, semente: string): Record<string, string> {
  const r = criarAleatorio(`${semente}:ilha-${enunciado.ilha}`);
  return Object.fromEntries(
    Object.keys(enunciado.variaveis)
      .sort()
      .map((k) => {
        const opcoes = enunciado.variaveis[k];
        return [k, opcoes[Math.floor(r() * opcoes.length)]];
      }),
  );
}

export function preencher(texto: string, valores: Record<string, string>): string {
  return texto.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (orig, k: string) => valores[k] ?? orig);
}

export function enunciadoDoAluno(enunciado: EnunciadoAvaliacao, semente: string): EnunciadoAvaliacao {
  const v = sortearVariaveis(enunciado, semente);
  const p = (s: string) => preencher(s, v);
  return {
    ...enunciado,
    titulo: p(enunciado.titulo),
    contexto: p(enunciado.contexto),
    requisitos: enunciado.requisitos.map(p),
    restricoes: enunciado.restricoes.map(p),
    entregaveis: enunciado.entregaveis.map(p),
    criteriosAceite: enunciado.criteriosAceite.map(p),
  };
}

/** Nota final ponderada pelos pesos da rubrica, com uma casa decimal. */
export function notaPonderada(rubrica: Rubrica, notas: Record<string, number>): number {
  const faltando = rubrica.criterios.filter((c) => typeof notas[c.id] !== 'number').map((c) => c.id);
  if (faltando.length) throw new Error(`A correção não deu nota para: ${faltando.join(', ')}`);
  const total = rubrica.criterios.reduce((s, c) => s + (Math.min(10, Math.max(0, notas[c.id])) * c.peso) / 100, 0);
  return Math.round(total * 10) / 10;
}

export function tentativasHoje(tentativas: { ilha: number; data: string }[], ilha: number, hoje = diaLocal()): number {
  return tentativas.filter((t) => t.ilha === ilha && t.data.slice(0, 10) === hoje).length;
}

export async function hashDaEntrega(e: { ilha: number; texto: string; arquivos: { nome: string; conteudo: string }[]; link: string; respostasDecisao: string[] }) {
  return sha256(jsonEstavel(e));
}

export function montarResultado(args: {
  rubrica: Rubrica;
  correcao: CorrecaoIA;
  ilha: number;
  tentativa: number;
  hashEntrega: string;
  corrigidoPor: string;
  agora?: Date;
}) {
  const nota = notaPonderada(args.rubrica, args.correcao.notasPorCriterio);
  return {
    ilha: args.ilha,
    data: (args.agora ?? new Date()).toISOString(),
    tentativa: args.tentativa,
    nota,
    aprovado: nota >= args.rubrica.notaMinima,
    notasPorCriterio: args.correcao.notasPorCriterio,
    pontosFortes: args.correcao.pontosFortes,
    melhorar: args.correcao.melhorar,
    desafioExtra: args.correcao.desafioExtra,
    diagnostico: args.correcao.diagnostico,
    hashEntrega: args.hashEntrega,
    corrigidoPor: args.corrigidoPor,
  };
}
