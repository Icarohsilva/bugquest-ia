import { beforeEach, describe, expect, it, vi } from 'vitest';
import { conferirEnvio } from '../../../supabase/functions/ligas/regras.ts';
import { grade } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { fimDaSemana, periodoDaSemana, segundaDe, semanaAntes, semanaAtual, temporadaNaSemana, xpNaSemana } from './ligas';
import { enviarXpDaSemana, sairDaLiga } from './ligasOnline';

describe('semanas', () => {
  it('acha a segunda-feira, inclusive na virada do ano e na meia-noite de Brasília', () => {
    expect(['2026-12-21', '2026-12-27', '2027-01-03', '2027-01-04'].map(segundaDe)).toEqual(['2026-12-21', '2026-12-21', '2026-12-28', '2027-01-04']);
    expect(semanaAntes('2027-01-04')).toBe('2026-12-28');
    expect(semanaAtual(Date.parse('2026-12-28T02:59:59Z'))).toBe('2026-12-21');
    expect(semanaAtual(Date.parse('2026-12-28T03:00:00Z'))).toBe('2026-12-28');
  });
  it('descreve o período e o tempo que falta', () => {
    expect(periodoDaSemana('2026-12-21')).toBe('21 a 27 de dezembro');
    expect(periodoDaSemana('2026-12-28')).toBe('28 de dezembro a 3 de janeiro');
    expect(['2026-12-21', '2026-12-26', '2026-12-27', '2026-12-28'].map((d) => fimDaSemana('2026-12-21', d))).toEqual(['faltam 6 dias', 'termina amanhã à meia-noite', 'termina hoje à meia-noite', 'encerrada']);
  });
});

describe('o que vai para a liga', () => {
  it('cada pessoa fica na temporada em que começou a semana', () => {
    const fim1 = Math.max(...grade.ilhas.filter((i) => i.temporada === 1).map((i) => i.numero));
    expect(temporadaNaSemana([], '2026-12-21', grade)).toBe(1);
    expect(temporadaNaSemana([{ ilha: fim1, data: '2026-12-20' }], '2026-12-21', grade)).toBe(2);
    expect(temporadaNaSemana([{ ilha: fim1, data: '2026-12-23T10:00:00Z' }], '2026-12-21', grade)).toBe(1);
    expect(temporadaNaSemana([{ ilha: 18, data: '2026-12-01' }], '2026-12-21', grade)).toBe(4);
  });
  it('soma só o XP da semana, até o limite', () => {
    const xp = ['2026-12-20', '2026-12-21', '2026-12-27', '2026-12-28'].map((data, i) => ({ data, xp: 10 ** i }));
    expect(xpNaSemana(xp, '2026-12-21')).toBe(110);
    expect(xpNaSemana([{ data: '2026-12-21', xp: 99_999 }], '2026-12-21')).toBe(6000);
  });
  it('o servidor recusa o que não faz sentido', () => {
    const bom = { semana: '2026-12-21', temporada: 2, xp: 50 };
    expect(conferirEnvio(bom, '2026-12-21')).toEqual({ ok: true, temporada: 2, xp: 50 });
    expect(conferirEnvio({ ...bom, xp: 1e6 }, '2026-12-21')).toMatchObject({ xp: 6000 });
    expect(conferirEnvio(bom, '2026-12-28')).toEqual({ ok: false, erro: 'outra-semana' });
    for (const ruim of [{ xp: 0 }, { xp: -5 }, { xp: 1.5 }, { xp: '50' }, { temporada: 0 }, { temporada: 5 }, { temporada: '1' }]) expect(conferirEnvio({ ...bom, ...ruim }, '2026-12-21')).toEqual({ ok: false, erro: 'invalido' });
  });
});

describe('envio', () => {
  const pedidos: Record<string, unknown>[] = [];
  let responde = true;
  beforeEach(() => {
    pedidos.length = 0;
    responde = true;
    vi.stubGlobal('fetch', async (_url: string, o: RequestInit) => {
      pedidos.push(JSON.parse(o.body as string));
      return responde ? Response.json({}) : new Response('{"erro":"fora-do-ar"}', { status: 503 });
    });
    useJogo.getState().esquecerLiga();
    useJogo.setState((s) => ({ progresso: { ...s.progresso, xp: [{ data: semanaAtual(), xp: 70, motivo: 'teste' }] } }));
  });

  it('quem não participa não envia nada', async () => {
    expect(await enviarXpDaSemana()).toBeNull();
    expect(pedidos).toEqual([]);
  });
  it('envia só apelido, temporada, semana e XP, e não repete o que o servidor já tem', async () => {
    useJogo.getState().entrarNaLiga('aninha');
    responde = false;
    await expect(enviarXpDaSemana()).rejects.toThrow();
    responde = true;
    await enviarXpDaSemana();
    await enviarXpDaSemana();
    const { codigo } = useJogo.getState().progresso.liga!;
    const pedido = { acao: 'enviar', codigo, semana: semanaAtual(), temporada: 1, apelido: 'aninha', xp: 70 };
    expect(pedidos).toEqual([pedido, pedido]);
  });
  it('sair apaga no servidor e só então esquece; um envio pendente não recoloca a pessoa', async () => {
    useJogo.getState().entrarNaLiga('aninha');
    responde = false;
    await expect(sairDaLiga()).rejects.toThrow();
    expect(useJogo.getState().progresso.liga).toBeDefined();
    responde = true;
    await Promise.all([sairDaLiga(), enviarXpDaSemana()]);
    expect(useJogo.getState().progresso.liga).toBeUndefined();
    expect(pedidos.map((p) => p.acao)).toEqual(['sair', 'sair']);
  });
});
