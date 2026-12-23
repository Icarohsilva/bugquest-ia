import { describe, expect, it } from 'vitest';
import { BUGS_POR_DIA, desafioDoDia, diaBrasilia, ERROS_POR_DIA, formatoDoDia, INICIO_ACHE_OS_BUGS, msAteViradaBrasilia, numeroDoBug, TELAS_SETE_ERROS } from './agenda';
import { somarDias } from './datas';

const dias = (n: number) => Array.from({ length: n }, (_, i) => somarDias(INICIO_ACHE_OS_BUGS, i));

describe('agenda do Bug do Dia', () => {
  it('vira o dia à meia-noite de Brasília, em qualquer fuso', () => {
    expect(diaBrasilia(Date.parse('2027-01-02T02:59:59Z'))).toBe('2027-01-01');
    expect(diaBrasilia(Date.parse('2027-01-02T03:00:00Z'))).toBe('2027-01-02');
    expect(msAteViradaBrasilia(Date.parse('2027-01-02T02:59:00Z'))).toBe(60_000);
    expect(msAteViradaBrasilia(Date.parse('2027-01-02T03:00:00Z'))).toBe(86_400_000);
  });

  it('numera a partir de 22/12/2026', () => {
    expect(numeroDoBug('2026-12-22')).toBe(1);
    expect(numeroDoBug('2027-01-01')).toBe(11);
  });

  it('segue a semana: perguntas na segunda, 7 erros na quarta e no sábado, teste na sexta, bugs nos outros dias', () => {
    expect(formatoDoDia('2026-12-22')).toBe('perguntas'); // antes da novidade
    const semana = Array.from({ length: 7 }, (_, i) => formatoDoDia(somarDias('2026-12-28', i)));
    expect(semana).toEqual(['perguntas', 'ache-os-bugs', 'sete-erros', 'ache-os-bugs', 'escreva-o-teste', 'sete-erros', 'ache-os-bugs']);
  });

  it('não muda os dias que já foram ao ar', () => {
    expect(desafioDoDia('2026-12-23')).toEqual({ formato: 'ache-os-bugs', total: 3, sistema: 'cinema', bugs: [2, 7, 8] });
    expect(desafioDoDia('2026-12-24')).toEqual({ formato: 'ache-os-bugs', total: 3, sistema: 'cadastro', bugs: [4, 7, 9] });
    expect(desafioDoDia('2026-12-25').formato).toBe('escreva-o-teste');
    expect(desafioDoDia('2026-12-26').formato).toBe('sete-erros');
  });

  it('sorteia sempre o mesmo desafio para o mesmo dia', () => {
    for (const d of dias(30)) expect(desafioDoDia(d)).toEqual(desafioDoDia(d));
  });

  it('nunca repete o sistema em dois desafios seguidos e passa por todos a cada 6', () => {
    const sistemas = dias(400).flatMap((d) => {
      const x = desafioDoDia(d);
      return x.formato === 'ache-os-bugs' ? [x.sistema] : [];
    });
    for (let i = 1; i < sistemas.length; i++) expect(sistemas[i]).not.toBe(sistemas[i - 1]);
    for (let i = 0; i + 6 <= sistemas.length; i += 6) expect(new Set(sistemas.slice(i, i + 6)).size).toBe(6);
  });

  it('não repete nenhum bug nem diferença nas 4 primeiras semanas', () => {
    const vistos: string[] = [];
    let telas: string[] = [];
    for (const d of dias(28)) {
      const x = desafioDoDia(d);
      if (x.formato === 'perguntas') continue;
      expect(new Set(x.bugs).size).toBe({ 'sete-erros': ERROS_POR_DIA, 'ache-os-bugs': BUGS_POR_DIA, 'escreva-o-teste': 1 }[x.formato]);
      if (x.formato === 'sete-erros') telas = [...telas, x.tela];
      vistos.push(...x.bugs.map((b) => `${x.formato}:${x.formato === 'sete-erros' ? x.tela : x.sistema}:${b}`));
    }
    expect(new Set(vistos).size).toBe(vistos.length);
    expect(new Set(telas.slice(0, 4)).size).toBe(TELAS_SETE_ERROS.length);
    for (let i = 1; i < telas.length; i++) expect(telas[i]).not.toBe(telas[i - 1]);
  });
});
