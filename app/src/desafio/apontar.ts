import { embaralhar } from '../jogo/aleatorio';
import type { BugDoSistema, Sistema } from './tipos';

export type Apontado = { tipo: 'sem-bug' } | { tipo: 'ja-achado' } | { tipo: 'escolher'; opcoes: BugDoSistema[] };

/**
 * O que acontece ao apontar uma parte da tela. Se há bug ali, a pessoa ainda precisa
 * dizer qual é, entre 3 frases: as falsas são bugs do mesmo sistema que hoje estão desligados.
 */
export function apontar(sistema: Sistema, doDia: BugDoSistema[], achados: ReadonlySet<string>, alvo: string, semente: string): Apontado {
  const daqui = doDia.filter((b) => b.alvo === alvo);
  if (!daqui.length) return { tipo: 'sem-bug' };
  const faltam = daqui.filter((b) => !achados.has(b.id));
  if (!faltam.length) return { tipo: 'ja-achado' };
  const desligados = embaralhar(
    sistema.bugs.filter((b) => !doDia.includes(b)),
    `${semente}:${alvo}`,
  ).sort((a, b) => Number(b.alvo === alvo) - Number(a.alvo === alvo));
  const falsas = desligados.slice(0, Math.max(1, 3 - faltam.length));
  return { tipo: 'escolher', opcoes: embaralhar([...faltam, ...falsas], `${semente}:${alvo}:ordem`) };
}
