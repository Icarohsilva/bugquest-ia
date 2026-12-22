import { describe, expect, it } from 'vitest';
import b64Real from '../../../app-referencia/gabarito.b64?raw';
import { progressoInicial, useJogo } from '../estado/loja';
import type { EstadoCacada } from '../estado/tipos';
import { XP } from './niveis';
import { aplicarConfirmacoes, decodificarGabarito, encerrarComHonra, novoRelato, placarCacada, type DefeitoGabarito } from './cacada';

// Gabarito de mentira: os testes não citam nenhum defeito de verdade da Loja Bugada.
const GABARITO: DefeitoGabarito[] = [
  { id: 'd-a', regra: 'RN-01', onde: 'api', descricao: 'Defeito A' },
  { id: 'd-b', regra: 'RN-02', onde: 'web', descricao: 'Defeito B' },
  { id: 'd-c', regra: 'RN-03', onde: 'api', descricao: 'Defeito C' },
];
const AGORA = '2026-12-22T12:00:00.000Z';

function comRelatos(n: number): EstadoCacada {
  let c: EstadoCacada = { relatos: [], achados: {} };
  for (let i = 1; i <= n; i++) c = { ...c, relatos: [...c.relatos, novoRelato({ titulo: `Relato ${i}`, passos: 'passo a passo', esperado: 'isto', obtido: 'aquilo' }, `r${i}`, AGORA)] };
  return c;
}

describe('gabarito', () => {
  it('decodifica o gabarito de verdade da Loja Bugada (UTF-8 em Base64)', () => {
    const g = decodificarGabarito(b64Real);
    expect(g.length).toBeGreaterThanOrEqual(15);
    for (const d of g) expect(d).toEqual({ id: expect.any(String), regra: expect.any(String), onde: expect.any(String), descricao: expect.any(String) });
    expect(new Set(g.map((d) => d.id)).size).toBe(g.length);
  });
});

describe('aplicarConfirmacoes', () => {
  it('confirma o defeito, guarda só o id e conta como achado novo', () => {
    const { cacada, novos } = aplicarConfirmacoes(comRelatos(1), [{ relato: 'r1', defeito: 'd-b', comentario: 'Bateu com a regra.' }], GABARITO, 'ia', AGORA);
    expect(novos).toEqual(['d-b']);
    expect(cacada.achados['d-b']).toEqual({ relato: 'r1', em: AGORA, por: 'ia' });
    expect(cacada.relatos[0]).toMatchObject({ situacao: 'confirmado', defeito: 'd-b', comentario: 'Bateu com a regra.', conferidoEm: AGORA });
  });

  it('o mesmo defeito achado de novo vira "repetido" e não conta duas vezes', () => {
    let c = aplicarConfirmacoes(comRelatos(2), [{ relato: 'r1', defeito: 'd-a', comentario: 'Achou.' }], GABARITO, 'ia', AGORA).cacada;
    const r = aplicarConfirmacoes(c, [{ relato: 'r2', defeito: 'd-a', comentario: 'Mesmo bug.' }], GABARITO, 'ia', AGORA);
    c = r.cacada;
    expect(r.novos).toEqual([]);
    expect(c.relatos[1].situacao).toBe('repetido');
    expect(Object.keys(c.achados)).toEqual(['d-a']);
  });

  it('dois relatos do mesmo defeito na mesma conferência: só o primeiro conta', () => {
    const r = aplicarConfirmacoes(
      comRelatos(2),
      [
        { relato: 'r1', defeito: 'd-a', comentario: 'Achou.' },
        { relato: 'r2', defeito: 'd-a', comentario: 'Achou também.' },
      ],
      GABARITO,
      'claude-code',
      AGORA,
    );
    expect(r.novos).toEqual(['d-a']);
    expect(r.cacada.relatos.map((x) => x.situacao)).toEqual(['confirmado', 'repetido']);
  });

  it('defeito null ou que não existe no gabarito fica como não confirmado', () => {
    const r = aplicarConfirmacoes(
      comRelatos(2),
      [
        { relato: 'r1', defeito: null, comentario: 'Não é um defeito plantado.' },
        { relato: 'r2', defeito: 'inventado', comentario: 'Bateu.' },
      ],
      GABARITO,
      'ia',
      AGORA,
    );
    expect(r.novos).toEqual([]);
    expect(r.cacada.relatos.map((x) => x.situacao)).toEqual(['nao-confirmado', 'nao-confirmado']);
    expect(r.cacada.relatos[1].defeito).toBeUndefined();
    expect(r.cacada.achados).toEqual({});
  });

  it('ignora relatos desconhecidos e relatos que já foram conferidos', () => {
    const c = aplicarConfirmacoes(comRelatos(1), [{ relato: 'r1', defeito: 'd-a', comentario: 'Achou.' }], GABARITO, 'ia', AGORA).cacada;
    const r = aplicarConfirmacoes(
      c,
      [
        { relato: 'r1', defeito: 'd-b', comentario: 'Tentando de novo.' },
        { relato: 'nao-existe', defeito: 'd-c', comentario: 'Achou.' },
      ],
      GABARITO,
      'ia',
      AGORA,
    );
    expect(r.novos).toEqual([]);
    expect(r.cacada).toEqual(c);
  });

  it('depois do modo honra a IA não confirma mais nada', () => {
    const c = encerrarComHonra(comRelatos(1), [], AGORA);
    const r = aplicarConfirmacoes(c, [{ relato: 'r1', defeito: 'd-a', comentario: 'Achou.' }], GABARITO, 'ia', AGORA);
    expect(r.novos).toEqual([]);
    expect(r.cacada).toEqual(c);
  });
});

