import { diaLocal } from '../jogo/datas';
import type { ResultadoLicao } from './tipos';

/**
 * Resultado de uma lição de reforço, só se ele for do reforço atual (feito depois de `geradoEm`).
 * O id da lição se repete entre um reforço e outro, mas os exercícios mudam.
 */
export function resultadoAtual(r: ResultadoLicao | undefined, geradoEm: string): ResultadoLicao | undefined {
  if (!r) return undefined;
  const atual = r.concluidaEm ? Date.parse(r.concluidaEm) >= Date.parse(geradoEm) : r.ultimaEm >= diaLocal(new Date(geradoEm));
  return atual ? r : undefined;
}
