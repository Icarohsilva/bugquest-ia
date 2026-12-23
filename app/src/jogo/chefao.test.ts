import { beforeEach, describe, expect, it } from 'vitest';
import { ilhasBase } from '../conteudo/repositorio';
import { mesclarPersistido, progressoInicial, useJogo } from '../estado/loja';
import { batalhaInicial, CHEFOES, ESCUDOS, golpear, PERGUNTAS_DA_BATALHA, perguntasDoChefao, situacao, xpDoChefao, type Batalha } from './chefao';
import { CONQUISTAS } from './conquistas';

const jogar = (respostas: boolean[]) => respostas.reduce(golpear, batalhaInicial());
const id = (p: { licao: string; exercicio: { id: string } }) => `${p.licao}:${p.exercicio.id}`;

describe('batalha', () => {
  it('cada acerto tira 1 de vida, e do terceiro seguido em diante tira 2', () => {
    expect([1, 2, 3, 4].map((n) => jogar(Array(n).fill(true)).vida)).toEqual([9, 8, 6, 4]);
  });

  it('errar quebra um escudo, zera a sequência e não mexe na vida do chefão', () => {
    expect(jogar([true, true, true, false])).toEqual({ vida: 6, escudos: 2, sequencia: 0, acertos: 3, erros: 1 });
  });

  it('vence com 6 acertos seguidos e perde no terceiro erro', () => {
    expect(situacao(jogar(Array(5).fill(true)))).toBe('lutando');
    expect(situacao(jogar(Array(6).fill(true)))).toBe('venceu');
    expect(situacao(jogar([false, false]))).toBe('lutando');
    expect(situacao(jogar([false, false, false]))).toBe('perdeu');
  });

  it('depois do fim, nada muda', () => {
    const perdida = jogar([false, false, false]);
    expect(golpear(perdida, true)).toEqual(perdida);
  });

  it('toda batalha possível acaba dentro das perguntas sorteadas', () => {
    const maisLonga = (b: Batalha): number => (situacao(b) !== 'lutando' ? 0 : 1 + Math.max(maisLonga(golpear(b, true)), maisLonga(golpear(b, false))));
    expect(maisLonga(batalhaInicial())).toBe(PERGUNTAS_DA_BATALHA);
  });
});

describe('perguntas do chefão', () => {
  const ilhas = Object.values(ilhasBase);

  it('as 18 ilhas têm chefão com nome próprio e perguntas suficientes, sem repetir e sem depender de IA', () => {
    expect(ilhas).toHaveLength(18);
    expect(new Set(Object.values(CHEFOES).map((c) => c.nome)).size).toBe(18);
    for (const c of ilhas) {
      const p = perguntasDoChefao(c, [], `aluno:${c.ilha}:0`);
      expect(CHEFOES[c.ilha], `ilha ${c.ilha}`).toBeDefined();
      expect(new Set(p.map(id)).size, `ilha ${c.ilha}`).toBe(PERGUNTAS_DA_BATALHA);
      expect(p.some((x) => x.exercicio.tipo === 'melhore-o-prompt')).toBe(false);
      expect(new Set(p.map((x) => x.licao)).size, `ilha ${c.ilha}: passa por todas as lições`).toBe(Math.min(c.licoes.length, PERGUNTAS_DA_BATALHA));
    }
  });

  it('a mesma tentativa repete o sorteio, e a próxima traz outras perguntas', () => {
    const sorteio = (n: number) => perguntasDoChefao(ilhasBase[1], [], `aluno:1:${n}`).map(id);
    expect(sorteio(0)).toEqual(sorteio(0));
    expect(sorteio(1)).not.toEqual(sorteio(0));
  });

  it('dentro da lição, o que está na revisão vem primeiro', () => {
    const l = ilhasBase[1].licoes[2];
    for (const e of l.exercicios.filter((x) => x.tipo !== 'melhore-o-prompt')) {
      const revisao = [{ ilha: 1, licao: l.id, exercicio: e.id, caixa: 0, proximaEm: '2026-12-23' }];
      expect(perguntasDoChefao(ilhasBase[1], revisao, 'aluno:1:0').map(id)).toContain(`${l.id}:${e.id}`);
      // O mesmo id em outra ilha não conta.
      expect(perguntasDoChefao(ilhasBase[1], [{ ...revisao[0], ilha: 2 }], 'aluno:1:0')).toEqual(perguntasDoChefao(ilhasBase[1], [], 'aluno:1:0'));
    }
  });
});

describe('resultado guardado', () => {
  beforeEach(() => useJogo.setState({ progresso: progressoInicial(), notificacoes: [] }));
  const p = () => useJogo.getState().progresso;
  const terminar = (venceu: boolean, erros: number, ilha = 1) => useJogo.getState().terminarChefao({ ilha, venceu, erros, minutos: 3 });

  it('derrota conta a tentativa e o estudo do dia, sem XP nem conquista', () => {
    expect(terminar(false, 3)).toBe(0);
    expect(p().chefoes[1]).toMatchObject({ tentativas: 1, vencidoEm: undefined });
    expect(p().ofensiva.atual).toBe(1);
    expect(p().xp).toEqual([]);
    expect(p().conquistas).toEqual({});
  });

  it('dá XP cheio na primeira vitória, menos nas revanches, e o bônus sem erros uma vez só', () => {
    expect([terminar(true, 1), terminar(true, 0), terminar(true, 0), terminar(false, ESCUDOS)]).toEqual([50, 30, 10, 0]);
    expect(p().chefoes[1]).toMatchObject({ tentativas: 4, semErros: true });
    expect(p().chefoes[1].vencidoEm).toBeTruthy();
    expect(xpDoChefao(undefined, true)).toBe(70);
  });

  it('desbloqueia as conquistas de chefão nas quantidades certas', () => {
    terminar(true, 1);
    expect(Object.keys(p().conquistas)).toEqual(['chefao-1']);
    for (let i = 2; i <= 18; i++) {
      terminar(true, 1, i);
      expect(!!p().conquistas['chefao-9'], `ilha ${i}`).toBe(i >= 9);
      expect(!!p().conquistas['chefao-18'], `ilha ${i}`).toBe(i === 18);
    }
    expect(p().conquistas['chefao-sem-erros']).toBeUndefined();
    terminar(true, 0);
    expect(p().conquistas['chefao-sem-erros']).toBeTruthy();
  });

  it('responder não gasta vidas nem dá XP; o erro vai para a revisão', () => {
    const l = ilhasBase[1].licoes[0];
    const vidas = p().vidas.quantidade;
    useJogo.getState().responderChefao({ ilha: 1, licao: l.id, exercicio: l.exercicios[0], acertou: false });
    useJogo.getState().responderChefao({ ilha: 1, licao: l.id, exercicio: l.exercicios[1], acertou: true });
    expect(p().vidas.quantidade).toBe(vidas);
    expect(p().xp).toEqual([]);
    expect(p().revisao.map((r) => r.exercicio)).toEqual([l.exercicios[0].id]);
    expect(p().topicos[l.exercicios[0].topico].tentativas[0]).toBe(0);
  });

  it('progresso salvo antes do chefão continua valendo', () => {
    const { chefoes: _, ...antigo } = progressoInicial();
    const novo = mesclarPersistido({ progresso: { ...antigo, licoes: { '1:x': {} } } }, { progresso: progressoInicial() });
    expect(novo.progresso.chefoes).toEqual({});
    expect(novo.progresso.licoes).toEqual({ '1:x': {} });
    for (const c of CONQUISTAS) expect(() => c.checar(antigo as never), c.id).not.toThrow();
  });

});
