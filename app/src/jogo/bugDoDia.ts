/**
 * Bug do Dia: um desafio por dia, igual para todo mundo. A agenda (agenda.ts) diz o
 * formato: "Ache os bugs" num mini sistema, 7 erros, "Escreva o teste" ou 5 perguntas
 * tiradas das lições.
 * O sorteio usa só a data como semente, então joga-se sem servidor nenhum.
 */
import type { ConteudoIlha, Exercicio } from '../schemas';
import { PENALIDADE_MS, PERGUNTAS_POR_DIA, type FormatoDoDia } from './agenda';
import { embaralhar } from './aleatorio';
import { somarDias } from './datas';

/** Temporada 1: o que uma pessoa nova consegue responder sem ter estudado. */
export const ILHAS_BUG_DO_DIA = [1, 2, 3, 4, 5] as const;
export const TOTAL_BUG_DO_DIA = PERGUNTAS_POR_DIA;
/** Tipos que funcionam sem IA e cabem em menos de 1 minuto. */
const TIPOS_AQUECIMENTO: ReadonlySet<Exercicio['tipo']> = new Set(['verdadeiro-falso', 'multipla-escolha', 'julgue-a-ia', 'classifique', 'ordene', 'complete-gherkin']);
/** Entraram depois do lançamento. Saem antes do sorteio, para não mudar as perguntas de cada dia. */
const TIPOS_FORA_DO_SORTEIO: ReadonlySet<Exercicio['tipo']> = new Set(['teste-o-app', 'monte-a-tabela', 'pegue-a-mentira']);

export interface DesafioDoDia {
  ilha: number;
  licao: string;
  exercicio: Exercicio;
}

/** Situação da partida no ranking. Só existe para quem escolheu jogar valendo. */
export interface RankingDoDia {
  /** Identifica a partida no servidor; também serve para apagá-la. */
  codigo: string;
  apelido: string;
  estado: 'enviando' | 'dentro' | 'fora';
  /** Por que ficou fora. */
  motivo?: string;
  posicao?: number;
  jogadores?: number;
}

export interface ResultadoBugDoDia {
  numero: number;
  /** Perguntas: certa ou errada. Nos outros formatos: um item por bug do dia, na ordem da agenda. */
  respostas: boolean[];
  /** Data e hora (ISO 8601) em que terminou. */
  em: string;
  /** Ausente nos resultados antigos, que eram sempre de perguntas. */
  formato?: FormatoDoDia;
  /** Tempo final, já com as penalidades. */
  tempoMs?: number;
  erros?: number;
  ranking?: RankingDoDia;
}

export interface TestesEscritos {
  estilo: 'playwright' | 'cypress';
  playwright?: string;
  cypress?: string;
}

/** Partida começada e ainda não terminada: recarregar a página não zera o tempo. */
export interface PartidaDoDia {
  dia: string;
  formato: FormatoDoDia;
  inicioMs: number;
  /** Bugs ou diferenças que já achou (números da agenda). */
  achados: number[];
  /** Respostas dadas, em "Perguntas". */
  respostas: boolean[];
  erros: number;
  /** "Escreva o teste": o que a pessoa já escreveu em cada estilo. */
  testes?: TestesEscritos;
  ranking?: Pick<RankingDoDia, 'codigo' | 'apelido'>;
}

export const tempoDaPartida = (p: Pick<PartidaDoDia, 'inicioMs' | 'erros'>, agora = Date.now()): number => Math.max(0, agora - p.inicioMs) + p.erros * PENALIDADE_MS;

/** 102000 -> "1:42" */
export function formatarTempo(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Resultados antigos não têm formato e eram sempre de perguntas. */
const ehPerguntas = (r: Pick<ResultadoBugDoDia, 'formato'>) => (r.formato ?? 'perguntas') === 'perguntas';

/** Nas perguntas, o bug do dia é a última; nos outros formatos, vale achar pelo menos um. */
export const achouOBug = (r: Pick<ResultadoBugDoDia, 'respostas' | 'formato'>): boolean => (ehPerguntas(r) ? !!r.respostas.at(-1) : r.respostas.some(Boolean));

/**
 * Os desafios do dia: 4 de aquecimento (lições diferentes) e, por último,
 * um "Ache o bug", que é o Bug do Dia propriamente dito.
 */
export function desafiosDoDia(dia: string, ilhas: Record<number, ConteudoIlha>): DesafioDoDia[] {
  const todos: DesafioDoDia[] = [];
  for (const n of ILHAS_BUG_DO_DIA) {
    for (const licao of ilhas[n]?.licoes ?? []) {
      for (const exercicio of licao.exercicios) if (!TIPOS_FORA_DO_SORTEIO.has(exercicio.tipo)) todos.push({ ilha: n, licao: licao.id, exercicio });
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

/** Desafio a quem lê o post, sem contar nenhuma resposta. */
export const conviteDoResultado = (r: Pick<ResultadoBugDoDia, 'formato' | 'respostas'>): string => (ehPerguntas(r) ? `Você acerta as ${r.respostas.length}?` : r.formato === 'escreva-o-teste' ? 'Seu teste pega o bug?' : `Você acha os ${r.respostas.length} ${r.formato === 'sete-erros' ? 'erros' : 'bugs'}?`);

export function textoParaCompartilhar(r: Pick<ResultadoBugDoDia, 'numero' | 'respostas' | 'formato' | 'tempoMs' | 'ranking'>, url: string): string {
  const acertos = r.respostas.filter(Boolean).length;
  const partes = [`Bug do Dia #${r.numero}`, `${acertos}/${r.respostas.length}${r.tempoMs ? ` em ${formatarTempo(r.tempoMs)}` : ''}`];
  if (r.ranking?.estado === 'dentro' && r.ranking.posicao) partes.push(`${r.ranking.posicao}º no ranking`);
  if (ehPerguntas(r)) partes.push(achouOBug(r) ? 'achei o bug 🐞' : 'o bug escapou 🫣');
  return [partes.join(' · '), gradeEmojis(r.respostas), '', `${conviteDoResultado(r)} ${url}`, '#BugQuestIA #QA #TestesDeSoftware'].join('\n');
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

export function formatarContagem(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}
