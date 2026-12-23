import { describe, expect, it } from 'vitest';
import { BUGS_POR_DIA, desafioDoDia, diaBrasilia, formatoDoDia, INICIO_ACHE_OS_BUGS, msAteViradaBrasilia, numeroDoBug, SISTEMAS_DO_DIA } from './agenda';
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

  it('segunda tem perguntas; os outros dias, ache os bugs', () => {
    expect(formatoDoDia('2026-12-22')).toBe('perguntas'); // antes da novidade
    expect(formatoDoDia('2026-12-23')).toBe('ache-os-bugs');
    expect(formatoDoDia('2026-12-28')).toBe('perguntas');
    expect(formatoDoDia('2026-12-29')).toBe('ache-os-bugs');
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

  it('não repete nenhum bug nas 3 primeiras semanas', () => {
    const vistos: string[] = [];
    for (const d of dias(21)) {
      const x = desafioDoDia(d);
      if (x.formato === 'ache-os-bugs') {
        expect(new Set(x.bugs).size).toBe(BUGS_POR_DIA);
        vistos.push(...x.bugs.map((b) => `${x.sistema}:${b}`));
      }
    }
    expect(vistos).toHaveLength(SISTEMAS_DO_DIA.length * 3 * BUGS_POR_DIA);
    expect(new Set(vistos).size).toBe(vistos.length);
  });
});
