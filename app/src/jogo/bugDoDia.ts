/**
 * Bug do Dia: 5 desafios curtos, iguais para todo mundo no mesmo dia.
 * O sorteio usa só a data como semente, então não precisa de servidor:
 * duas pessoas abrindo o jogo no mesmo dia veem os mesmos desafios.
 */
import type { ConteudoIlha, Exercicio } from '../schemas';
import { embaralhar } from './aleatorio';
import { diasEntre, somarDias } from './datas';

/** Dia do Bug do Dia #1. */
export const INICIO_BUG_DO_DIA = '2026-12-22';
/** Temporada 1: o que uma pessoa nova consegue responder sem ter estudado. */
export const ILHAS_BUG_DO_DIA = [1, 2, 3, 4, 5] as const;
export const TOTAL_BUG_DO_DIA = 5;
/** Tipos que funcionam sem IA e cabem em menos de 1 minuto. */
const TIPOS_AQUECIMENTO: ReadonlySet<Exercicio['tipo']> = new Set(['verdadeiro-falso', 'multipla-escolha', 'julgue-a-ia', 'classifique', 'ordene', 'complete-gherkin']);

export interface DesafioDoDia {
  ilha: number;
  licao: string;
  exercicio: Exercicio;
}

export interface ResultadoBugDoDia {
  numero: number;
  respostas: boolean[];
  /** Data e hora (ISO 8601) em que terminou. */
  em: string;
}

export function numeroDoBug(dia: string): number {
  return Math.max(1, diasEntre(INICIO_BUG_DO_DIA, dia) + 1);
}

/**
 * Os desafios do dia: 4 de aquecimento (lições diferentes) e, por último,
 * um "Ache o bug", que é o Bug do Dia propriamente dito.
 */
export function desafiosDoDia(dia: string, ilhas: Record<number, ConteudoIlha>): DesafioDoDia[] {
  const todos: DesafioDoDia[] = [];
  for (const n of ILHAS_BUG_DO_DIA) {
    for (const licao of ilhas[n]?.licoes ?? []) {
      for (const exercicio of licao.exercicios) todos.push({ ilha: n, licao: licao.id, exercicio });
    }
  }
  const sorteio = embaralhar(todos, `bug-do-dia:${dia}`);
  const chefao = sorteio.find((d) => d.exercicio.tipo === 'ache-o-bug');
  const usadas = new Set(chefao ? [`${chefao.ilha}:${chefao.licao}`] : []);
  const aquecimento: DesafioDoDia[] = [];
  for (const d of sorteio) {
    if (aquecimento.length === TOTAL_BUG_DO_DIA - (chefao ? 1 : 0)) break;
    const chave = `${d.ilha}:${d.licao}`;
    if (!TIPOS_AQUECIMENTO.has(d.exercicio.tipo) || usadas.has(chave)) continue;
    usadas.add(chave);
    aquecimento.push(d);
  }
  return chefao ? [...aquecimento, chefao] : aquecimento;
}

export function gradeEmojis(respostas: boolean[]): string {
  return respostas.map((r) => (r ? '🟩' : '🟥')).join('');
}

export function textoParaCompartilhar(r: Pick<ResultadoBugDoDia, 'numero' | 'respostas'>, url: string): string {
  const acertos = r.respostas.filter(Boolean).length;
  const achou = r.respostas.at(-1) ? 'achei o bug 🐞' : 'o bug escapou 🫣';
  return [`Bug do Dia #${r.numero} · ${acertos}/${r.respostas.length} · ${achou}`, gradeEmojis(r.respostas), '', `Testa aí: ${url}`, '#BugQuestIA #QA #TestesDeSoftware'].join('\n');
}

/** Dias seguidos jogando o Bug do Dia, terminando hoje ou ontem. */
export function sequenciaBugDoDia(registro: Record<string, ResultadoBugDoDia>, hoje: string): number {
  let dia = registro[hoje] ? hoje : somarDias(hoje, -1);
  let n = 0;
  while (registro[dia]) {
    n++;
    dia = somarDias(dia, -1);
  }
  return n;
}

/** Milissegundos até a meia-noite local (quando sai o próximo Bug do Dia). */
export function msAteOProximo(agora: Date = new Date()): number {
  const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
  return amanha.getTime() - agora.getTime();
}

export function formatarContagem(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}
