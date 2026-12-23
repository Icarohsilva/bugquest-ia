import { describe, expect, it } from 'vitest';
import { nomeDoDesafio, respostasDoDesafio } from '../desafio/apresentacao';
import { DESAFIOS_DE_TESTE } from '../desafio/escreva/desafios';
import { SISTEMAS } from '../desafio/sistemas';
import { desafioDoDia, formatoDoDia, INICIO_BUG_DO_DIA } from './agenda';
import { somarDias } from './datas';
import { diasDoPedido, postDoDia } from './postDoDia';

const DIAS = Array.from({ length: 120 }, (_, i) => somarDias(INICIO_BUG_DO_DIA, i));

describe('post do dia', () => {
  it('em 120 dias, traz desafio e link, cabe no LinkedIn e nunca conta uma resposta', () => {
    for (const dia of DIAS) {
      const d = desafioDoDia(dia);
      const { texto, svg } = postDoDia(dia);
      expect(texto).toContain(nomeDoDesafio(d));
      expect(texto).toContain('https://icarohsilva.github.io/bugquest-ia/jogar/#/bug-do-dia');
      expect(texto.length).toBeLessThan(1300);
      const tudo = texto + svg;
      expect(tudo).not.toMatch(/undefined|NaN/);
      expect(tudo.toLowerCase()).not.toMatch(/pós-graduação|especialização|lato sensu|\bmec\b/);
      for (const r of respostasDoDesafio(d)) for (const t of [r.frase, r.explicacao]) expect(tudo).not.toContain(t);
      if (d.formato === 'escreva-o-teste') {
        const s = SISTEMAS[d.sistema];
        expect(tudo).not.toContain(s.regras[DESAFIOS_DE_TESTE[d.sistema][s.bugs[d.bugs[0]].id].regra]);
      }
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
      expect(svg.match(/>\?<\/text>/g)).toHaveLength(d.total);
    }
  });

  it('não repete a abertura em dois dias seguidos do mesmo formato', () => {
    const ultima: Partial<Record<string, string>> = {};
    for (const dia of DIAS) {
      const f = formatoDoDia(dia);
      const abertura = postDoDia(dia).texto.split('\n')[0];
      expect(abertura).not.toBe(ultima[f]);
      ultima[f] = abertura;
    }
  });
});

describe('datas do pedido', () => {
  it('sem data é hoje; aceita várias datas e --dias, sem repetir', () => {
    expect(diasDoPedido([], '2026-12-30')).toEqual({ dias: ['2026-12-30'] });
    expect(diasDoPedido(['2026-12-31', '--dias', '3'])).toEqual({ dias: ['2026-12-31', '2027-01-01', '2027-01-02'] });
    expect(diasDoPedido(['--dias=2'], '2026-12-30')).toEqual({ dias: ['2026-12-30', '2026-12-31'] });
    expect(diasDoPedido(['2026-12-31', '2026-12-30', '2026-12-31'])).toEqual({ dias: ['2026-12-30', '2026-12-31'] });
  });

  it.each([[['30/12/2026'], 'Escreva a data assim'], [['2027-02-30'], 'Não entendi'], [['2026-12-01'], 'começou em'], [['--dias', '0'], 'de 1 a 31'], [['--dias'], 'de 1 a 31'], [['--dias', '40'], 'de 1 a 31'], [['--semana'], 'Não entendi']])('explica o erro em %j', (args, parte) => {
    expect(diasDoPedido(args)).toEqual({ erro: expect.stringContaining(parte) });
  });
});
