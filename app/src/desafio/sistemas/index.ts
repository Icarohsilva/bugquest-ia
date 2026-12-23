import type { IdSistema } from '../../jogo/agenda';
import type { Bugs, BugDoSistema, Sistema } from '../tipos';
import { cadastro } from './cadastro';
import { cafeteria } from './cafeteria';
import { caixa } from './caixa';
import { cinema } from './cinema';
import { estrela } from './estrela';
import { robo } from './robo';

export const SISTEMAS: Record<IdSistema, Sistema> = { cafeteria, cadastro, estrela, caixa, robo, cinema };

/** Bugs sorteados pela agenda (que só conhece os números). */
export const bugsDoSorteio = (sistema: Sistema, numeros: number[]): BugDoSistema[] => numeros.map((n) => sistema.bugs[n]);

export const conjunto = (bugs: BugDoSistema[]): Bugs => new Set(bugs.map((b) => b.id));
