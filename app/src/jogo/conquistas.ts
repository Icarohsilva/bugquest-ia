import { achouOBug } from './bugDoDia';
import type { Progresso } from '../estado/tipos';

export interface Conquista {
  id: string;
  titulo: string;
  descricao: string;
  emoji: string;
  /** Conquistas que dão um congelamento de ofensiva. */
  daCongelamento?: boolean;
  /** Conquista secreta: some da galeria (vira ???) até ser achada. */
  secreta?: boolean;
  /** Pista que a galeria mostra no lugar de uma conquista secreta ainda não achada. */
  dica?: string;
  checar: (p: Progresso) => boolean;
}

/**
 * Bugs escondidos de propósito no próprio BugQuest. Cada um treina uma técnica
 * de teste: URL inexistente, console do navegador, estresse, valor-limite e
 * entrada maliciosa. Achar um desbloqueia uma conquista secreta.
 */
export const SEGREDOS = ['segredo-url', 'segredo-console', 'segredo-estresse', 'segredo-limite', 'segredo-xss'] as const;
export type IdSegredo = (typeof SEGREDOS)[number];

const achou = (id: IdSegredo) => (p: Progresso) => (p.segredosAchados ?? []).includes(id);

/** Texto com cara de injeção de HTML/script (o jogo sempre mostra como texto, então é inofensivo). */
export function temScript(texto: string): boolean {
  return /<\s*script\b/i.test(texto) || /<[a-z][^>]*\bon[a-z]+\s*=/i.test(texto);
}

const xpTotal = (p: Progresso) => p.xp.reduce((s, e) => s + e.xp, 0);
const achadosCacada = (p: Progresso) => Object.keys(p.cacada?.achados ?? {}).length;
const chefoesVencidos = (p: Progresso) => Object.values(p.chefoes ?? {}).filter((c) => c.vencidoEm).length;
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
  { id: 'bug-do-dia-7', titulo: 'Faro de bug', descricao: 'Achou o bug em 7 Bugs do Dia.', emoji: '🔎', daCongelamento: true, checar: (p) => Object.values(p.bugDoDia ?? {}).filter(achouOBug).length >= 7 },
  { id: 'chefao-1', titulo: 'Derruba-chefão', descricao: 'Venceu o primeiro chefão de ilha.', emoji: '⚔️', checar: (p) => chefoesVencidos(p) >= 1 },
  { id: 'chefao-sem-erros', titulo: 'Sem um arranhão', descricao: 'Venceu um chefão sem errar nenhuma pergunta.', emoji: '🥷', daCongelamento: true, checar: (p) => Object.values(p.chefoes ?? {}).some((c) => c.semErros) },
  { id: 'chefao-9', titulo: 'Terror dos chefões', descricao: 'Venceu 9 chefões de ilha.', emoji: '👑', daCongelamento: true, checar: (p) => chefoesVencidos(p) >= 9 },
  { id: 'chefao-18', titulo: 'Fim de jogo', descricao: 'Venceu os 18 chefões da trilha.', emoji: '🐉', checar: (p) => chefoesVencidos(p) >= 18 },
  { id: 'relampago-10', titulo: 'Reflexo de QA', descricao: 'Fez 10 pontos no modo relâmpago.', emoji: '⚡', checar: (p) => (p.relampago?.recorde ?? 0) >= 10 },
  { id: 'relampago-25', titulo: 'Mais rápido que o bug', descricao: 'Fez 25 pontos no modo relâmpago.', emoji: '🌩️', daCongelamento: true, checar: (p) => (p.relampago?.recorde ?? 0) >= 25 },
  { id: 'duelo-1', titulo: 'Desafio vencido', descricao: 'Venceu um duelo por link no modo relâmpago.', emoji: '⚔️', checar: (p) => (p.relampago?.duelosVencidos ?? 0) >= 1 },
  { id: 'cacada-1', titulo: 'Primeira presa', descricao: 'Achou o primeiro defeito escondido na Loja Bugada.', emoji: '🪲', checar: (p) => achadosCacada(p) >= 1 },
  { id: 'cacada-5', titulo: 'Caçador(a) de bugs', descricao: 'Achou 5 defeitos escondidos na Loja Bugada.', emoji: '🏹', daCongelamento: true, checar: (p) => achadosCacada(p) >= 5 },
  { id: 'cacada-10', titulo: 'Lupa de ouro', descricao: 'Achou 10 defeitos escondidos na Loja Bugada.', emoji: '🥇', checar: (p) => achadosCacada(p) >= 10 },
  { id: 'segredo-url', titulo: 'Explorador(a) de URL', descricao: 'Abriu um endereço que não existe no jogo. Testar URLs inválidas também é teste.', emoji: '🧭', secreta: true, dica: 'Nem todo endereço leva a algum lugar.', checar: achou('segredo-url') },
  { id: 'segredo-console', titulo: 'Olho no console', descricao: 'Achou o recado escondido no console do navegador.', emoji: '🖥️', secreta: true, dica: 'As ferramentas de desenvolvedor do navegador também escondem coisas.', checar: achou('segredo-console') },
  { id: 'segredo-estresse', titulo: 'Teste de estresse', descricao: 'Clicou tanto no Bugo que ele ficou tonto.', emoji: '🌀', secreta: true, dica: 'O que acontece se você repetir a mesma ação muitas vezes seguidas?', checar: achou('segredo-estresse') },
  { id: 'segredo-limite', titulo: 'Caçador(a) de limites', descricao: 'Testou um valor impossível num campo numérico.', emoji: '📏', secreta: true, dica: 'Experimente os extremos de um campo numérico.', checar: achou('segredo-limite') },
  { id: 'segredo-xss', titulo: 'Injeção frustrada', descricao: 'Tentou colocar um script num campo de texto, e o jogo mostrou como texto.', emoji: '🛡️', secreta: true, dica: 'Os campos de texto aguentam código malicioso?', checar: achou('segredo-xss') },
  { id: 'diario', titulo: 'Caderno de bordo', descricao: 'Escreveu 5 anotações no diário de estudos.', emoji: '📓', checar: (p) => p.diario.length >= 5 },
];

/** Retorna as conquistas novas (que ainda não estavam desbloqueadas). */
export function novasConquistas(p: Progresso): Conquista[] {
  return CONQUISTAS.filter((c) => !p.conquistas[c.id] && c.checar(p));
}
