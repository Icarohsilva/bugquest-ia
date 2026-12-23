/**
 * Agenda do Bug do Dia: diz, para qualquer data, qual é o desafio.
 *
 * Este arquivo é usado pelo jogo (via app/src/jogo/agenda.ts) e pelo servidor do
 * ranking, para os dois sortearem sempre a mesma coisa. Por isso ele não importa nada.
 * Mudou algo aqui? Publique a função de novo (veja supabase/README.md).
 */

/** Dia do primeiro Bug do Dia (#1). */
export const INICIO_BUG_DO_DIA = '2026-12-22';
/** Primeiro dia com o "Ache os bugs". Antes disso, todo dia era de perguntas. */
export const INICIO_ACHE_OS_BUGS = '2026-12-23';

export type FormatoDoDia = 'perguntas' | 'ache-os-bugs';

export const SISTEMAS_DO_DIA = ['cafeteria', 'cadastro', 'estrela', 'caixa', 'robo', 'cinema'] as const;
export type IdSistema = (typeof SISTEMAS_DO_DIA)[number];

export const BUGS_POR_SISTEMA = 10;
export const BUGS_POR_DIA = 3;
export const PERGUNTAS_POR_DIA = 5;
/** Cada bug apontado errado soma isto ao tempo. */
export const PENALIDADE_MS = 10_000;
/** Partida mais longa que isto não entra no ranking. */
export const DURACAO_MAXIMA_MS = 30 * 60_000;

export type DesafioSorteado = { formato: 'perguntas'; total: number } | { formato: 'ache-os-bugs'; total: number; sistema: IdSistema; bugs: number[] };

const DIA_MS = 86_400_000;
/** Brasília é UTC-3 o ano todo (não há horário de verão desde 2019). */
const BRASILIA_MS = -3 * 3_600_000;

const emMs = (dia: string) => Date.parse(`${dia}T00:00:00Z`);
const emDia = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** O dia do desafio é o de Brasília, para o ranking virar junto para todo mundo. */
export function diaBrasilia(agora: number = Date.now()): string {
  return emDia(agora + BRASILIA_MS);
}

export function msAteViradaBrasilia(agora: number = Date.now()): number {
  return DIA_MS - ((((agora + BRASILIA_MS) % DIA_MS) + DIA_MS) % DIA_MS);
}

export function numeroDoBug(dia: string): number {
  return Math.max(1, Math.round((emMs(dia) - emMs(INICIO_BUG_DO_DIA)) / DIA_MS) + 1);
}

/** Segunda é dia de perguntas; nos outros, ache os bugs. */
export function formatoDoDia(dia: string): FormatoDoDia {
  if (dia < INICIO_ACHE_OS_BUGS) return 'perguntas';
  return new Date(emMs(dia)).getUTCDay() === 1 ? 'perguntas' : 'ache-os-bugs';
}

function aleatorio(semente: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < semente.length; i++) h = Math.imul(h ^ semente.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sortear<T>(itens: readonly T[], semente: string): T[] {
  const r = aleatorio(semente);
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Ordem dos 6 sistemas numa rodada. O primeiro nunca repete o último da rodada anterior. */
function ordemDaRodada(rodada: number): IdSistema[] {
  const ordem = sortear(SISTEMAS_DO_DIA, `bug-do-dia:rodada:${rodada}`);
  if (rodada > 0 && ordemDaRodada(rodada - 1).at(-1) === ordem[0]) ordem.push(ordem.shift() as IdSistema);
  return ordem;
}

/**
 * Cada rodada passa pelos 6 sistemas. Em 3 rodadas, cada sistema mostra 9 dos seus
 * 10 bugs sem repetir nenhum; depois os trios são sorteados de novo.
 */
export function desafioDoDia(dia: string): DesafioSorteado {
  if (formatoDoDia(dia) === 'perguntas') return { formato: 'perguntas', total: PERGUNTAS_POR_DIA };
  let ordinal = 0;
  for (let ms = emMs(INICIO_ACHE_OS_BUGS); ms < emMs(dia); ms += DIA_MS) if (formatoDoDia(emDia(ms)) === 'ache-os-bugs') ordinal++;
  const rodada = Math.floor(ordinal / SISTEMAS_DO_DIA.length);
  const sistema = ordemDaRodada(rodada)[ordinal % SISTEMAS_DO_DIA.length];
  const ciclo = Math.floor(rodada / 3);
  const inicio = (rodada % 3) * BUGS_POR_DIA;
  const todos = Array.from({ length: BUGS_POR_SISTEMA }, (_, i) => i);
  const bugs = sortear(todos, `bug-do-dia:bugs:${sistema}:${ciclo}`).slice(inicio, inicio + BUGS_POR_DIA);
  return { formato: 'ache-os-bugs', total: BUGS_POR_DIA, sistema, bugs: bugs.sort((a, b) => a - b) };
}
