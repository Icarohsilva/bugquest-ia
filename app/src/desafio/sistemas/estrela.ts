import type { Bugs, Sistema } from '../tipos';

export const estrela: Sistema = {
  id: 'estrela',
  titulo: 'Joguinho Pega-Estrela',
  emoji: '⭐',
  resumo: 'Jogue algumas partidas e veja se o placar segue as regras.',
  regras: [
    '🟦 vale 10 pontos e ⭐ vale 50 pontos.',
    '💣 tira 1 vida e zera a sequência. Os pontos não mudam.',
    'Casa vazia gasta a jogada e zera a sequência, mas não tira vida.',
    'A cada 3 acertos seguidos (🟦 ou ⭐), você ganha 20 pontos de bônus.',
    'São 8 jogadas e 3 vidas. A partida acaba quando as jogadas ou as vidas chegam a 0.',
    'O recorde é a maior pontuação entre as partidas terminadas.',
    'Novo jogo volta pontos e sequência a 0, vidas a 3 e jogadas a 8. O recorde fica.',
  ],
  bugs: [
    { id: 'estrela-valor', alvo: 'pontos', frase: 'A ⭐ não vale 50 pontos', explicacao: 'A ⭐ somava 40 pontos em vez de 50.' },
    { id: 'bomba-pontos', alvo: 'pontos', frase: 'A 💣 também tira pontos', explicacao: 'A 💣 só deveria tirar vida, mas levava 10 pontos junto.' },
    { id: 'bomba-vidas', alvo: 'vidas', frase: 'A 💣 tira 2 vidas de uma vez', explicacao: 'Cada 💣 deveria tirar só 1 vida.' },
    { id: 'vazia-vida', alvo: 'vidas', frase: 'Clicar numa casa vazia tira vida', explicacao: 'Casa vazia só gasta a jogada e zera a sequência.' },
    { id: 'bomba-sequencia', alvo: 'sequencia', frase: 'A 💣 não zera a sequência', explicacao: 'Depois de uma 💣, a sequência deveria voltar a 0.' },
    { id: 'bonus', alvo: 'sequencia', frase: 'O bônus só vem no 4º acerto seguido', explicacao: 'O bônus de 20 pontos deveria sair a cada 3 acertos seguidos.' },
    { id: 'jogadas', alvo: 'jogadas', frase: 'A partida acaba com 1 jogada sobrando', explicacao: 'São 8 jogadas, mas a partida terminava na 7ª.' },
    { id: 'sem-vidas', alvo: 'vidas', frase: 'O jogo continua com 0 vidas', explicacao: 'Com 0 vidas a partida deveria acabar na hora.' },
    { id: 'recorde', alvo: 'recorde', frase: 'O recorde diminui numa partida pior', explicacao: 'O recorde guardava a última pontuação, e não a maior. Só aparece jogando duas partidas.' },
    { id: 'novo-jogo', alvo: 'pontos', frase: 'Novo jogo não zera os pontos', explicacao: 'Novo jogo deveria começar com 0 pontos.' },
  ],
};

export type Casa = 'azul' | 'estrela' | 'bomba' | 'vazia';

export interface EstadoEstrela {
  pontos: number;
  vidas: number;
  sequencia: number;
  jogadas: number;
  recorde: number;
  acabou: boolean;
}

export const ESTRELA_INICIAL: EstadoEstrela = { pontos: 0, vidas: 3, sequencia: 0, jogadas: 8, recorde: 0, acabou: false };

export function jogarCasa(e: EstadoEstrela, casa: Casa, bugs: Bugs): EstadoEstrela {
  if (e.acabou) return e;
  let { pontos, vidas, sequencia } = e;
  if (casa === 'azul' || casa === 'estrela') {
    pontos += casa === 'azul' ? 10 : bugs.has('estrela-valor') ? 40 : 50;
    sequencia += 1;
    if (sequencia % (bugs.has('bonus') ? 4 : 3) === 0) pontos += 20;
  } else if (casa === 'bomba') {
    vidas -= bugs.has('bomba-vidas') ? 2 : 1;
    if (bugs.has('bomba-pontos')) pontos -= 10;
    if (!bugs.has('bomba-sequencia')) sequencia = 0;
  } else {
    if (bugs.has('vazia-vida')) vidas -= 1;
    sequencia = 0;
  }
  vidas = Math.max(0, vidas);
  pontos = Math.max(0, pontos);
  const jogadas = e.jogadas - 1;
  const acabou = jogadas <= (bugs.has('jogadas') ? 1 : 0) || (vidas === 0 && !bugs.has('sem-vidas'));
  const recorde = !acabou ? e.recorde : bugs.has('recorde') ? pontos : Math.max(e.recorde, pontos);
  return { pontos, vidas, sequencia, jogadas, recorde, acabou };
}

export function novoJogoEstrela(e: EstadoEstrela, bugs: Bugs): EstadoEstrela {
  return { ...ESTRELA_INICIAL, recorde: e.recorde, pontos: bugs.has('novo-jogo') ? e.pontos : 0 };
}

/** Tabuleiro 3x3 com 3 azuis, 1 estrela e 2 bombas em lugares sorteados. */
export function sortearCasas(aleatorio: () => number): Casa[] {
  const casas: Casa[] = ['azul', 'azul', 'azul', 'estrela', 'bomba', 'bomba', 'vazia', 'vazia', 'vazia'];
  for (let i = casas.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [casas[i], casas[j]] = [casas[j], casas[i]];
  }
  return casas;
}
