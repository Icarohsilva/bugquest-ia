/**
 * Chefão da ilha: uma batalha com os exercícios das lições, depois que todas foram feitas.
 * É opcional: não gasta vidas e não trava a avaliação prática.
 */
import type { ItemRevisao } from '../estado/tipos';
import type { ConteudoIlha, Exercicio } from '../schemas';
import { embaralhar } from './aleatorio';
import { XP } from './niveis';

export const VIDA_CHEFAO = 10;
export const ESCUDOS = 3;
/** A partir deste acerto seguido, o golpe vale 2. */
export const SEQUENCIA_CRITICA = 3;
/** O bastante para qualquer batalha: a mais longa tem 10 perguntas. */
export const PERGUNTAS_DA_BATALHA = 10;

export interface Batalha {
  vida: number;
  escudos: number;
  /** Acertos seguidos. */
  sequencia: number;
  acertos: number;
  erros: number;
}

export const batalhaInicial = (): Batalha => ({ vida: VIDA_CHEFAO, escudos: ESCUDOS, sequencia: 0, acertos: 0, erros: 0 });

export function golpear(b: Batalha, acertou: boolean): Batalha {
  if (situacao(b) !== 'lutando') return b;
  if (!acertou) return { ...b, escudos: b.escudos - 1, sequencia: 0, erros: b.erros + 1 };
  const sequencia = b.sequencia + 1;
  return { ...b, sequencia, acertos: b.acertos + 1, vida: Math.max(0, b.vida - (sequencia >= SEQUENCIA_CRITICA ? 2 : 1)) };
}

export const situacao = (b: Batalha): 'lutando' | 'venceu' | 'perdeu' => (b.vida === 0 ? 'venceu' : b.escudos === 0 ? 'perdeu' : 'lutando');

export interface PerguntaDoChefao {
  licao: string;
  exercicio: Exercicio;
}

/**
 * Passa por todas as lições antes de repetir alguma. Dentro de cada lição, vem primeiro
 * o que a pessoa ainda erra (está na revisão). "Melhore o prompt" fica de fora: a correção
 * dele depende de IA para ser justa.
 */
export function perguntasDoChefao(conteudo: ConteudoIlha, revisao: ItemRevisao[], semente: string, quantas = PERGUNTAS_DA_BATALHA): PerguntaDoChefao[] {
  const errados = new Set(revisao.filter((r) => r.ilha === conteudo.ilha).map((r) => `${r.licao}:${r.exercicio}`));
  const filas = embaralhar(conteudo.licoes, semente).map((l) => {
    const itens = embaralhar(l.exercicios.filter((e) => e.tipo !== 'melhore-o-prompt'), `${semente}:${l.id}`).map((exercicio) => ({ licao: l.id, exercicio }));
    const errou = (p: PerguntaDoChefao) => errados.has(`${p.licao}:${p.exercicio.id}`);
    return [...itens.filter(errou), ...itens.filter((p) => !errou(p))];
  });
  const saida: PerguntaDoChefao[] = [];
  for (let volta = 0; saida.length < quantas && filas.some((f) => volta < f.length); volta++) {
    for (const fila of filas) if (fila[volta] && saida.length < quantas) saida.push(fila[volta]);
  }
  return saida;
}

export interface ResultadoChefao {
  /** Batalhas terminadas, ganhas ou perdidas. */
  tentativas: number;
  /** Dia (AAAA-MM-DD) da primeira vitória. */
  vencidoEm?: string;
  /** Já venceu alguma vez sem errar nada. */
  semErros?: boolean;
}

/** XP de uma vitória. O bônus sem erros vale uma vez, mesmo que a primeira vitória tenha tido erros. */
export function xpDoChefao(anterior: ResultadoChefao | undefined, semErros: boolean): number {
  return (anterior?.vencidoEm ? XP.chefaoDeNovo : XP.chefaoVencido) + (semErros && !anterior?.semErros ? XP.chefaoSemErros : 0);
}

export interface Chefao {
  nome: string;
  /** O que ele diz antes da batalha. */
  fala: string;
  derrota: string;
  cor: string;
  olhos: 1 | 2 | 3;
  topo: 'chifres' | 'antenas' | 'coroa' | 'espinhos';
}

