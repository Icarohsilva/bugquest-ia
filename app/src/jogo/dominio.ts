import type { Grade } from '../schemas';
import type { Progresso } from '../estado/tipos';

export const JANELA_TOPICO = 20;
export const MINIMO_TENTATIVAS = 3;

export function registrarTentativa(topicos: Progresso['topicos'], topico: string, acertou: boolean): Progresso['topicos'] {
  const atual = topicos[topico]?.tentativas ?? [];
  return { ...topicos, [topico]: { tentativas: [...atual, acertou ? 1 : 0].slice(-JANELA_TOPICO) } };
}

/**
 * Domínio de um tópico (0–100): média ponderada das últimas tentativas, em que
 * as mais recentes pesam mais. Itens pendentes de revisão reduzem um pouco.
 */
export function dominioTopico(p: Pick<Progresso, 'topicos' | 'revisao'>, topico: string, idsDoTopico?: Set<string>): number | null {
  const t = p.topicos[topico]?.tentativas ?? [];
  if (t.length < MINIMO_TENTATIVAS) return null;
  let soma = 0;
  let pesos = 0;
  t.forEach((v, i) => {
    const peso = 1 + i / t.length;
    soma += v * peso;
    pesos += peso;
  });
  let pct = (soma / pesos) * 100;
  if (idsDoTopico) {
    const pend = p.revisao.filter((r) => idsDoTopico.has(r.exercicio) && r.caixa === 0).length;
    pct -= pend * 5;
  }
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export interface LinhaDominio {
  ilha: number;
  topico: string;
  titulo: string;
  pct: number | null;
}

export function mapaDeDominio(p: Pick<Progresso, 'topicos' | 'revisao'>, grade: Grade, ilhas: number[]): LinhaDominio[] {
  return grade.ilhas
    .filter((i) => ilhas.includes(i.numero))
    .flatMap((i) => i.topicosObrigatorios.map((t) => ({ ilha: i.numero, topico: t.id, titulo: t.titulo, pct: dominioTopico(p, t.id) })));
}

export const topicosFracos = (linhas: LinhaDominio[], limite = 60) =>
  linhas.filter((l) => l.pct !== null && l.pct < limite).sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0));
