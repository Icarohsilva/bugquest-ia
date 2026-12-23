import { describe, expect, it } from 'vitest';
import { DIFERENCAS_POR_TELA, TELAS_SETE_ERROS } from '../../jogo/agenda';
import { alvosDe, descrever, explicar, telaComErros } from './motor';
import { TELAS_DOS_ERROS } from './telas';
import type { Parte } from './tipos';

/** Os pedaços que mudaram de conteúdo ou de lugar: o que uma pessoa atenta consegue ver. */
function diferentes(antes: Parte[][], depois: Parte[][]): string[] {
  const mapa = new Map(antes.flat().map((p) => [p.id, descrever(p)]));
  const ids = new Set(depois.flat().flatMap((p) => (mapa.get(p.id) === descrever(p) ? [] : [p.id])));
  const comuns = (f: Parte[][]) => f.flat().filter((p) => mapa.has(p.id)).map((p) => p.id);
  const [x, y] = [comuns(antes), comuns(depois)];
  expect(x.length).toBe(y.length);
  x.forEach((id, i) => id !== y[i] && ids.add(id));
  return [...ids].sort();
}

describe.each(TELAS_SETE_ERROS)('7 erros: %s', (id) => {
  const tela = TELAS_DOS_ERROS[id];
  const todas = tela.diferencas.map((_, i) => i);

  it('tem 14 diferenças em pedaços que não se misturam', () => {
    expect(tela.diferencas).toHaveLength(DIFERENCAS_POR_TELA);
    const alvos = tela.diferencas.flatMap(alvosDe);
    expect(new Set(alvos).size).toBe(alvos.length);
    const ids = tela.fileiras.flat().map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('cada diferença aparece só nos pedaços que valem como acerto', () => {
    for (const n of todas) expect(diferentes(tela.fileiras, telaComErros(tela, [n]))).toEqual([...alvosDe(tela.diferencas[n])].sort());
  });

  it('com todas ligadas, cada uma continua aparecendo, e sobra pedaço igual para confundir', () => {
    const tudo = telaComErros(tela, todas);
    expect(diferentes(tela.fileiras, tudo)).toEqual(tela.diferencas.flatMap(alvosDe).sort());
    const alvos = new Set(tela.diferencas.flatMap(alvosDe));
    expect(tela.fileiras.flat().filter((p) => !alvos.has(p.id)).length).toBeGreaterThanOrEqual(2);
  });

  it('dá nomes diferentes às partes e explica cada diferença', () => {
    const nomes = telaComErros(tela, todas).flat().map((p) => p.nome);
    expect(new Set(nomes).size).toBe(nomes.length);
    for (const n of todas) {
      const { frase, explicacao } = explicar(tela, n);
      expect(frase + explicacao).not.toMatch(/undefined|null/);
      const [, era, ficou] = explicacao.match(/"(.+)"\. Ficou "(.+)"/) ?? [];
      if (era) expect(era).not.toBe(ficou);
    }
  });
});
