/**
 * Duelo por link: quem joga uma partida relâmpago manda um link com a semente do sorteio e o
 * momento de cada resposta. Quem abre joga com as mesmas perguntas. Não passa por servidor:
 * tudo vai no próprio link, depois do "#", que o navegador não envia a ninguém.
 */
import type { ConteudoIlha } from '../schemas';
import { hashTexto } from './aleatorio';
import { conferirApelido } from './apelido';
import { afirmacoesDisponiveis, iniciarRelampago, responderRelampago, type Afirmacao, type Relampago } from './relampago';

export interface Duelo {
  semente: number;
  /** Muda quando o conteúdo das perguntas muda. */
  versao: string;
  apelido: string;
  /** Uma resposta a cada 2 letras (veja codificarLances). */
  lances: string;
}

export const APELIDO_PADRAO = 'Alguém';
const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Duelos guardados no progresso, para a pessoa não jogar duas vezes com as mesmas perguntas. */
const MAXIMO_GUARDADO = 30;

/** Todo mundo que duela recebe as mesmas perguntas: as das Ilhas 1 a 5. */
export const afirmacoesDoDuelo = (ilhas: Record<number, ConteudoIlha>): Afirmacao[] => afirmacoesDisponiveis(ilhas, {});

export const versaoDasPerguntas = (a: Afirmacao[]): string => hashTexto(a.map((x) => `${x.exercicio.id}:${x.exercicio.resposta}:${x.exercicio.afirmacao}`).join('|')).toString(36);

export const chaveDoDuelo = (semente: number): string => semente.toString(36);

/** Cada resposta vira 2 letras: o tempo desde a anterior, em décimos de segundo, e se acertou. */
export function codificarLances(j: Pick<Relampago, 'respostas' | 'decimos'>): string {
  return j.respostas
    .map((acertou, i) => {
      const n = (j.decimos[i] - (j.decimos[i - 1] ?? 0)) * 2 + Number(acertou);
      return ALFABETO[n >> 6] + ALFABETO[n & 63];
    })
    .join('');
}

/** Joga de novo a partida gravada, até o instante pedido. Devolve null se ela não for possível. */
export function refazerPartida(lances: string, ateMs = Infinity): Relampago | null {
  if (lances.length % 2) return null;
  let j = iniciarRelampago(0);
  let decimos = 0;
  for (let i = 0; i < lances.length; i += 2) {
    const n = ALFABETO.indexOf(lances[i]) * 64 + ALFABETO.indexOf(lances[i + 1]);
    decimos += n >> 1;
    if (decimos * 100 > ateMs) break;
    const depois = responderRelampago(j, n % 2 === 1, decimos * 100);
    if (depois === j) return null;
    j = depois;
  }
  return j;
}

/** Vazio se o apelido não servir. Vale na ida e na volta: o link pode ter sido montado à mão. */
const limparApelido = (texto: string) => {
  const r = conferirApelido(texto);
  return r.ok ? r.apelido : '';
};

const paraBase64 = (texto: string) => btoa(String.fromCharCode(...new TextEncoder().encode(texto))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deBase64 = (texto: string) => new TextDecoder().decode(Uint8Array.from(atob(texto.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
/** Pega link cortado no meio ou com letra trocada. Termina em letra ou número, para os apps não cortarem o fim do link. */
const conferencia = (texto: string) => hashTexto(texto).toString(36).padStart(4, '0').slice(-4);

export function codificarDuelo(d: Duelo): string {
  const corpo = ['1', chaveDoDuelo(d.semente), d.versao, d.lances, paraBase64(limparApelido(d.apelido))].join('.');
  return `${corpo}.${conferencia(corpo)}`;
}

export function decodificarDuelo(codigo: string): Duelo | null {
  const partes = /^(1\.([a-z0-9]{1,9})\.([a-z0-9]{1,7})\.([\w-]{0,400})\.([\w-]{0,120}))\.([a-z0-9]{4})$/.exec(codigo);
  if (!partes || conferencia(partes[1]) !== partes[6] || !refazerPartida(partes[4])) return null;
  try {
    return { semente: parseInt(partes[2], 36), versao: partes[3], lances: partes[4], apelido: limparApelido(deBase64(partes[5])) || APELIDO_PADRAO };
  } catch {
    return null;
  }
}

/** Guarda a partida e esquece as mais antigas (a semente é a hora em que o duelo nasceu). */
export function guardarDuelo(duelos: Record<string, string> | undefined, chave: string, lances: string): Record<string, string> {
  const todos = Object.entries({ ...duelos, [chave]: lances }).sort(([a], [b]) => parseInt(a, 36) - parseInt(b, 36));
  return Object.fromEntries(todos.slice(-MAXIMO_GUARDADO));
}

export function textoDuelo(eu: Pick<Relampago, 'pontos' | 'respostas'>, url: string, contra?: { apelido: string; pontos: number }): string {
  const pontos = `${eu.pontos} ${eu.pontos === 1 ? 'ponto' : 'pontos'}`;
  const acertos = eu.respostas.filter(Boolean).length;
  return [
    contra ? `⚔️ Duelo no BugQuest.IA: eu ${eu.pontos} × ${contra.pontos} ${contra.apelido}` : `⚔️ Desafio no BugQuest.IA: fiz ${pontos} em 60 segundos`,
    `✅ ${acertos} ❌ ${eu.respostas.length - acertos}`,
    '',
    `Verdadeiro ou falso sobre testes de software, com as mesmas perguntas para você. Passa de ${pontos}? ${url}`,
    '#BugQuestIA #QA #TestesDeSoftware',
  ].join('\n');
}
