import { describe, expect, it } from 'vitest';
import { respostaCorretaTexto, respostaPronta } from '../exercicios/Exercicio';
import promptReforco from '../ia/prompts/reforco.md?raw';
import { ilhasBase } from '../conteudo/repositorio';
import { ExercicioSchema, type ConteudoIlha, type Exercicio } from '../schemas';
import { desafiosDoDia } from './bugDoDia';
import { corrigir, type RegraMontada } from './corrigir';
import { somarDias } from './datas';
import { acharFalha, falhou, lerInteiro, saidaDoApp, saidaEsperada } from './miniApp';

type De<T extends Exercicio['tipo']> = Extract<Exercicio, { tipo: T }>;
const todos = Object.values(ilhasBase).flatMap((c) => c.licoes.flatMap((l) => l.exercicios));
const deTipo = <T extends Exercicio['tipo']>(tipo: T) => todos.filter((e): e is De<T> => e.tipo === tipo);
const base = { id: 'x', topico: 't', enunciado: 'Teste o app.', explicacao: 'Explicação do caso.' };
const app = {
  ...base,
  tipo: 'teste-o-app',
  app: 'Reserva',
  regras: ['De 1 a 6: Reservado.'],
  campos: [{ id: 'n', rotulo: 'Pessoas', tipo: 'numero' }],
  botao: 'Ok',
  esperado: [
    { quando: [{ campo: 'n', op: '<=', valor: 6 }], mostra: 'Reservado' },
    { quando: [], mostra: 'Recusado' },
  ],
  defeito: [{ quando: [{ campo: 'n', op: '=', valor: 6 }], mostra: 'Recusado' }],
} as const;
const erros = (e: unknown) => ExercicioSchema.safeParse(e).success;

describe('teste o app', () => {
  it('vale qualquer teste que revela o defeito, e só ele', () => {
    const ex = ExercicioSchema.parse(app) as De<'teste-o-app'>;
    expect(corrigir(ex, { tipo: 'teste-o-app', entrada: { n: 6 } })).toMatchObject({ correto: true, detalhe: 'O app mostrou “Recusado”, mas a regra pede “Reservado”.' });
    expect(corrigir(ex, { tipo: 'teste-o-app', entrada: { n: 7 } })).toMatchObject({ correto: false, pontuacao: 0 });
    expect(respostaCorretaTexto(ex)).toBe('um teste que falha é Pessoas: 6. O app mostra “Recusado”, e a regra pede “Reservado”.');
  });

  it('recusa conteúdo em que o defeito nunca aparece, sem caso final ou com condição trocada', () => {
    expect(erros(app)).toBe(true);
    expect(erros({ ...app, defeito: [{ quando: [{ campo: 'n', op: '=', valor: 7 }], mostra: 'Recusado' }] })).toBe(false);
    expect(erros({ ...app, esperado: [app.esperado[0], app.esperado[0]] })).toBe(false);
    expect(erros({ ...app, defeito: [{ quando: [{ campo: 'outro', op: '=', valor: 6 }], mostra: 'Recusado' }] })).toBe(false);
    expect(erros({ ...app, defeito: [{ quando: [{ campo: 'n', op: '=', valor: '6' }], mostra: 'Recusado' }] })).toBe(false);
  });

  it('todo app das lições falha em algum valor que dá para digitar no celular, e acerta na maioria', () => {
    const apps = deTipo('teste-o-app');
    expect(apps.length).toBeGreaterThanOrEqual(8);
    for (const ex of apps) {
      const e = acharFalha(ex)!;
      expect(Object.values(e).every((v) => typeof v === 'string' || v >= 0), ex.id).toBe(true);
      const numeros = Array.from({ length: 200 }, (_, i) => i);
      const entradas = ex.campos.reduce<Record<string, string | number>[]>((l, c) => l.flatMap((x) => (c.tipo === 'escolha' ? c.opcoes : numeros).map((v) => ({ ...x, [c.id]: v }))), [{}]);
      expect(entradas.every((x) => saidaDoApp(ex, x) && saidaEsperada(ex, x)), ex.id).toBe(true);
      const falhas = entradas.filter((x) => falhou(ex, x)).length / entradas.length;
      expect(falhas, ex.id).toBeGreaterThan(0);
      expect(falhas, ex.id).toBeLessThan(0.5);
    }
  });

  it('o campo aceita só número inteiro', () => {
    expect(['15', ' 7 ', '-1', '0'].map(lerInteiro)).toEqual([15, 7, -1, 0]);
    expect(['', 'abc', '1,5', '1.5', '1e3', '9999999999'].map(lerInteiro)).toEqual(Array(6).fill(undefined));
  });
});