/** Um vilão por ilha: cada um é um problema clássico do tema. */
export const CHEFOES: Record<number, Chefao> = {
  1: { nome: 'Dom Funciona', fala: 'Na minha máquina funciona. Para que testar?', derrota: 'Tá bom, tá bom… vou testar em outra máquina.', cor: '#b45309', olhos: 2, topo: 'coroa' },
  2: { nome: 'Alucinácio', fala: 'Eu invento com tanta confiança que ninguém confere.', derrota: 'Você… pediu a fonte?!', cor: '#a21caf', olhos: 3, topo: 'antenas' },
  3: { nome: 'Lady Vagueza', fala: 'O sistema deve ser rápido e fácil. Está claro, não está?', derrota: 'Critério de aceite? Aí você me pegou.', cor: '#0e7490', olhos: 1, topo: 'coroa' },
  4: { nome: 'Caminho Feliz', fala: 'Siga só o caminho feliz e finja que não me viu.', derrota: 'Ninguém nunca tinha saído do roteiro…', cor: '#15803d', olhos: 2, topo: 'antenas' },
  5: { nome: 'Barão Não-Reproduz', fala: 'Aconteceu uma vez, não sei onde. Boa sorte!', derrota: 'Passos, ambiente e evidência. Acabou para mim.', cor: '#be123c', olhos: 1, topo: 'chifres' },
  6: { nome: 'Pipelina Quebrada', fala: 'Build vermelho? Todo mundo já se acostumou.', derrota: 'Tudo verde? Que horror!', cor: '#c2410c', olhos: 3, topo: 'espinhos' },
  7: { nome: 'Mutante Sobrevivente', fala: 'Mudei o seu código e nenhum teste percebeu.', derrota: 'Uma asserção de verdade! Meu ponto fraco!', cor: '#4d7c0f', olhos: 3, topo: 'chifres' },
  8: { nome: 'Flakynho', fala: 'Passo agora, falho depois. Vai confiar em mim?', derrota: 'Sem espera fixa eu não sou ninguém.', cor: '#0369a1', olhos: 2, topo: 'antenas' },
  9: { nome: 'Conde Quinhentos', fala: 'Erro 500. E não vou contar o motivo.', derrota: 'Meu contrato foi quebrado… por você.', cor: '#4338ca', olhos: 1, topo: 'coroa' },
  10: { nome: 'Registro Órfão', fala: 'Apagaram meu registro pai. Eu continuo aqui.', derrota: 'Integridade referencial… minha velha inimiga.', cor: '#475569', olhos: 2, topo: 'chifres' },
  11: { nome: 'Fragmentossauro', fala: 'Funciona no seu celular. E em todos os outros?', derrota: 'Você testou em aparelhos diferentes?!', cor: '#047857', olhos: 1, topo: 'espinhos' },
  12: { nome: 'Barreirão', fala: 'Teclado? Leitor de tela? Aqui só passa quem usa mouse.', derrota: 'As portas se abriram para todo mundo.', cor: '#7e22ce', olhos: 2, topo: 'espinhos' },
  13: { nome: 'Tool Fantasma', fala: 'Minha descrição promete uma coisa. Eu faço outra.', derrota: 'Leram o meu schema inteiro…', cor: '#334155', olhos: 3, topo: 'antenas' },
  14: { nome: 'Oráculo Incerto', fala: 'A mesma pergunta, três respostas. Qual é a certa?', derrota: 'Um dataset de referência. Isso eu não previ.', cor: '#6d28d9', olhos: 1, topo: 'antenas' },
  15: { nome: 'Gargalão', fala: 'Com dez pessoas eu voo. Agora chame dez mil.', derrota: 'Meu p95 não aguentou você.', cor: '#b91c1c', olhos: 2, topo: 'chifres' },
  16: { nome: 'Dona Injeção', fala: 'Um campo sem validação é um convite.', derrota: 'Entrada validada. Fui barrada na porta.', cor: '#9f1239', olhos: 3, topo: 'coroa' },
  17: { nome: 'Massa Podre', fala: 'Dados reais no ambiente de teste. Quem vai reparar?', derrota: 'Tudo mascarado… não me sobrou nada.', cor: '#a16207', olhos: 3, topo: 'espinhos' },
  18: { nome: 'Métrica Vaidosa', fala: '100% de cobertura! Só não pergunte do quê.', derrota: 'Alguém olhou para o risco em vez do número.', cor: '#be185d', olhos: 2, topo: 'coroa' },
};
