import type { ItemRevisao } from '../estado/tipos';
import { somarDias } from './datas';

/** Intervalos da revisão espaçada (caixas de Leitner), em dias. */
export const INTERVALOS = [1, 3, 7, 16, 35];

const chave = (i: Pick<ItemRevisao, 'ilha' | 'licao' | 'exercicio'>) => `${i.ilha}:${i.licao}:${i.exercicio}`;

export function agendarErro(fila: ItemRevisao[], item: Pick<ItemRevisao, 'ilha' | 'licao' | 'exercicio'>, hoje: string): ItemRevisao[] {
  const resto = fila.filter((i) => chave(i) !== chave(item));
  return [...resto, { ...item, caixa: 0, proximaEm: hoje }];
}

export function responderRevisao(fila: ItemRevisao[], item: ItemRevisao, acertou: boolean, hoje: string): ItemRevisao[] {
  const resto = fila.filter((i) => chave(i) !== chave(item));
  if (!acertou) return [...resto, { ...item, caixa: 0, proximaEm: somarDias(hoje, 1) }];
  const caixa = item.caixa + 1;
  if (caixa >= INTERVALOS.length) return resto; // dominado: sai da fila
  return [...resto, { ...item, caixa, proximaEm: somarDias(hoje, INTERVALOS[caixa]) }];
}

export function pendentes(fila: ItemRevisao[], hoje: string, limite = 10): ItemRevisao[] {
  return fila
    .filter((i) => i.proximaEm <= hoje)
    .sort((a, b) => a.proximaEm.localeCompare(b.proximaEm) || a.caixa - b.caixa)
    .slice(0, limite);
}