describe('monte a tabela', () => {
  const ex = deTipo('monte-a-tabela')[0];
  const montar = (regras: RegraMontada[]) => corrigir(ex, { tipo: 'monte-a-tabela', regras });

  it('aceita as combinações em qualquer ordem', () => {
    expect(montar([...ex.regras].reverse())).toMatchObject({ correto: true, pontuacao: 1, detalhe: undefined });
  });

  it('aponta combinação que faltou e ação trocada', () => {
    const [a, b, c] = ex.regras;
    const trocada = { ...b, acao: ex.acoes.find((x) => x !== b.acao)! };
    expect(montar([a, trocada, c, c])).toMatchObject({ correto: false, pontuacao: 0.5, detalhe: 'Na sua tabela, combinações que faltaram: 1, ações trocadas: 1.' });
  });

  it('só dá para verificar com tudo preenchido', () => {
    const pronta = (regras: RegraMontada[]) => respostaPronta(ex, { tipo: 'monte-a-tabela', regras });
    expect(pronta(ex.regras)).toBe(true);
    expect(pronta([{ valores: [true, null], acao: ex.acoes[0] }, ...ex.regras.slice(1)])).toBe(false);
    expect(pronta([{ valores: [true, true], acao: null }, ...ex.regras.slice(1)])).toBe(false);
  });

  it('toda ação das lições é usada em alguma combinação', () => {
    for (const t of deTipo('monte-a-tabela')) expect(new Set(t.regras.map((r) => r.acao)), t.id).toEqual(new Set(t.acoes));
  });
});

describe('pegue a mentira', () => {
  it('só a resposta falsa vale, e a correção explica a que foi marcada', () => {
    for (const ex of deTipo('pegue-a-mentira')) {
      ex.conversa.forEach((c, mensagem) => expect(corrigir(ex, { tipo: 'pegue-a-mentira', mensagem })).toEqual({ correto: c.mentira, pontuacao: c.mentira ? 1 : 0, detalhe: c.porque }));
      expect(ExercicioSchema.safeParse({ ...ex, conversa: ex.conversa.map((c) => ({ ...c, mentira: true })) }).success).toBe(false);
    }
  });

  it('a mentira não fica sempre no mesmo lugar', () => {
    expect(new Set(deTipo('pegue-a-mentira').map((e) => e.conversa.findIndex((c) => c.mentira))).size).toBeGreaterThan(1);
  });
});

it('os exercícios interativos não mudam as perguntas do Bug do Dia', () => {
  const sem: Record<number, ConteudoIlha> = Object.fromEntries(
    Object.entries(ilhasBase).map(([n, c]) => [n, { ...c, licoes: c.licoes.map((l) => ({ ...l, exercicios: l.exercicios.filter((e) => !['teste-o-app', 'monte-a-tabela', 'pegue-a-mentira'].includes(e.tipo)) })) }]),
  );
  for (let i = 0; i < 60; i++) {
    const dia = somarDias('2026-12-20', i);
    expect(desafiosDoDia(dia, ilhasBase)).toEqual(desafiosDoDia(dia, sem));
  }
});

it('os exemplos do prompt de reforço seguem o schema', () => {
  const exemplos = promptReforco.split('\n').filter((l) => l.startsWith('{"id"')).map((l) => JSON.parse(l));
  expect(exemplos.map((e) => e.tipo)).toEqual(['teste-o-app', 'monte-a-tabela', 'pegue-a-mentira']);
  for (const e of exemplos) expect(ExercicioSchema.safeParse({ ...e, topico: 'valor-limite', explicacao: 'Uma explicação qualquer.' }).success, e.tipo).toBe(true);
});
