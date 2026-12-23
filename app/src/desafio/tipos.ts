import type { IdSistema } from '../jogo/agenda';

export interface BugDoSistema {
  id: string;
  /** Parte da tela onde o bug aparece (id de um `Alvo`). */
  alvo: string;
  /** O que acontece de errado, do jeito que aparece nas opções. */
  frase: string;
  /** Mostrada no fim: o esperado e como achar. */
  explicacao: string;
}

export interface Sistema {
  id: IdSistema;
  titulo: string;
  emoji: string;
  resumo: string;
  /** Como o sistema deveria funcionar. */
  regras: string[];
  /** Sempre 10; a posição na lista é o número usado pela agenda. Não mude a ordem. */
  bugs: BugDoSistema[];
}

/** Bugs ligados (ids). Vazio = o sistema segue todas as regras. */
export type Bugs = ReadonlySet<string>;
export const SEM_BUGS: Bugs = new Set();
