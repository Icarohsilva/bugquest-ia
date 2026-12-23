import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { grade } from '../conteudo/repositorio';
import { configuracoesPadrao, progressoInicial, useJogo } from '../estado/loja';
import { EVOLUCOES, NIVEIS } from '../jogo/niveis';
import { Mapa } from '../telas/Mapa';
import { IlhaArte } from './IlhaArte';
import { Mascote } from './Mascote';

afterEach(cleanup);

const avaliacao = (ilha: number) => ({ ilha, nota: 8, aprovado: true, data: '2026-12-01T12:00:00Z', hashEntrega: 'x' }) as never;

it('cada ilha da grade tem um cenário só dela', () => {
  const desenhos = grade.ilhas.map((i) => render(<IlhaArte ilha={i.numero} temporada={1} liberada concluida={false} chefaoVencido={false} />).container.innerHTML);
  const vazia = render(<IlhaArte ilha={99} temporada={1} liberada concluida={false} chefaoVencido={false} />).container.innerHTML;
  expect(new Set([...desenhos, vazia]).size).toBe(grade.ilhas.length + 1);
});

it('o Bugo ganha algo novo em cada nível, sem perder o que tinha', () => {
  expect(EVOLUCOES).toHaveLength(NIVEIS.length);
  const pecas = NIVEIS.map((_, i) => render(<Mascote nivel={i} />).container.querySelectorAll('path, rect, circle').length);
  for (let i = 1; i < pecas.length; i++) expect(pecas[i], `fase ${i}`).toBeGreaterThan(pecas[i - 1]);
});

describe('mapa', () => {
  beforeEach(() => useJogo.setState({ progresso: progressoInicial(), config: configuracoesPadrao() }));

  it('marca a ilha atual e avisa a evolução do Bugo uma vez só', () => {
    useJogo.setState({ progresso: { ...progressoInicial(), avaliacoes: [avaliacao(1)], xp: [{ data: '2026-12-01', xp: 900, motivo: 'teste' }] as never } });
    render(<Mapa />);
    expect(screen.getByRole('link', { current: 'step' }).textContent).toContain('Ilha 2');
    expect(screen.getByText(/O Bugo evoluiu! Agora ele tem um crachá de QA/)).toBeTruthy();
    expect(useJogo.getState().progresso.mapaVisto).toEqual({ ilha: 2, nivel: 1 });
    cleanup();
    render(<Mapa />);
    expect(screen.queryByText(/O Bugo evoluiu!/)).toBeNull();
  });

  it('com as 18 ilhas feitas, o Bugo fica na última', () => {
    useJogo.setState({ progresso: { ...progressoInicial(), avaliacoes: grade.ilhas.map((i) => avaliacao(i.numero)) } });
    render(<Mapa />);
    expect(screen.getByRole('link', { current: 'step' }).textContent).toContain('Ilha 18');
  });
});
