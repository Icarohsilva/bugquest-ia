import { describe, expect, it } from 'vitest';
import { progressoInicial, useJogo } from '../estado/loja';
import { CONQUISTAS, SEGREDOS, temScript } from './conquistas';

describe('conquistas secretas', () => {
  it('cada bug escondido tem uma conquista secreta com dica, e nenhuma vem desbloqueada', () => {
    const secretas = CONQUISTAS.filter((c) => c.secreta);
    expect(secretas.map((c) => c.id).sort()).toEqual([...SEGREDOS].sort());
    for (const c of secretas) {
      expect(c.dica?.length).toBeGreaterThan(10);
      expect(c.checar(progressoInicial())).toBe(false);
    }
    expect(CONQUISTAS.filter((c) => !c.secreta).every((c) => !c.dica)).toBe(true);
  });

  it('achar um segredo desbloqueia a conquista uma vez só, com aviso de conquista secreta', () => {
    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    const jogo = () => useJogo.getState();
    jogo().acharSegredo('segredo-url');
    jogo().acharSegredo('segredo-url');
    expect(jogo().progresso.segredosAchados).toEqual(['segredo-url']);
    expect(jogo().progresso.conquistas['segredo-url']).toBeDefined();
    const avisos = jogo().notificacoes.filter((n) => n.titulo.startsWith('Conquista secreta:'));
    expect(avisos).toHaveLength(1);
  });

  it('ignora ids que não são segredos', () => {
    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    useJogo.getState().acharSegredo('primeira-licao' as never);
    expect(useJogo.getState().progresso.segredosAchados).toEqual([]);
    expect(useJogo.getState().progresso.conquistas).toEqual({});
  });

  it('escrever <script> no diário ou num relato da caçada acha o segredo (e o texto fica salvo como texto)', () => {
    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    useJogo.getState().anotarDiario('Hoje testei <script>alert(1)</script> no campo');
    expect(useJogo.getState().progresso.diario[0].texto).toBe('Hoje testei <script>alert(1)</script> no campo');
    expect(useJogo.getState().progresso.segredosAchados).toEqual(['segredo-xss']);

    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    useJogo.getState().registrarRelato({ titulo: 'Busca com <SCRIPT src=x>', passos: 'colar no campo', esperado: 'texto', obtido: 'texto' });
    expect(useJogo.getState().progresso.segredosAchados).toEqual(['segredo-xss']);
  });

  it('temScript reconhece variações e não confunde texto comum', () => {
    expect(temScript('<script>')).toBe(true);
    expect(temScript('< ScRiPt type="x">')).toBe(true);
    expect(temScript('<img src=x onerror=alert(1)>')).toBe(true);
    expect(temScript('Estudei JavaScript e TypeScript hoje')).toBe(false);
    expect(temScript('a < b e script de teste')).toBe(false);
  });
});

describe('rota de endereço inexistente', () => {
  it('vai para "não encontrada" só quando o endereço não existe', async () => {
    const { lerRota } = await import('../rotas');
    expect(lerRota('#/')).toEqual({ tela: 'mapa' });
    expect(lerRota('')).toEqual({ tela: 'mapa' });
    expect(lerRota('#/mentor')).toEqual({ tela: 'mentor' });
    expect(lerRota('#/nao-existe')).toEqual({ tela: 'nao-encontrada' });
    expect(lerRota('#/ilha/99')).toEqual({ tela: 'mapa' });
  });
});
