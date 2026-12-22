import type { Progresso } from '../estado/tipos';

export interface Conquista {
  id: string;
  titulo: string;
  descricao: string;
  emoji: string;
  /** Conquistas que dão um congelamento de ofensiva. */
  daCongelamento?: boolean;
  checar: (p: Progresso) => boolean;
}

const xpTotal = (p: Progresso) => p.xp.reduce((s, e) => s + e.xp, 0);
const achadosCacada = (p: Progresso) => Object.keys(p.cacada?.achados ?? {}).length;
const contarMotivo = (p: Progresso, prefixo: string) => p.xp.filter((e) => e.motivo.startsWith(prefixo)).length;

export const CONQUISTAS: Conquista[] = [
  { id: 'primeira-licao', titulo: 'Primeiro bug à vista', descricao: 'Concluiu a primeira lição.', emoji: '🐞', checar: (p) => Object.keys(p.licoes).length >= 1 },
  { id: 'licao-perfeita', titulo: 'Zero defeitos', descricao: 'Fez uma lição sem errar nada.', emoji: '💎', daCongelamento: true, checar: (p) => Object.values(p.licoes).some((l) => l.perfeita) },
  { id: 'ofensiva-3', titulo: 'Aquecendo', descricao: 'Estudou 3 dias seguidos.', emoji: '🔥', checar: (p) => p.ofensiva.recorde >= 3 },
  { id: 'ofensiva-7', titulo: 'Uma semana de foco', descricao: 'Estudou 7 dias seguidos.', emoji: '📅', daCongelamento: true, checar: (p) => p.ofensiva.recorde >= 7 },
  { id: 'ofensiva-30', titulo: 'Hábito de QA', descricao: 'Estudou 30 dias seguidos.', emoji: '🏆', daCongelamento: true, checar: (p) => p.ofensiva.recorde >= 30 },
  { id: 'critico-de-ia', titulo: 'Detetive de IA', descricao: 'Acertou 10 exercícios "Julgue a IA".', emoji: '🕵️', checar: (p) => contarMotivo(p, 'acerto:julgue-a-ia') >= 10 },
  { id: 'revisor', titulo: 'Memória de elefante', descricao: 'Acertou 10 exercícios de revisão.', emoji: '🧠', daCongelamento: true, checar: (p) => contarMotivo(p, 'revisao') >= 10 },
  { id: 'xp-1000', titulo: 'Mil pontos', descricao: 'Chegou a 1.000 XP.', emoji: '⭐', checar: (p) => xpTotal(p) >= 1000 },
  { id: 'primeira-ilha', titulo: 'Desbravador(a)', descricao: 'Foi aprovado(a) na avaliação prática de uma ilha.', emoji: '🏝️', daCongelamento: true, checar: (p) => p.avaliacoes.some((a) => a.aprovado) },
  { id: 'nota-dez', titulo: 'Banca impressionada', descricao: 'Tirou nota 9 ou mais numa avaliação prática.', emoji: '🎓', checar: (p) => p.avaliacoes.some((a) => a.nota >= 9) },
  { id: 'primeiro-certificado', titulo: 'Para o LinkedIn', descricao: 'Recebeu o primeiro certificado.', emoji: '📜', checar: (p) => p.certificados.length >= 1 },
  { id: 'bug-do-dia', titulo: 'Caçador(a) do dia', descricao: 'Jogou o primeiro Bug do Dia.', emoji: '🗓️', checar: (p) => Object.keys(p.bugDoDia ?? {}).length >= 1 },
  { id: 'bug-do-dia-7', titulo: 'Faro de bug', descricao: 'Achou o bug em 7 Bugs do Dia.', emoji: '🔎', daCongelamento: true, checar: (p) => Object.values(p.bugDoDia ?? {}).filter((r) => r.respostas.at(-1)).length >= 7 },
  { id: 'cacada-1', titulo: 'Primeira presa', descricao: 'Achou o primeiro defeito escondido na Loja Bugada.', emoji: '🪲', checar: (p) => achadosCacada(p) >= 1 },
  { id: 'cacada-5', titulo: 'Caçador(a) de bugs', descricao: 'Achou 5 defeitos escondidos na Loja Bugada.', emoji: '🏹', daCongelamento: true, checar: (p) => achadosCacada(p) >= 5 },
  { id: 'cacada-10', titulo: 'Lupa de ouro', descricao: 'Achou 10 defeitos escondidos na Loja Bugada.', emoji: '🥇', checar: (p) => achadosCacada(p) >= 10 },
  { id: 'diario', titulo: 'Caderno de bordo', descricao: 'Escreveu 5 anotações no diário de estudos.', emoji: '📓', checar: (p) => p.diario.length >= 5 },
];

/** Retorna as conquistas novas (que ainda não estavam desbloqueadas). */
export function novasConquistas(p: Progresso): Conquista[] {
  return CONQUISTAS.filter((c) => !p.conquistas[c.id] && c.checar(p));
}
