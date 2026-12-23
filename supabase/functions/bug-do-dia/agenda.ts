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
/** Primeiro dia com os 7 erros. */
export const INICIO_SETE_ERROS = '2026-12-26';
/** Primeira sexta com o "Escreva o teste". */
export const INICIO_ESCREVA_O_TESTE = '2026-12-25';

export type FormatoDoDia = 'perguntas' | 'ache-os-bugs' | 'sete-erros' | 'escreva-o-teste';

export const SISTEMAS_DO_DIA = ['cafeteria', 'cadastro', 'estrela', 'caixa', 'robo', 'cinema'] as const;
export type IdSistema = (typeof SISTEMAS_DO_DIA)[number];

export const BUGS_POR_SISTEMA = 10;
export const BUGS_POR_DIA = 3;
export const TELAS_SETE_ERROS = ['ingresso', 'pedido', 'clima', 'podcast'] as const;
export type IdTela = (typeof TELAS_SETE_ERROS)[number];
export const DIFERENCAS_POR_TELA = 14;
export const ERROS_POR_DIA = 7;

/**
 * "Escreva o teste": os sistemas e os bugs (números da lista do sistema) que dá para pegar
 * com um teste curto. São 8 por sistema: 32 sextas sem repetir.
 */
export const BUGS_TESTAVEIS = {
  cafeteria: [0, 1, 4, 5, 6, 7, 8, 9],
  cadastro: [0, 2, 3, 4, 6, 7, 8, 9],
  caixa: [0, 1, 2, 3, 4, 6, 7, 8],
  cinema: [0, 1, 3, 4, 5, 6, 7, 9],
} as const satisfies Partial<Record<IdSistema, readonly number[]>>;
export type IdSistemaTestavel = keyof typeof BUGS_TESTAVEIS;
export const SISTEMAS_TESTAVEIS = Object.keys(BUGS_TESTAVEIS) as IdSistemaTestavel[];

export const PERGUNTAS_POR_DIA = 5;
/** Cada erro (bug apontado errado, teste que não pega o bug) soma isto ao tempo. */
export const PENALIDADE_MS = 10_000;
/** Partida mais longa que isto não entra no ranking. */
export const DURACAO_MAXIMA_MS = 30 * 60_000;

/** `bugs` são os números sorteados: bugs do sistema ou diferenças da tela. */
export type DesafioSorteado =
  | { formato: 'perguntas'; total: number }
  | { formato: 'ache-os-bugs'; total: number; sistema: IdSistema; bugs: number[] }
  | { formato: 'sete-erros'; total: number; tela: IdTela; bugs: number[] }
  | { formato: 'escreva-o-teste'; total: number; sistema: IdSistemaTestavel; bugs: number[] };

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

/** Segunda, perguntas; quarta e sábado, 7 erros; sexta, escreva o teste; nos outros dias, ache os bugs. */
export function formatoDoDia(dia: string): FormatoDoDia {
  if (dia < INICIO_ACHE_OS_BUGS) return 'perguntas';
  const semana = new Date(emMs(dia)).getUTCDay();
  if (semana === 1) return 'perguntas';
  if (semana === 5 && dia >= INICIO_ESCREVA_O_TESTE) return 'escreva-o-teste';
  return (semana === 3 || semana === 6) && dia >= INICIO_SETE_ERROS ? 'sete-erros' : 'ache-os-bugs';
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

/** Ordem dos temas numa rodada. O primeiro nunca repete o último da rodada anterior. */
function ordemDaRodada<T>(temas: readonly T[], semente: string, rodada: number): T[] {
  const ordem = sortear(temas, `${semente}:rodada:${rodada}`);
  if (rodada > 0 && ordemDaRodada(temas, semente, rodada - 1).at(-1) === ordem[0]) ordem.push(ordem.shift() as T);
  return ordem;
}

/**
 * Cada rodada passa por todos os temas, e cada tema gasta os seus itens sem repetir
 * nenhum antes de sortear tudo de novo (3 rodadas em "Ache os bugs", 2 nos 7 erros, 8 em "Escreva o teste").
 */
function sortearDoTema<T extends string>(temas: readonly T[], itens: number, porDia: number, semente: string, ordinal: number): { tema: T; bugs: number[] } {
  const rodada = Math.floor(ordinal / temas.length);
  const tema = ordemDaRodada(temas, semente, rodada)[ordinal % temas.length];
  const partes = Math.floor(itens / porDia);
  const inicio = (rodada % partes) * porDia;
  const todos = Array.from({ length: itens }, (_, i) => i);
  const bugs = sortear(todos, `${semente}:bugs:${tema}:${Math.floor(rodada / partes)}`).slice(inicio, inicio + porDia);
  return { tema, bugs: bugs.sort((a, b) => a - b) };
}

export function desafioDoDia(dia: string): DesafioSorteado {
  const formato = formatoDoDia(dia);
  if (formato === 'perguntas') return { formato, total: PERGUNTAS_POR_DIA };
  // Quantos dias deste formato já passaram.
  let ordinal = 0;
  for (let ms = emMs(INICIO_ACHE_OS_BUGS); ms < emMs(dia); ms += DIA_MS) if (formatoDoDia(emDia(ms)) === formato) ordinal++;
  if (formato === 'sete-erros') {
    const { tema, bugs } = sortearDoTema(TELAS_SETE_ERROS, DIFERENCAS_POR_TELA, ERROS_POR_DIA, 'bug-do-dia:sete-erros', ordinal);
    return { formato, total: ERROS_POR_DIA, tela: tema, bugs };
  }
  if (formato === 'escreva-o-teste') {
    const { tema, bugs } = sortearDoTema(SISTEMAS_TESTAVEIS, 8, 1, 'bug-do-dia:escreva', ordinal);
    return { formato, total: 1, sistema: tema, bugs: bugs.map((n) => BUGS_TESTAVEIS[tema][n]) };
  }
  const { tema, bugs } = sortearDoTema(SISTEMAS_DO_DIA, BUGS_POR_SISTEMA, BUGS_POR_DIA, 'bug-do-dia', ordinal);
  return { formato, total: BUGS_POR_DIA, sistema: tema, bugs };
}
