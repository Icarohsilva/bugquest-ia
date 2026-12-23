/**
 * Ligas da semana: quem participa do ranking disputa só com quem está na mesma temporada da trilha.
 * Usado pelo robô do placar (scripts/gerar-placar.ts) e pela Praça. Não precisa de nenhum dado além
 * dos que o Modo comunidade já publica: XP por semana e ilhas concluídas.
 */
import type { Grade } from '../schemas';
import { deDia, diaLocal, diasEntre, semanaISO, somarDias } from './datas';

export interface PessoaNaLiga {
  posicao: number;
  usuario: string;
  apelido: string;
  xp: number;
  alertas: string[];
}
export interface Liga {
  temporada: number;
  titulo: string;
  /** Participantes desta temporada, tenham ou não pontuado na semana. */
  inscritos: number;
  /** Só quem fez XP na semana. */
  pessoas: PessoaNaLiga[];
}
export interface CandidatoALiga {
  usuario: string;
  apelido: string;
  xpPorSemana: Record<string, number>;
  ilhasConcluidas: { ilha: number; data: string }[];
  alertas: string[];
}

/** A segunda-feira em que começa uma semana no formato AAAA-Www. */
export function segundaDaSemana(semana: string): string {
  const [ano, n] = semana.split('-W').map(Number);
  // O dia 4 de janeiro está sempre na semana 1 (ISO 8601).
  const quatro = `${ano}-01-04`;
  return somarDias(quatro, -((deDia(quatro).getDay() + 6) % 7) + 7 * (n - 1));
}

export const semanaAnterior = (semana: string) => semanaISO(deDia(somarDias(segundaDaSemana(semana), -7)));

/** "21 a 27 de dezembro" ou "28 de dezembro a 3 de janeiro". */
export function periodoDaSemana(semana: string): string {
  const inicio = deDia(segundaDaSemana(semana));
  const fim = deDia(somarDias(diaLocal(inicio), 6));
  const mes = (d: Date) => d.toLocaleDateString('pt-BR', { month: 'long' });
  return inicio.getMonth() === fim.getMonth() ? `${inicio.getDate()} a ${fim.getDate()} de ${mes(fim)}` : `${inicio.getDate()} de ${mes(inicio)} a ${fim.getDate()} de ${mes(fim)}`;
}

/** Quanto falta para a semana acabar, contando a partir do dia de hoje em Brasília. */
export function fimDaSemana(semana: string, hoje: string): string {
  const dias = diasEntre(hoje, somarDias(segundaDaSemana(semana), 6));
  if (dias < 0) return 'encerrada';
  return dias === 0 ? 'termina hoje à meia-noite' : dias === 1 ? 'termina amanhã à meia-noite' : `faltam ${dias} dias`;
}

/**
 * A temporada em que a pessoa começou a semana. Concluir uma ilha na quinta não troca
 * a liga no meio da disputa: a mudança vale na segunda seguinte.
 */
export function temporadaNaSemana(ilhas: { ilha: number; data: string }[], semana: string, grade: Grade): number {
  const segunda = segundaDaSemana(semana);
  const ultima = Math.max(0, ...ilhas.filter((i) => i.data.slice(0, 10) < segunda).map((i) => i.ilha));
  return grade.ilhas.find((i) => i.numero === Math.min(18, ultima + 1))!.temporada;
}

export function montarLigas(pessoas: CandidatoALiga[], semana: string, grade: Grade): Liga[] {
  return grade.temporadas.map(({ numero, titulo }) => {
    const daLiga = pessoas.filter((p) => temporadaNaSemana(p.ilhasConcluidas, semana, grade) === numero);
    const ordem = daLiga
      .map((p) => ({ usuario: p.usuario, apelido: p.apelido, xp: p.xpPorSemana[semana] ?? 0, alertas: p.alertas }))
      .filter((p) => p.xp > 0)
      .sort((a, b) => b.xp - a.xp || a.usuario.localeCompare(b.usuario));
    // Empate divide a posição: 1º, 1º, 3º.
    return { temporada: numero, titulo, inscritos: daLiga.length, pessoas: ordem.map((p) => ({ posicao: 1 + ordem.filter((o) => o.xp > p.xp).length, ...p })) };
  });
}

const mesmaPessoa = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export const acharNaLiga = (liga: Liga | undefined, usuario: string) => (usuario ? liga?.pessoas.find((p) => mesmaPessoa(p.usuario, usuario)) : undefined);

/** Onde a pessoa ficaria com este XP, e quanto falta para passar quem está logo acima. */
export function posicaoCom(liga: Liga, usuario: string, xp: number): { posicao: number; falta?: { xp: number; apelido: string } } {
  const acima = liga.pessoas.filter((p) => !mesmaPessoa(p.usuario, usuario) && p.xp > xp);
  const proxima = acima.at(-1);
  return { posicao: acima.length + 1, falta: proxima && { xp: proxima.xp - xp + 1, apelido: proxima.apelido } };
}

export const medalha = (posicao: number) => ['🥇', '🥈', '🥉'][posicao - 1] ?? '';
