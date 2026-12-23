import { beforeEach, describe, expect, it } from 'vitest';
import { ilhasBase } from '../conteudo/repositorio';
import { progressoInicial, useJogo } from '../estado/loja';
import { lerRota } from '../rotas';
import { criarAleatorio } from './aleatorio';
import { afirmacoesDoDuelo, APELIDO_PADRAO, chaveDoDuelo, codificarDuelo, codificarLances, decodificarDuelo, guardarDuelo, refazerPartida, textoDuelo, versaoDasPerguntas, type Duelo } from './duelo';
import { iniciarRelampago, responderRelampago, type Relampago } from './relampago';

const T0 = 1_797_000_000_123;
/** Partida de verdade, com tempos quebrados em milissegundos. */
function partida(semente: number, chance = 0.8, passo = 2500): Relampago {
  const sorte = criarAleatorio(semente);
  let j = iniciarRelampago(T0);
  for (let t = T0 + Math.floor(sorte() * 400); t < j.fimMs; t += 300 + Math.floor(sorte() * passo)) j = responderRelampago(j, sorte() < chance, t);
  return j;
}
const duelo = (mudanca: Partial<Duelo> = {}): Duelo => ({ semente: T0, versao: 'abc123', apelido: 'Ana', lances: codificarLances(partida(1)), ...mudanca });

describe('gravação da partida', () => {
  it('refeita a partir do link, dá os mesmos pontos, em qualquer ritmo', () => {
    for (let s = 0; s < 400; s++) {
      const j = partida(s, (s % 11) / 10, [0, 50, 2500, 20000][s % 4]);
      const { pontos, respostas, decimos, melhorSequencia } = j;
      expect(refazerPartida(codificarLances(j)), `semente ${s}`).toMatchObject({ pontos, respostas, decimos, melhorSequencia });
    }
  });

  it('o fantasma mostra os pontos daquele instante', () => {
    let j = iniciarRelampago(T0);
    for (const t of [1000, 2000, 3000]) j = responderRelampago(j, true, T0 + t);
    const lances = codificarLances(j);
    expect([0, 999, 1000, 2500, 60_000].map((ms) => refazerPartida(lances, ms)!.pontos)).toEqual([0, 0, 1, 2, 3]);
  });

  it('partida sem nenhuma resposta também vira link', () => {
    expect(decodificarDuelo(codificarDuelo(duelo({ lances: '' })))).toEqual(duelo({ lances: '' }));
  });
});

describe('link', () => {
  it('vai e volta com acento, passa pela rota e termina em letra ou número', () => {
    const d = duelo({ apelido: 'João_ção' });
    const codigo = codificarDuelo(d);
    expect(decodificarDuelo(codigo)).toEqual(d);
    expect(lerRota(`#/duelo/${codigo}`)).toEqual({ tela: 'duelo', codigo });
    expect(encodeURI(codigo)).toBe(codigo);
    expect(codigo).toMatch(/[a-z0-9]$/);
    expect(codigo.length).toBeLessThan(200);
  });

  it('recusa link cortado, com letra trocada ou com partida impossível', () => {
    const codigo = codificarDuelo(duelo());
    for (let n = 0; n < codigo.length; n++) expect(decodificarDuelo(codigo.slice(0, n))).toBeNull();
    const meio = Math.floor(codigo.length / 2);
    expect(decodificarDuelo(codigo.slice(0, meio) + (codigo[meio] === 'A' ? 'B' : 'A') + codigo.slice(meio + 1))).toBeNull();
    expect(decodificarDuelo(codigo.toUpperCase())).toBeNull();
    // Conferência certa, mas ninguém responde duas vezes no mesmo instante nem depois do fim.
    expect(decodificarDuelo(codificarDuelo(duelo({ lances: 'AHAB' })))).toBeNull();
    expect(decodificarDuelo(codificarDuelo(duelo({ lances: '__' })))).toBeNull();
    expect(decodificarDuelo(codificarDuelo(duelo({ lances: 'AHA' })))).toBeNull();
  });

  it('apelido que não serve vira o padrão', () => {
    for (const apelido of ['', 'a', 'Clique aqui http', '<b>oi</b>', 'x'.repeat(21)]) expect(decodificarDuelo(codificarDuelo(duelo({ apelido })))?.apelido, apelido).toBe(APELIDO_PADRAO);
  });
});

it('todo mundo recebe as mesmas perguntas, e a versão muda quando uma delas muda', () => {
  const a = afirmacoesDoDuelo(ilhasBase);
  expect(new Set(a.map((x) => x.ilha))).toEqual(new Set([1, 2, 3, 4, 5]));
  expect(versaoDasPerguntas(a)).toBe(versaoDasPerguntas([...a]));
  expect(versaoDasPerguntas(a.slice(1))).not.toBe(versaoDasPerguntas(a));
});

it('guarda só os 30 duelos mais novos', () => {
  let d: Record<string, string> | undefined;
  for (let i = 0; i < 40; i++) d = guardarDuelo(d, chaveDoDuelo(T0 + i), String(i));
  expect(Object.values(d!)).toEqual(Array.from({ length: 30 }, (_, i) => String(i + 10)));
});

it('o texto traz o placar quando houve duelo, e o desafio quando não houve', () => {
  const eu = refazerPartida(codificarLances(partida(1)))!;
  expect(textoDuelo(eu, 'https://x/')).toContain(`fiz ${eu.pontos} pontos em 60 segundos`);
  expect(textoDuelo(eu, 'https://x/', { apelido: 'Ana', pontos: 7 })).toContain(`eu ${eu.pontos} × 7 Ana`);
});

describe('no progresso', () => {
  beforeEach(() => useJogo.setState({ progresso: progressoInicial(), notificacoes: [] }));
  const p = () => useJogo.getState().progresso;

  it('guarda a partida mesmo sem acertos, e a vitória dá a conquista', () => {
    useJogo.getState().terminarRelampago({ pontos: 0, acertos: 0, duelo: { chave: 'a1', lances: '', venceu: false } });
    expect(p().relampago).toEqual({ recorde: 0, partidas: 0, duelos: { a1: '' }, duelosVencidos: 0 });
    expect(p().conquistas['duelo-1']).toBeUndefined();
    useJogo.getState().terminarRelampago({ pontos: 9, acertos: 7, duelo: { chave: 'a2', lances: 'AH', venceu: true } });
    expect(p().relampago).toMatchObject({ recorde: 9, partidas: 1, duelos: { a1: '', a2: 'AH' }, duelosVencidos: 1 });
    expect(p().conquistas['duelo-1']).toBeTruthy();
  });

  it('partida comum não apaga os duelos', () => {
    useJogo.getState().terminarRelampago({ pontos: 5, acertos: 5, duelo: { chave: 'a1', lances: 'AH', venceu: false } });
    useJogo.getState().terminarRelampago({ pontos: 6, acertos: 6 });
    expect(p().relampago.duelos).toEqual({ a1: 'AH' });
  });
});
