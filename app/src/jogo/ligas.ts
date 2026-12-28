/**
 * Ligas da semana: quem escolhe participar disputa só com quem está na mesma temporada da trilha.
 * A classificação vem do servidor (supabase/functions/ligas); aqui ficam as contas do jogo.
 */
import type { Grade } from '../schemas';
import { deDia, diasEntre, somarDias } from './datas';
import { XP_MAX_SEMANA } from '../../../supabase/functions/ligas/regras.ts';

export { segundaDe, semanaAntes, semanaAtual, XP_MAX_SEMANA } from '../../../supabase/functions/ligas/regras.ts';

/** Participação nas ligas. O código é sorteado aqui e permite apagar os dados quando quiser. */
export interface MinhaLiga {
  codigo: string;
  apelido: string;
  /** Último XP que o servidor confirmou. */
  enviado?: { semana: string; xp: number };
}

export interface PessoaNaLiga {
  posicao: number;
  apelido: string;
  xp: number;
  voce: boolean;
}
export interface Liga {
  temporada: number;
  /** Quantas pessoas pontuaram na semana. */
  pessoas: number;
  /** As primeiras da liga e, se estiver mais abaixo, a sua linha. */
  lista: PessoaNaLiga[];
}
export interface VisaoDasLigas {
  /** A segunda-feira da semana, AAAA-MM-DD. */
  semana: string;
  ligas: Liga[];
  passada: { semana: string; ligas: Liga[] };
  voce: { temporada: number; posicao: number; xp: number; proxima: { apelido: string; xp: number } | null } | null;
  /** O mantenedor escondeu este apelido. */
  escondida: boolean;
}

/** "21 a 27 de dezembro" ou "28 de dezembro a 3 de janeiro". */
export function periodoDaSemana(semana: string): string {
  const inicio = deDia(semana);
  const fim = deDia(somarDias(semana, 6));
  const mes = (d: Date) => d.toLocaleDateString('pt-BR', { month: 'long' });
  return inicio.getMonth() === fim.getMonth() ? `${inicio.getDate()} a ${fim.getDate()} de ${mes(fim)}` : `${inicio.getDate()} de ${mes(inicio)} a ${fim.getDate()} de ${mes(fim)}`;
}

/** Quanto falta para a semana acabar, contando a partir do dia de hoje em Brasília. */
export function fimDaSemana(semana: string, hoje: string): string {
  const dias = diasEntre(hoje, somarDias(semana, 6));
  if (dias < 0) return 'encerrada';
  return dias === 0 ? 'termina hoje à meia-noite' : dias === 1 ? 'termina amanhã à meia-noite' : `faltam ${dias} dias`;
}

/**
 * A temporada em que a pessoa começou a semana. Concluir uma ilha na quinta não troca
 * a liga no meio da disputa: a mudança vale na segunda seguinte.
 */
export function temporadaNaSemana(ilhas: { ilha: number; data: string }[], semana: string, grade: Grade): number {
  const ultima = Math.max(0, ...ilhas.filter((i) => i.data.slice(0, 10) < semana).map((i) => i.ilha));
  return grade.ilhas.find((i) => i.numero === Math.min(18, ultima + 1))!.temporada;
}

export function xpNaSemana(xp: { data: string; xp: number }[], semana: string): number {
  const fim = somarDias(semana, 6);
  return Math.min(XP_MAX_SEMANA, xp.reduce((t, e) => (e.data >= semana && e.data <= fim ? t + e.xp : t), 0));
}

export const medalha = (posicao: number) => ['🥇', '🥈', '🥉'][posicao - 1] ?? '';
