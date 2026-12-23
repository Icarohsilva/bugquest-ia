import type { DesafioSorteado } from '../jogo/agenda';
import { explicar } from './sete-erros/motor';
import { TELAS_DOS_ERROS } from './sete-erros/telas';
import { bugsDoSorteio, SISTEMAS } from './sistemas';

export interface Apresentacao {
  /** Nome do formato. */
  formato: string;
  /** Sistema ou tela do dia; vazio nas perguntas. */
  tema: string;
  emoji: string;
}

/** Como apresentar o desafio sem contar nenhuma resposta. */
export function apresentar(d: DesafioSorteado): Apresentacao {
  if (d.formato === 'perguntas') return { formato: 'Perguntas rápidas', tema: '', emoji: '⚡' };
  const { titulo, emoji } = d.formato === 'sete-erros' ? TELAS_DOS_ERROS[d.tela] : SISTEMAS[d.sistema];
  const formato = { 'sete-erros': '7 erros', 'ache-os-bugs': `Ache os ${d.total} bugs`, 'escreva-o-teste': 'Escreva o teste' }[d.formato];
  return { formato, tema: titulo, emoji };
}

/** "Ache os 3 bugs: Bilheteria do cinema" */
export function nomeDoDesafio(d: DesafioSorteado): string {
  const { formato, tema } = apresentar(d);
  return tema ? `${formato}: ${tema}` : formato;
}

/** As respostas de todos os formatos, menos Perguntas, na ordem da agenda. */
export function respostasDoDesafio(d: DesafioSorteado): { frase: string; explicacao: string }[] {
  if (d.formato === 'perguntas') return [];
  return d.formato === 'sete-erros' ? d.bugs.map((n) => explicar(TELAS_DOS_ERROS[d.tela], n)) : bugsDoSorteio(SISTEMAS[d.sistema], d.bugs);
}