describe('modo honra', () => {
  it('marca os defeitos escolhidos como achados na honra e encerra a caçada', () => {
    const c = aplicarConfirmacoes(comRelatos(1), [{ relato: 'r1', defeito: 'd-a', comentario: 'Achou.' }], GABARITO, 'ia', AGORA).cacada;
    const h = encerrarComHonra(c, ['d-a', 'd-c', 'd-c'], '2026-12-23T00:00:00.000Z');
    expect(h.encerradaEm).toBe('2026-12-23T00:00:00.000Z');
    expect(h.achados['d-a'].por).toBe('ia');
    expect(h.achados['d-c']).toEqual({ em: '2026-12-23T00:00:00.000Z', por: 'honra' });
    expect(Object.keys(h.achados).sort()).toEqual(['d-a', 'd-c']);
  });

  it('encerrar de novo não muda nada', () => {
    const h = encerrarComHonra(comRelatos(0), ['d-a'], AGORA);
    expect(encerrarComHonra(h, ['d-b'], '2027-01-01T00:00:00.000Z')).toEqual(h);
  });
});

describe('placarCacada', () => {
  it('conta achados por forma de conferência e os que faltam', () => {
    let c = aplicarConfirmacoes(comRelatos(2), [{ relato: 'r1', defeito: 'd-a', comentario: 'Achou.' }], GABARITO, 'ia', AGORA).cacada;
    expect(placarCacada(c, 17)).toEqual({ achados: 1, total: 17, faltam: 16, pendentes: 1, porHonra: 0, encerrada: false });
    c = encerrarComHonra(c, ['d-b'], AGORA);
    expect(placarCacada(c, 17)).toMatchObject({ achados: 2, porHonra: 1, encerrada: true });
  });
});

describe('caçada no estado do jogo', () => {
  it('dá XP e a conquista uma vez por defeito, e o modo honra encerra a caçada', () => {
    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    const jogo = () => useJogo.getState();
    const r1 = jogo().registrarRelato({ titulo: 'Cupom', passos: '1. aplicar 2. aplicar de novo', esperado: 'recusar', obtido: 'aceitou' });
    const r2 = jogo().registrarRelato({ titulo: 'Cupom de novo', passos: 'mesma coisa', esperado: 'recusar', obtido: 'aceitou' });

    expect(jogo().aplicarConfirmacoesCacada([{ relato: r1, defeito: 'd-a', comentario: 'Achou.' }], GABARITO, 'ia')).toEqual(['d-a']);
    expect(jogo().aplicarConfirmacoesCacada([{ relato: r2, defeito: 'd-a', comentario: 'Repetido.' }], GABARITO, 'ia')).toEqual([]);
    const p = jogo().progresso;
    expect(p.xp.filter((e) => e.motivo.startsWith('cacada')).map((e) => e.xp)).toEqual([XP.bugAchado]);
    expect(p.conquistas['cacada-1']).toBeDefined();
    expect(jogo().notificacoes.filter((n) => n.titulo.includes('Primeira presa'))).toHaveLength(1);

    jogo().encerrarCacadaHonra(['d-a', 'd-b']);
    jogo().encerrarCacadaHonra(['d-c']);
    const q = jogo().progresso;
    expect(Object.keys(q.cacada.achados).sort()).toEqual(['d-a', 'd-b']);
    expect(q.xp.filter((e) => e.motivo.startsWith('cacada')).length).toBe(2);
    expect(q.cacada.encerradaEm).toBeDefined();
  });

  it('só apaga relatos que ainda não foram conferidos', () => {
    useJogo.setState({ progresso: progressoInicial() });
    const jogo = () => useJogo.getState();
    const a = jogo().registrarRelato({ titulo: 'Um bug', passos: 'passo a passo', esperado: 'isto', obtido: 'aquilo' });
    const b = jogo().registrarRelato({ titulo: 'Outro bug', passos: 'passo a passo', esperado: 'isto', obtido: 'aquilo' });
    jogo().aplicarConfirmacoesCacada([{ relato: a, defeito: null, comentario: 'Não bate.' }], GABARITO, 'ia');
    jogo().removerRelato(a);
    jogo().removerRelato(b);
    expect(jogo().progresso.cacada.relatos.map((r) => r.id)).toEqual([a]);
  });
});
