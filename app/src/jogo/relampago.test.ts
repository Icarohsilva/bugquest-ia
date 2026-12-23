import { fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ilhasBase } from '../conteudo/repositorio';
import { mesclarPersistido, progressoInicial, useJogo } from '../estado/loja';
import { TelaRelampago } from '../telas/Relampago';
import { criarAleatorio } from './aleatorio';
import { afirmacoesDisponiveis, DURACAO_MS, iniciarRelampago, responderRelampago, sortearAfirmacoes, textoRelampago, type Afirmacao, type Relampago } from './relampago';

const T0 = 1_000_000;
/** Uma resposta por segundo. */
const jogar = (respostas: boolean[]) => respostas.reduce((j, r, i) => responderRelampago(j, r, T0 + (i + 1) * 1000), iniciarRelampago(T0));
const id = (a: Afirmacao) => `${a.ilha}:${a.licao}:${a.exercicio.id}`;
const todas = Object.fromEntries(Object.values(ilhasBase).flatMap((c) => c.licoes.map((l) => [`${c.ilha}:${l.id}`, {}])));

describe('pontuação', () => {
  it('acerto vale 1, e do quinto seguido em diante vale 2', () => {
    expect([1, 4, 5, 7].map((n) => jogar(Array(n).fill(true)).pontos)).toEqual([1, 4, 6, 10]);
  });

  it('erro tira 1 ponto e 3 segundos, zera a sequência e nunca deixa negativo', () => {
    const j = jogar([true, true, true, false, true]);
    expect(j).toMatchObject({ pontos: 3, sequencia: 1, melhorSequencia: 3, fimMs: T0 + DURACAO_MS - 3000 });
    expect(jogar([false, false]).pontos).toBe(0);
  });

  it('ignora toque duplo e resposta depois do fim', () => {
    const j = responderRelampago(iniciarRelampago(T0), true, T0 + 1000);
    expect(responderRelampago(j, true, T0 + 1100)).toBe(j);
    expect(responderRelampago(j, true, T0 + DURACAO_MS)).toBe(j);
    expect(responderRelampago(j, true, T0 + DURACAO_MS - 1).pontos).toBe(2);
  });

  it('chutar o mais rápido possível rende bem menos que ler', () => {
    const chute = (semente: number) => {
      const sorte = criarAleatorio(semente);
      let j: Relampago = iniciarRelampago(T0);
      for (let t = T0 + 300; t < j.fimMs; t += 300) j = responderRelampago(j, sorte() < 0.5, t);
      return j.pontos;
    };
    const media = Array.from({ length: 500 }, (_, i) => chute(i)).reduce((a, b) => a + b) / 500;
    expect(media).toBeLessThan(6);
  });
});

describe('afirmações', () => {
  it('quem está começando recebe as ilhas 1 a 5; lições feitas somam as delas', () => {
    const novas = afirmacoesDisponiveis(ilhasBase, {});
    expect(new Set(novas.map((a) => a.ilha))).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(novas.length).toBeGreaterThanOrEqual(40);
    const licao = ilhasBase[14].licoes.find((l) => l.exercicios.some((e) => e.tipo === 'verdadeiro-falso'))!;
    const comUma = afirmacoesDisponiveis(ilhasBase, { [`14:${licao.id}`]: {} });
    expect(comUma.length).toBeGreaterThan(novas.length);
    expect(comUma.filter((a) => a.ilha > 5).every((a) => a.ilha === 14 && a.licao === licao.id)).toBe(true);
    expect(afirmacoesDisponiveis(ilhasBase, todas).length).toBeGreaterThan(120);
  });

  it('o sorteio usa todas uma vez, e responder sempre igual acerta metade do que cabe em 60 segundos', () => {
    for (const licoes of [{}, todas]) {
      const disponiveis = afirmacoesDisponiveis(ilhasBase, licoes);
      for (let s = 0; s < 20; s++) {
        const sorteio = sortearAfirmacoes(disponiveis, s);
        expect(new Set(sorteio.map(id))).toEqual(new Set(disponiveis.map(id)));
        expect(sorteio).toHaveLength(disponiveis.length);
        expect(sorteio.slice(0, 24).filter((a) => a.exercicio.resposta)).toHaveLength(12);
      }
    }
  });
});

describe('recorde guardado', () => {
  beforeEach(() => useJogo.setState({ progresso: progressoInicial(), notificacoes: [] }));
  const p = () => useJogo.getState().progresso;
  const terminar = (pontos: number, acertos = pontos) => useJogo.getState().terminarRelampago({ pontos, acertos });

  it('guarda só o melhor, e o XP vale nas 3 primeiras partidas do dia', () => {
    expect([terminar(8), terminar(30, 24), terminar(5), terminar(12)]).toEqual([8, 20, 5, 0]);
    expect(p().relampago).toMatchObject({ recorde: 30, partidas: 4 });
    expect(p().ofensiva.atual).toBe(1);
    expect(Object.keys(p().conquistas)).toEqual(expect.arrayContaining(['relampago-10', 'relampago-25']));
  });

  it('partida sem nenhum acerto não conta como estudo', () => {
    expect(terminar(0)).toBe(0);
    expect(p()).toMatchObject({ relampago: { recorde: 0, partidas: 0 }, xp: [], minutosPorDia: {} });
    expect(p().ofensiva.atual).toBe(0);
  });

  it('progresso salvo antes do modo relâmpago continua valendo', () => {
    const { relampago: _, ...antigo } = progressoInicial();
    expect(mesclarPersistido({ progresso: antigo }, { progresso: progressoInicial() }).progresso.relampago).toEqual({ recorde: 0, partidas: 0 });
  });
});

it('o texto do post desafia quem lê, sem contar respostas', () => {
  expect(textoRelampago({ pontos: 1, acertos: 2, erros: 1 }, 'https://x/')).toBe('⚡ Modo relâmpago do BugQuest.IA: 1 ponto em 60 segundos\n✅ 2 ❌ 1\n\nVerdadeiro ou falso sobre testes de software. Você passa de 1 ponto? https://x/\n#BugQuestIA #QA #TestesDeSoftware');
});

it('começar uma partida fecha os avisos, que no celular cobririam os botões de resposta', () => {
  useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
  useJogo.getState().notificar({ tipo: 'conquista', titulo: 'a' });
  useJogo.getState().notificar({ tipo: 'conquista', titulo: 'b' });
  window.scrollTo = () => {};
  render(createElement(TelaRelampago));
  fireEvent.click(screen.getByRole('button', { name: 'Começar' }));
  expect(useJogo.getState().notificacoes).toEqual([]);
  expect(screen.getByRole('button', { name: /Verdadeiro/ })).toBeTruthy();
});
