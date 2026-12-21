/**
 * Estimativa de custo em tokens: mostrada ANTES de cada geração.
 * Preços em US$ por milhão de tokens, conforme a tabela pública da Anthropic
 * (conferida em 21/12/2026). Para outros provedores o jogo não inventa preço:
 * a estimativa aparece só em tokens.
 */
import type { GastoTokens, IdProvedor } from '../estado/tipos';

export const PRECOS_USD_POR_MTOK: Record<string, { entrada: number; saida: number }> = {
  'claude-fable-5-2': { entrada: 8, saida: 40 },
  'claude-opus-5-5': { entrada: 4, saida: 20 },
  'claude-opus-5': { entrada: 5, saida: 25 },
  'claude-sonnet-5-5': { entrada: 2, saida: 10 },
  'claude-sonnet-5': { entrada: 2, saida: 10 },
  'claude-haiku-5-5': { entrada: 0.1, saida: 0.5 },
};

export const MODELOS_ANTHROPIC = [
  { id: 'claude-opus-5-5', nome: 'Claude Opus 5.5 (padrão, mais capaz)' },
  { id: 'claude-sonnet-5-5', nome: 'Claude Sonnet 5.5 (equilibrado)' },
  { id: 'claude-haiku-5-5', nome: 'Claude Haiku 5.5 (mais barato)' },
];

/** Aproximação: ~3,5 caracteres por token em português. */
export const estimarTokens = (texto: string) => Math.ceil(texto.length / 3.5);

export function custoUSD(provedor: IdProvedor, modelo: string, entrada: number, saida: number): number | null {
  if (provedor === 'ollama') return 0;
  const p = provedor === 'anthropic' ? PRECOS_USD_POR_MTOK[modelo] : undefined;
  if (!p) return null;
  return (entrada * p.entrada + saida * p.saida) / 1_000_000;
}

export interface Estimativa {
  tokensEntrada: number;
  tokensSaida: number;
  usd: number | null;
  brl: number | null;
}

export function estimar(provedor: IdProvedor, modelo: string, textoEntrada: string, saidaEsperada: number, cotacao: number): Estimativa {
  const tokensEntrada = estimarTokens(textoEntrada);
  const usd = custoUSD(provedor, modelo, tokensEntrada, saidaEsperada);
  return { tokensEntrada, tokensSaida: saidaEsperada, usd, brl: usd === null ? null : usd * cotacao };
}

export function totalDoMes(gastos: GastoTokens[], mes: string): number {
  return gastos.filter((g) => g.data.startsWith(mes)).reduce((s, g) => s + g.custoUSD, 0);
}

export const formatarBRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatarUSD = (v: number) => `US$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
