import { describe, expect, it } from 'vitest';
import { grade } from '../conteudo/repositorio';
import { semanaISO, deDia } from './datas';
import { fimDaSemana, montarLigas, periodoDaSemana, posicaoCom, segundaDaSemana, semanaAnterior, temporadaNaSemana, type CandidatoALiga } from './ligas';

const pessoa = (usuario: string, xp: number, ilhas = 0): CandidatoALiga => ({
  usuario,
  apelido: usuario,
  xpPorSemana: { '2026-W52': xp },
  ilhasConcluidas: Array.from({ length: ilhas }, (_, i) => ({ ilha: i + 1, data: '2026-12-01' })),
  alertas: [],
});

describe('semanas', () => {
  it('acha a segunda-feira, inclusive na virada do ano', () => {
    expect(segundaDaSemana('2026-W52')).toBe('2026-12-21');
    expect(segundaDaSemana('2026-W53')).toBe('2026-12-28');
    expect(segundaDaSemana('2027-W01')).toBe('2027-01-04');
    expect(semanaAnterior('2027-W01')).toBe('2026-W53');
    for (const d of ['2024-12-30', '2025-12-29', '2027-01-04', '2028-01-03']) expect(segundaDaSemana(semanaISO(deDia(d)))).toBe(d);
  });
  it('descreve o período e o tempo que falta', () => {
    expect(periodoDaSemana('2026-W52')).toBe('21 a 27 de dezembro');
    expect(periodoDaSemana('2026-W53')).toBe('28 de dezembro a 3 de janeiro');
    expect(['2026-12-21', '2026-12-26', '2026-12-27', '2026-12-28'].map((d) => fimDaSemana('2026-W52', d))).toEqual(['faltam 6 dias', 'termina amanhã à meia-noite', 'termina hoje à meia-noite', 'encerrada']);
  });
});

describe('ligas por temporada', () => {
  it('cada pessoa fica na temporada em que começou a semana', () => {
    const ultimaDaT1 = Math.max(...grade.ilhas.filter((i) => i.temporada === 1).map((i) => i.numero));
    const ilhas = pessoa('ana', 0, ultimaDaT1).ilhasConcluidas;
    expect(temporadaNaSemana([], '2026-W52', grade)).toBe(1);
    expect(temporadaNaSemana(ilhas, '2026-W52', grade)).toBe(2);
    const naQuinta = ilhas.map((i) => (i.ilha === ultimaDaT1 ? { ...i, data: '2026-12-24' } : i));
    expect(temporadaNaSemana(naQuinta, '2026-W52', grade)).toBe(1);
    expect(temporadaNaSemana(naQuinta, '2026-W53', grade)).toBe(2);
    expect(temporadaNaSemana(pessoa('bia', 0, 18).ilhasConcluidas, '2026-W52', grade)).toBe(4);
  });
  it('ordena, divide a posição no empate e deixa fora quem não pontuou', () => {
    const [t1, , , t4] = montarLigas([pessoa('caio', 100), pessoa('ana', 300), pessoa('bia', 300), pessoa('duda', 0), pessoa('eva', 50, 18)], '2026-W52', grade);
    expect(t1.pessoas.map((p) => [p.posicao, p.usuario])).toEqual([[1, 'ana'], [1, 'bia'], [3, 'caio']]);
    expect(t1.inscritos).toBe(4);
    expect(t4.pessoas.map((p) => p.usuario)).toEqual(['eva']);
  });
  it('diz a posição com o XP de agora e quanto falta para passar a próxima pessoa', () => {
    const [t1] = montarLigas([pessoa('ana', 300), pessoa('Bia', 200), pessoa('caio', 100)], '2026-W52', grade);
    expect(posicaoCom(t1, 'caio', 150)).toEqual({ posicao: 3, falta: { xp: 51, apelido: 'Bia' } });
    expect(posicaoCom(t1, 'bia', 300)).toEqual({ posicao: 1, falta: undefined });
    expect(posicaoCom(t1, 'nova', 10).posicao).toBe(4);
  });
});
