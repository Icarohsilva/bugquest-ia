import type { Bugs, Sistema } from '../tipos';

export const robo: Sistema = {
  id: 'robo',
  titulo: 'Joguinho do robô',
  emoji: '🤖',
  resumo: 'Ande pelo tabuleiro, pegue os diamantes e force os limites.',
  regras: [
    'Cada passo gasta 1 de energia e soma 1 no contador de passos.',
    'O robô não atravessa paredes 🧱 nem sai do tabuleiro. Bater não gasta energia nem conta passo.',
    '🔋 dá 5 de energia e some. A energia nunca passa de 10.',
    '💎 conta 1 e some.',
    'A porta 🚪 só abre com os 3 💎.',
    'Com energia 0, o robô para.',
    'Recomeçar volta tudo ao início, com energia 10.',
  ],
  bugs: [
    { id: 'parede', alvo: 'tabuleiro', frase: 'O robô atravessa as paredes 🧱', explicacao: 'Andar contra uma 🧱 deveria deixar o robô parado.' },
    { id: 'borda', alvo: 'tabuleiro', frase: 'O robô sai por um lado e aparece no outro', explicacao: 'Na borda esquerda ou direita, o robô deveria ficar parado.' },
    { id: 'bater', alvo: 'energia', frase: 'Bater na borda ou na parede gasta energia', explicacao: 'Só um passo de verdade gasta energia.' },
    { id: 'bateria-valor', alvo: 'energia', frase: 'A 🔋 dá menos de 5 de energia', explicacao: 'A 🔋 dava 3 de energia em vez de 5.' },
    { id: 'bateria-fica', alvo: 'tabuleiro', frase: 'A 🔋 não some depois de usada', explicacao: 'Cada 🔋 só vale uma vez. Passar por ela de novo dava energia sem fim.' },
    { id: 'energia-maxima', alvo: 'energia', frase: 'A energia passa de 10', explicacao: 'O máximo é 10. Pegar a 🔋 com energia alta passava do limite.' },
    { id: 'porta', alvo: 'porta', frase: 'A porta abre antes dos 3 💎', explicacao: 'A porta abria com 2 💎.' },
    { id: 'recomecar', alvo: 'energia', frase: 'Recomeçar não devolve a energia', explicacao: 'Recomeçar deveria voltar a energia para 10.' },
    { id: 'passos', alvo: 'passos', frase: 'Passos para cima e para baixo não são contados', explicacao: 'O contador só somava passos para os lados.' },
    { id: 'sem-energia', alvo: 'energia', frase: 'O robô continua andando com energia 0', explicacao: 'Sem energia, o robô deveria parar.' },
  ],
};

export const LADO_ROBO = 5;
/** Tabuleiro lido como texto: # parede, b bateria, d diamante, P porta. O robô começa em cima, à esquerda. */
export const MAPA_ROBO = ['.b.#d', '.#...', '..d#.', '.#..b', 'd.b.P'];

export type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita';
const PASSO: Record<Direcao, [number, number]> = { cima: [-1, 0], baixo: [1, 0], esquerda: [0, -1], direita: [0, 1] };

export interface EstadoRobo {
  linha: number;
  coluna: number;
  energia: number;
  passos: number;
  /** Casas ("linha,coluna") de onde a peça já foi tirada. */
  pegos: string[];
  diamantes: number;
}

export const ROBO_INICIAL: EstadoRobo = { linha: 0, coluna: 0, energia: 10, passos: 0, pegos: [], diamantes: 0 };

export const pecaEm = (e: EstadoRobo, linha: number, coluna: number): string => (e.pegos.includes(`${linha},${coluna}`) ? '.' : MAPA_ROBO[linha][coluna]);

export const portaAberta = (e: EstadoRobo, bugs: Bugs): boolean => e.diamantes >= (bugs.has('porta') ? 2 : 3);

export function moverRobo(e: EstadoRobo, direcao: Direcao, bugs: Bugs): EstadoRobo {
  if (e.energia <= 0 && !bugs.has('sem-energia')) return e;
  const [dl, dc] = PASSO[direcao];
  const linha = e.linha + dl;
  let coluna = e.coluna + dc;
  if (bugs.has('borda')) coluna = (coluna + LADO_ROBO) % LADO_ROBO;
  const fora = linha < 0 || linha >= LADO_ROBO || coluna < 0 || coluna >= LADO_ROBO;
  const parede = !fora && MAPA_ROBO[linha][coluna] === '#' && !bugs.has('parede');
  if (fora || parede) return bugs.has('bater') ? { ...e, energia: Math.max(0, e.energia - 1) } : e;

  const peca = pecaEm(e, linha, coluna);
  let energia = Math.max(0, e.energia - 1);
  let { pegos, diamantes } = e;
  if (peca === 'b') {
    energia += bugs.has('bateria-valor') ? 3 : 5;
    if (!bugs.has('energia-maxima')) energia = Math.min(10, energia);
    if (!bugs.has('bateria-fica')) pegos = [...pegos, `${linha},${coluna}`];
  } else if (peca === 'd') {
    diamantes += 1;
    pegos = [...pegos, `${linha},${coluna}`];
  }
  const vertical = dl !== 0;
  return { linha, coluna, energia, passos: e.passos + (vertical && bugs.has('passos') ? 0 : 1), pegos, diamantes };
}

export function recomecarRobo(e: EstadoRobo, bugs: Bugs): EstadoRobo {
  return { ...ROBO_INICIAL, energia: bugs.has('recomecar') ? e.energia : 10 };
}
