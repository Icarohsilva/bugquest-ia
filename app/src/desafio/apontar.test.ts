import { describe, expect, it } from 'vitest';
import { SISTEMAS_DO_DIA } from '../jogo/agenda';
import { apontar } from './apontar';
import { SISTEMAS } from './sistemas';

describe('apontar um bug', () => {
  it('sempre oferece pelo menos 3 frases, com todos os bugs ligados que faltam naquela parte', () => {
    for (const id of SISTEMAS_DO_DIA) {
      const s = SISTEMAS[id];
      for (let i = 0; i < 10; i++)
        for (let j = i + 1; j < 9; j++) {
          const doDia = [s.bugs[i], s.bugs[j], s.bugs[j + 1]];
          const r = apontar(s, doDia, new Set(), s.bugs[i].alvo, 'x');
          if (r.tipo !== 'escolher') throw new Error('deveria oferecer opções');
          expect(r.opcoes.length).toBeGreaterThanOrEqual(3);
          expect(new Set(r.opcoes).size).toBe(r.opcoes.length);
          for (const b of doDia.filter((b) => b.alvo === s.bugs[i].alvo)) expect(r.opcoes).toContain(b);
          expect(r.opcoes.some((b) => !doDia.includes(b))).toBe(true);
        }
    }
  });

  it('avisa quando não há bug na parte, e não cobra por parte já resolvida', () => {
    const s = SISTEMAS.cafeteria;
    const doDia = [s.bugs[3], s.bugs[8], s.bugs[9]];
    expect(apontar(s, doDia, new Set(), 'cupom', 'x').tipo).toBe('sem-bug');
    expect(apontar(s, doDia, new Set(['total']), 'total', 'x').tipo).toBe('ja-achado');
  });
});
