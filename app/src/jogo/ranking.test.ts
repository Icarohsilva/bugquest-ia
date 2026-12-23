import { afterEach, describe, expect, it, vi } from 'vitest';
import { conferirFim } from '../../../supabase/functions/bug-do-dia/regras.ts';
import { desafioDoDia } from './agenda';
import { conferirApelido } from './apelido';
import { iniciarNoRanking, terminarNoRanking } from './ranking';

const responder = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
afterEach(() => vi.unstubAllGlobals());

describe('apelido', () => {
  it.each(['ana_qa', 'Zé', 'leo.qa-2', 'paulo', 'terapeuta', 'ana.pinto', 'enviado', '日本'])('aceita %s', (a) => expect(conferirApelido(a)).toEqual({ ok: true, apelido: a }));
  it.each(['a', 'x'.repeat(21), 'ana qa', '<b>oi</b>', '...', '', 'p0rr4', 'P.u.t.a', 'vai-cu', 'admin'])('recusa "%s"', (a) => expect(conferirApelido(a).ok).toBe(false));
});

describe('conferência do servidor', () => {
  const dia = '2026-12-29';
  const d = desafioDoDia(dia);
  if (d.formato !== 'ache-os-bugs') throw new Error('dia errado');
  const foraDoDia = [0, 1, 2, 3].find((n) => !d.bugs.includes(n));

  it('conta o tempo com 10 segundos por erro', () => {
    expect(conferirFim(dia, 60_000, { achados: d.bugs, erros: 2 })).toEqual({ ok: true, acertos: 3, total: 3, erros: 2, tempoMs: 80_000 });
  });
  it('recusa bug de outro dia, repetido ou demais', () => {
    for (const achados of [[foraDoDia], [d.bugs[0], d.bugs[0]], [...d.bugs, foraDoDia], 'tudo', undefined]) expect(conferirFim(dia, 60_000, { achados })).toEqual({ ok: false, erro: 'invalido' });
    expect(conferirFim(dia, 60_000, { achados: d.bugs, erros: -1 }).ok).toBe(false);
  });
  it('recusa tempo impossível e partida longa demais', () => {
    expect(conferirFim(dia, 2_000, { achados: d.bugs })).toEqual({ ok: false, erro: 'rapido-demais' });
    expect(conferirFim(dia, 31 * 60_000, { achados: d.bugs })).toEqual({ ok: false, erro: 'tempo-esgotado' });
  });
  it('confere os 7 erros pelos números do dia', () => {
    const sete = desafioDoDia('2026-12-26');
    if (sete.formato !== 'sete-erros') throw new Error('dia errado');
    expect(conferirFim('2026-12-26', 40_000, { achados: sete.bugs, erros: 1 })).toEqual({ ok: true, acertos: 7, total: 7, erros: 1, tempoMs: 50_000 });
    expect(conferirFim('2026-12-26', 6_000, { achados: sete.bugs })).toEqual({ ok: false, erro: 'rapido-demais' });
    const deOutroDia = Array.from({ length: 14 }, (_, i) => i).find((n) => !sete.bugs.includes(n));
    expect(conferirFim('2026-12-26', 40_000, { achados: [deOutroDia] }).ok).toBe(false);
  });
  it('confere o bug que o teste pegou', () => {
    const sexta = desafioDoDia('2026-12-25');
    if (sexta.formato !== 'escreva-o-teste') throw new Error('dia errado');
    expect(conferirFim('2026-12-25', 60_000, { achados: sexta.bugs, erros: 2 })).toEqual({ ok: true, acertos: 1, total: 1, erros: 2, tempoMs: 80_000 });
    expect(conferirFim('2026-12-25', 4_000, { achados: sexta.bugs })).toEqual({ ok: false, erro: 'rapido-demais' });
    expect(conferirFim('2026-12-25', 60_000, { achados: [(sexta.bugs[0] + 1) % 10] }).ok).toBe(false);
  });
  it('nas perguntas, confere só a quantidade', () => {
    expect(conferirFim('2026-12-28', 60_000, { acertos: 4 })).toMatchObject({ ok: true, acertos: 4, total: 5 });
    expect(conferirFim('2026-12-28', 60_000, { acertos: 6 }).ok).toBe(false);
  });
});

describe('cliente do ranking', () => {
  it('manda só o dia ao começar', async () => {
    const f = vi.fn(async (..._: unknown[]) => responder({ codigo: 'abc' }));
    vi.stubGlobal('fetch', f);
    expect(await iniciarNoRanking('2026-12-29')).toBe('abc');
    expect(JSON.parse((f.mock.calls[0][1] as RequestInit).body as string)).toEqual({ acao: 'iniciar', dia: '2026-12-29' });
  });
  it('explica o motivo quando o servidor recusa, sem insistir', async () => {
    const f = vi.fn(async () => responder({ erro: 'tempo-esgotado' }, 422));
    vi.stubGlobal('fetch', f);
    await expect(terminarNoRanking({ codigo: 'c', apelido: 'ana', erros: 0 }, 3, 0)).rejects.toThrow('passou de 30 minutos');
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('tenta de novo quando a rede falha', async () => {
    const f = vi.fn().mockRejectedValueOnce(new TypeError('rede')).mockResolvedValueOnce(responder({ jogadores: 1, topo: [], voce: null }));
    vi.stubGlobal('fetch', f);
    expect((await terminarNoRanking({ codigo: 'c', apelido: 'ana', erros: 0 }, 3, 0)).jogadores).toBe(1);
  });
});
