/** O que o servidor confere antes de pôr alguém no ranking. Sem banco e sem rede, para dar para testar. */
import { desafioDoDia, DURACAO_MAXIMA_MS, PENALIDADE_MS } from './agenda.ts';

/** Menos que isto por acerto não é uma pessoa jogando. */
const MINIMO_POR_ACERTO_MS = { perguntas: 2_000, 'ache-os-bugs': 3_000, 'sete-erros': 1_000, 'escreva-o-teste': 5_000 } as const;
const ERROS_MAXIMO = 100;

export interface FimDePartida {
  /** Números dos bugs ou das diferenças que a pessoa achou (todos os formatos, menos Perguntas). */
  achados?: unknown;
  /** Quantidade de respostas certas (Perguntas). */
  acertos?: unknown;
  erros?: unknown;
}

export type Conferencia = { ok: true; acertos: number; total: number; erros: number; tempoMs: number } | { ok: false; erro: 'invalido' | 'tempo-esgotado' | 'rapido-demais' };

const inteiroEntre = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

export function conferirFim(dia: string, duracaoMs: number, fim: FimDePartida): Conferencia {
  const desafio = desafioDoDia(dia);
  const erros = fim.erros ?? 0;
  if (!inteiroEntre(erros, 0, ERROS_MAXIMO)) return { ok: false, erro: 'invalido' };

  let acertos: number;
  if (desafio.formato !== 'perguntas') {
    const { achados } = fim;
    if (!Array.isArray(achados) || achados.length > desafio.total || new Set(achados).size !== achados.length) return { ok: false, erro: 'invalido' };
    if (!achados.every((n) => desafio.bugs.includes(n as number))) return { ok: false, erro: 'invalido' };
    acertos = achados.length;
  } else {
    if (!inteiroEntre(fim.acertos, 0, desafio.total)) return { ok: false, erro: 'invalido' };
    acertos = fim.acertos;
  }

  if (duracaoMs > DURACAO_MAXIMA_MS) return { ok: false, erro: 'tempo-esgotado' };
  if (duracaoMs < acertos * MINIMO_POR_ACERTO_MS[desafio.formato]) return { ok: false, erro: 'rapido-demais' };
  return { ok: true, acertos, total: desafio.total, erros, tempoMs: Math.max(1, Math.round(duracaoMs + erros * PENALIDADE_MS)) };
}
