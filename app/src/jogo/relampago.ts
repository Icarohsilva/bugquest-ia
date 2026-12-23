/**
 * Modo relâmpago: 60 segundos de verdadeiro ou falso, com as afirmações das lições.
 * Joga-se sem servidor e sem cadastro; o recorde fica só no navegador.
 */
import type { ConteudoIlha, Exercicio } from '../schemas';
import { embaralhar } from './aleatorio';
import { ILHAS_BUG_DO_DIA } from './bugDoDia';

export const DURACAO_MS = 60_000;
export const PENALIDADE_RELAMPAGO_MS = 3_000;
/** A partir deste acerto seguido, cada acerto vale 2. */
export const SEQUENCIA_DOBRO = 5;
/** Ignora o segundo toque de um toque duplo, que responderia sem ler. */
const INTERVALO_MINIMO_MS = 300;
/** Partidas por dia que dão XP. As outras valem só pelo recorde. */
export const PARTIDAS_COM_XP = 3;
const XP_MAXIMO = 20;

export interface Afirmacao {
  ilha: number;
  licao: string;
  exercicio: Extract<Exercicio, { tipo: 'verdadeiro-falso' }>;
}

export interface Relampago {
  inicioMs: number;
  fimMs: number;
  ultimaMs: number;
  pontos: number;
  /** Acertos seguidos. */
  sequencia: number;
  melhorSequencia: number;
  /** Uma por afirmação, na ordem do sorteio: acertou ou não. */
  respostas: boolean[];
  /** Quando cada resposta foi dada, em décimos de segundo desde o começo. */
  decimos: number[];
}

/** O que fica guardado no progresso do aluno. */
export interface RecordeRelampago {
  recorde: number;
  /** Dia (AAAA-MM-DD) do recorde. */
  em?: string;
  partidas: number;
  /** Partidas de duelo já jogadas: semente (base 36) → respostas gravadas. Veja duelo.ts. */
  duelos?: Record<string, string>;
  duelosVencidos?: number;
}

export const iniciarRelampago = (agora: number): Relampago => ({ inicioMs: agora, fimMs: agora + DURACAO_MS, ultimaMs: -Infinity, pontos: 0, sequencia: 0, melhorSequencia: 0, respostas: [], decimos: [] });

/** Erro tira 1 ponto e 3 segundos: chutar sem ler, na média, não rende nada. */
export function responderRelampago(j: Relampago, acertou: boolean, agora: number): Relampago {
  if (agora >= j.fimMs || agora - j.ultimaMs < INTERVALO_MINIMO_MS) return j;
  const base = { ...j, ultimaMs: agora, respostas: [...j.respostas, acertou], decimos: [...j.decimos, Math.floor((agora - j.inicioMs) / 100)] };
  if (!acertou) return { ...base, sequencia: 0, pontos: Math.max(0, j.pontos - 1), fimMs: j.fimMs - PENALIDADE_RELAMPAGO_MS };
  const sequencia = j.sequencia + 1;
  return { ...base, sequencia, melhorSequencia: Math.max(j.melhorSequencia, sequencia), pontos: j.pontos + (sequencia >= SEQUENCIA_DOBRO ? 2 : 1) };
}

/** Afirmações da Temporada 1 (que uma pessoa nova consegue responder) e das lições já feitas. */
export function afirmacoesDisponiveis(ilhas: Record<number, ConteudoIlha>, licoesFeitas: Record<string, unknown>): Afirmacao[] {
  const abertas = new Set<number>(ILHAS_BUG_DO_DIA);
  return Object.values(ilhas).flatMap((c) =>
    c.licoes
      .filter((l) => abertas.has(c.ilha) || licoesFeitas[`${c.ilha}:${l.id}`])
      .flatMap((l) => l.exercicios.flatMap((exercicio) => (exercicio.tipo === 'verdadeiro-falso' ? [{ ilha: c.ilha, licao: l.id, exercicio }] : []))),
  );
}

/**
 * Embaralha em blocos de 6 com 3 verdadeiras e 3 falsas, enquanto houver das duas.
 * As lições têm mais afirmações falsas, e sem isso responder sempre "Falso" compensaria.
 */
export function sortearAfirmacoes(disponiveis: Afirmacao[], semente: string | number): Afirmacao[] {
  const misturadas = embaralhar(disponiveis, semente);
  const verdadeiras = misturadas.filter((a) => a.exercicio.resposta);
  const falsas = misturadas.filter((a) => !a.exercicio.resposta);
  const saida: Afirmacao[] = [];
  while (verdadeiras.length && falsas.length) saida.push(...embaralhar([...verdadeiras.splice(0, 3), ...falsas.splice(0, 3)], `${semente}:${saida.length}`));
  return [...saida, ...verdadeiras, ...falsas];
}

export const xpDoRelampago = (acertos: number, partidasHoje: number): number => (partidasHoje < PARTIDAS_COM_XP ? Math.min(XP_MAXIMO, acertos) : 0);

export function textoRelampago(r: { pontos: number; acertos: number; erros: number }, url: string): string {
  const pontos = `${r.pontos} ${r.pontos === 1 ? 'ponto' : 'pontos'}`;
  return [`⚡ Modo relâmpago do BugQuest.IA: ${pontos} em 60 segundos`, `✅ ${r.acertos} ❌ ${r.erros}`, '', `Verdadeiro ou falso sobre testes de software. Você passa de ${pontos}? ${url}`, '#BugQuestIA #QA #TestesDeSoftware'].join('\n');
}
