import { describe, expect, it, vi } from 'vitest';
import { embaralhar } from './aleatorio';
import { avaliarPromptOffline, corrigir } from './corrigir';
import { diasEntre, semanaISO, somarDias } from './datas';
import { dominioTopico, registrarTentativa } from './dominio';
import { nivelPorXP } from './niveis';
import { registrarEstudo, verificarOfensiva } from './ofensiva';
import { agendarErro, pendentes, responderRevisao } from './revisao';
import { atualizarVidas, MAX_VIDAS, RECARGA_MS } from './vidas';
import type { Exercicio, ReforcoIlha } from '../schemas';
import { ReforcoIlhaSchema } from '../schemas';
import { checarReforco } from '../conteudo/reforco';
import { grade, ilhasBase } from '../conteudo/repositorio';
import { mesclarPersistido, progressoInicial, useJogo } from '../estado/loja';
import { acharLicao, conteudoDaIlha, itensRevisao, lerReforcoLocal, licoesFeitas, reforcoDaIlha, resultadoAtual, revisoesPendentes } from '../estado/seletores';

describe('datas', () => {
  it('soma dias e calcula diferença', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(diasEntre('2026-12-20', '2026-12-25')).toBe(5);
  });
  it('calcula semana ISO na virada do ano', () => {
    expect(semanaISO(new Date(2027, 0, 1))).toBe('2026-W53');
    expect(semanaISO(new Date(2026, 11, 21))).toBe('2026-W52');
  });
});

describe('embaralhar', () => {
  it('é determinístico e nunca devolve a ordem original', () => {
    const itens = ['a', 'b', 'c', 'd'];
    expect(embaralhar(itens, 'x')).toEqual(embaralhar(itens, 'x'));
    for (const s of ['1', '2', '3', '4', '5', '6']) expect(embaralhar(itens, s)).not.toEqual(itens);
    expect([...embaralhar(itens, 'y')].sort()).toEqual(itens);
  });
});

const base = { id: 'x', topico: 't', enunciado: 'Enunciado', explicacao: 'Explicação longa' };

describe('corrigir', () => {
  it('múltipla escolha', () => {
    const ex = { ...base, tipo: 'multipla-escolha', opcoes: ['a', 'b'], correta: 1 } as Exercicio;
    expect(corrigir(ex, { tipo: 'multipla-escolha', opcao: 1 }).correto).toBe(true);
    expect(corrigir(ex, { tipo: 'multipla-escolha', opcao: 0 }).correto).toBe(false);
  });
  it('ordene dá pontuação parcial', () => {
    const ex = { ...base, tipo: 'ordene', itens: ['1', '2', '3', '4'] } as Exercicio;
    const r = corrigir(ex, { tipo: 'ordene', itens: ['1', '2', '4', '3'] });
    expect(r.correto).toBe(false);
    expect(r.pontuacao).toBe(0.5);
  });
  it('complete o gherkin rejeita distrator', () => {
    const ex = {
      ...base,
      tipo: 'complete-gherkin',
      funcionalidade: 'F',
      cenario: 'C',
      passos: [
        { palavra: 'Dado', texto: 'abc' },
        { palavra: 'Quando', texto: 'def' },
        { palavra: 'Então', texto: 'ghi' },
      ],
      distratores: [{ palavra: 'Então', texto: 'xyz' }],
    } as Exercicio;
    expect(corrigir(ex, { tipo: 'complete-gherkin', passos: ['Dado abc', 'Quando def', 'Então ghi'] }).correto).toBe(true);
    expect(corrigir(ex, { tipo: 'complete-gherkin', passos: ['Dado abc', 'Quando def', 'Então xyz'] }).correto).toBe(false);
  });
  it('julgue a IA exige marcar exatamente os itens com erro', () => {
    const ex = {
      ...base,
      tipo: 'julgue-a-ia',
      contexto: 'ctx',
      prompt: 'prompt',
      saidaIA: [
        { texto: 'certo', temErro: false, porque: 'ok!' },
        { texto: 'errado', temErro: true, porque: 'não!' },
        { texto: 'certo2', temErro: false, porque: 'ok!' },
      ],
    } as Exercicio;
    expect(corrigir(ex, { tipo: 'julgue-a-ia', marcados: [1] }).correto).toBe(true);
    expect(corrigir(ex, { tipo: 'julgue-a-ia', marcados: [1, 2] }).correto).toBe(false);
  });
  it('classifique e verdadeiro-falso', () => {
    const c = { ...base, tipo: 'classifique', categorias: ['A', 'B'], itens: [{ texto: 'x1', categoria: 'A' }, { texto: 'x2', categoria: 'B' }] } as Exercicio;
    expect(corrigir(c, { tipo: 'classifique', escolhas: { x1: 'A', x2: 'B' } }).correto).toBe(true);
    const v = { ...base, tipo: 'verdadeiro-falso', afirmacao: 'Afirmação', resposta: false } as Exercicio;
    expect(corrigir(v, { tipo: 'verdadeiro-falso', valor: false }).correto).toBe(true);
  });
  it('melhore o prompt offline usa critérios e acentos', () => {
    const ex = {
      ...base,
      tipo: 'melhore-o-prompt',
      promptOriginal: 'ruim',
      exemploMelhorado: 'x'.repeat(30),
      criterios: [
        { id: 'a', descricao: 'Critério A', palavrasChave: ['tabela'] },
        { id: 'b', descricao: 'Critério B', palavrasChave: ['inválido'] },
      ],
    } as Extract<Exercicio, { tipo: 'melhore-o-prompt' }>;
    const r = avaliarPromptOffline(ex, 'Gere casos invalidos em uma TABELA, com resultado esperado e contexto suficiente para revisão.');
    expect(r.atendidos).toEqual(['a', 'b']);
    expect(corrigir(ex, { tipo: 'melhore-o-prompt', texto: 'oi' }).correto).toBe(false);
    expect(corrigir(ex, { tipo: 'melhore-o-prompt', texto: 'x', notaIA: 8 }).correto).toBe(true);
  });
});

describe('vidas', () => {
  it('renova no dia seguinte e recarrega com o tempo', () => {
    const v = { quantidade: 1, dia: '2026-12-20', ultimaRecargaMs: 0 };
    expect(atualizarVidas(v, '2026-12-21', 10).quantidade).toBe(MAX_VIDAS);
    const hoje = { ...v, dia: '2026-12-21' };
    expect(atualizarVidas(hoje, '2026-12-21', RECARGA_MS * 2 + 5).quantidade).toBe(3);
    expect(atualizarVidas(hoje, '2026-12-21', RECARGA_MS * 10).quantidade).toBe(MAX_VIDAS);
  });
});

describe('ofensiva', () => {
  const zero = { atual: 0, recorde: 0, congelamentos: 0, congeladosUsados: [] as string[] };
  it('conta dias seguidos uma vez por dia', () => {
    let o = registrarEstudo(zero, '2026-12-20');
    o = registrarEstudo(o, '2026-12-20');
    o = registrarEstudo(o, '2026-12-21');
    expect(o.atual).toBe(2);
    expect(o.recorde).toBe(2);
  });
  it('usa congelamento quando pula um dia e zera sem ele', () => {
    const o = { ...zero, atual: 5, recorde: 5, ultimoDia: '2026-12-18', congelamentos: 1 };
    const congelado = verificarOfensiva(o, '2026-12-20');
    expect(congelado.atual).toBe(5);
    expect(congelado.congelamentos).toBe(0);
    expect(registrarEstudo(congelado, '2026-12-20').atual).toBe(6);
    expect(verificarOfensiva({ ...o, congelamentos: 0 }, '2026-12-20').atual).toBe(0);
  });
});

describe('revisão espaçada', () => {
  it('agenda, avança caixas e remove quando dominado', () => {
    let fila = agendarErro([], { ilha: 1, licao: 'l', exercicio: 'e' }, '2026-12-21');
    expect(pendentes(fila, '2026-12-21')).toHaveLength(1);
    for (let i = 0; i < 5; i++) fila = responderRevisao(fila, fila[0], true, '2026-12-21');
    expect(fila).toHaveLength(0);
  });
  it('erro volta para a caixa 0 para amanhã', () => {
    let fila = agendarErro([], { ilha: 1, licao: 'l', exercicio: 'e' }, '2026-12-21');
    fila = responderRevisao(fila, fila[0], false, '2026-12-21');
    expect(fila[0]).toMatchObject({ caixa: 0, proximaEm: '2026-12-22' });
  });
});

describe('domínio e níveis', () => {
  it('precisa de 3 tentativas e pesa as recentes', () => {
    let t = registrarTentativa({}, 'gherkin', false);
    expect(dominioTopico({ topicos: t, revisao: [] }, 'gherkin')).toBeNull();
    t = registrarTentativa(registrarTentativa(t, 'gherkin', true), 'gherkin', true);
    const pct = dominioTopico({ topicos: t, revisao: [] }, 'gherkin') as number;
    expect(pct).toBeGreaterThan(66);
  });
  it('níveis por XP', () => {
    expect(nivelPorXP(0).titulo).toContain('Estagiário');
    expect(nivelPorXP(900).titulo).toBe('QA Jr');
    expect(nivelPorXP(99999).proximo).toBeUndefined();
  });
});

describe('reforço', () => {
  const oficial = ilhasBase[1];
  const topico = oficial.licoes[0].exercicios[0].topico;
  const valido = (): ReforcoIlha => {
    const base = structuredClone(oficial.licoes[0]);
    base.id = 'reforco-x';
    base.exercicios.forEach((e, i) => {
      e.id = `rf1-${i + 1}`;
      e.topico = topico;
    });
    return { ilha: 1, geradoEm: '2026-12-21T10:00:00Z', topicos: [topico], licoes: [base] };
  };

  it('aceita um reforço válido', () => {
    const r = valido();
    expect(ReforcoIlhaSchema.safeParse(r).success).toBe(true);
    expect(checarReforco(r, oficial, grade)).toEqual([]);
  });
  it('exige o prefixo reforco- no id da lição', () => {
    const r = valido();
    r.licoes[0].id = 'extra-x';
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('reforco-');
  });
  it('rejeita exercício com tópico fora de r.topicos', () => {
    const r = valido();
    r.licoes[0].exercicios[0].topico = 'outro-topico';
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('rf1-1');
  });
  it('rejeita id de exercício que repete o da ilha oficial', () => {
    const r = valido();
    r.licoes[0].exercicios[0].id = oficial.licoes[0].exercicios[0].id;
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('repete');
  });
  it('rejeita ilha diferente da oficial', () => {
    const r = valido();
    r.ilha = 2;
    expect(checarReforco(r, oficial, grade).length).toBeGreaterThan(0);
    const r2 = valido();
    r2.licoes[0].ilha = 2;
    expect(checarReforco(r2, oficial, grade).length).toBeGreaterThan(0);
  });
  it('rejeita lição com 11 exercícios (máximo 10)', () => {
    const r = valido();
    const ex = structuredClone(r.licoes[0].exercicios);
    r.licoes[0].exercicios.push({ ...structuredClone(ex[0]), id: 'rf1-9' }, { ...structuredClone(ex[1]), id: 'rf1-10' }, { ...structuredClone(ex[2]), id: 'rf1-11' });
    expect(r.licoes[0].exercicios.length).toBeGreaterThan(10);
    expect(ReforcoIlhaSchema.safeParse(r).success).toBe(false);
  });
  it('exige 1 lição por tópico', () => {
    const r = valido();
    r.topicos = [topico, 'outro-topico'];
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('1 lição por tópico');
  });
  it('rejeita lição que mistura tópicos', () => {
    const r = valido();
    const outro = oficial.licoes.flatMap((l) => l.exercicios).find((e) => e.topico !== topico)!.topico;
    r.licoes[0].exercicios[0].topico = outro;
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('mistura tópicos');
  });
  it('exige que todo tópico escolhido seja coberto', () => {
    const r = valido();
    r.topicos = ['outro-topico'];
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('não é coberto');
  });
  it('rejeita tópico fora dos obrigatórios da ilha', () => {
    const r = valido();
    r.topicos = ['topico-inexistente'];
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('não está nos tópicos obrigatórios');
  });
  it('rejeita id de exercício repetido dentro do reforço', () => {
    const r = valido();
    r.licoes.push({ ...structuredClone(r.licoes[0]), id: 'reforco-y' });
    const outro = oficial.licoes.flatMap((l) => l.exercicios).find((e) => e.topico !== topico)!.topico;
    r.topicos = [topico, outro];
    r.licoes[1].exercicios.forEach((e) => (e.topico = outro));
    r.licoes[1].exercicios[0].id = r.licoes[0].exercicios[0].id;
    expect(checarReforco(r, oficial, grade).join('\n')).toContain('repete um id do próprio reforço');
  });
  it('rejeita tópicos duplicados em topicos', () => {
    const r = valido();
    r.licoes.push({ ...structuredClone(r.licoes[0]), id: 'reforco-y' });
    r.topicos = [topico, topico];
    const res = ReforcoIlhaSchema.safeParse(r);
    expect(res.success).toBe(false);
    expect(JSON.stringify(res.error?.issues)).toContain('tópicos repetidos');
  });
});

describe('estado e seletores do reforço', () => {
  const oficial = ilhasBase[1];
  const topico = oficial.licoes[0].exercicios[0].topico;
  const reforcoCom = (geradoEm: string): ReforcoIlha => ({
    ilha: 1,
    geradoEm,
    topicos: [topico],
    licoes: [{ ...structuredClone(oficial.licoes[0]), id: 'reforco-x', exercicios: oficial.licoes[0].exercicios.map((e, i) => ({ ...structuredClone(e), id: `rx-${i + 1}`, topico })) }],
  });
  const fonte = oficial.fontes[0];
  const sem = { ilhasGeradas: {}, fontesAtualizadas: {} };

  it('conteudoDaIlha sobrepõe as fontes atualizadas sem trocar as lições', () => {
    const f = { ...fonte, titulo: 'Fonte nova' };
    const c = conteudoDaIlha(1, { ilhasGeradas: {}, fontesAtualizadas: { 1: { fontes: [f], atualizadoEm: '2026-12-21' } } }, {})!;
    expect(c.fontes).toEqual([f]);
    expect(c.licoes).toBe(ilhasBase[1].licoes);
    expect(conteudoDaIlha(1, sem, {})!.fontes).toBe(ilhasBase[1].fontes);
  });
  it('reforcoDaIlha prefere o mais recente por geradoEm', () => {
    const antigo = reforcoCom('2026-01-01T00:00:00Z');
    const novo = reforcoCom('2026-06-01T00:00:00Z');
    expect(reforcoDaIlha(1, { reforcos: { 1: antigo } }, { 1: novo })).toBe(novo);
    expect(reforcoDaIlha(1, { reforcos: { 1: novo } }, { 1: antigo })).toBe(novo);
    expect(reforcoDaIlha(1, { reforcos: {} }, {})).toBeUndefined();
    expect(reforcoDaIlha(1, { reforcos: { 1: antigo } }, {})).toBe(antigo);
  });
  it('reforcoDaIlha compara instantes, não o texto de geradoEm', () => {
    const escolhe = (a: string, b: string) => reforcoDaIlha(1, { reforcos: { 1: reforcoCom(a) } }, { 1: reforcoCom(b) })!.geradoEm;
    // mesmo dia
    expect(escolhe('2026-12-21T00:00:00Z', '2026-12-21T15:00:00Z')).toBe('2026-12-21T15:00:00Z');
    expect(escolhe('2026-12-21T15:00:00Z', '2026-12-21T00:00:00Z')).toBe('2026-12-21T15:00:00Z');
    // fuso: 10:00-03:00 é 13:00Z, mais novo que 12:00Z
    expect(escolhe('2026-12-21T10:00:00-03:00', '2026-12-21T12:00:00Z')).toBe('2026-12-21T10:00:00-03:00');
    expect(escolhe('2026-12-21T12:00:00Z', '2026-12-21T10:00:00-03:00')).toBe('2026-12-21T10:00:00-03:00');
  });
  const item = (licao: string, exercicio: string, ilha = 1) => ({ ilha, licao, exercicio, caixa: 0, proximaEm: '2026-12-21' });

  it('salvarReforco remove da revisão os exercícios de reforço que deixaram de existir', () => {
    const oficialItem = item(oficial.licoes[0].id, oficial.licoes[0].exercicios[0].id);
    const mantido = item('reforco-x', 'rx-1');
    const outraIlha = item('reforco-x', 'sumiu', 2);
    const revisao = [oficialItem, mantido, item('reforco-x', 'sumiu'), item('reforco-antigo', 'rx-2'), outraIlha];
    useJogo.setState({ progresso: { ...progressoInicial(), revisao } });
    useJogo.getState().salvarReforco(reforcoCom('2026-12-21T10:00:00Z'));
    expect(useJogo.getState().progresso.revisao).toEqual([oficialItem, mantido, outraIlha]);
  });
  it('itens que não dá para abrir não ocupam vagas da fila nem contam no aviso', () => {
    const orfaos = Array.from({ length: 12 }, (_, i) => ({ ...item('reforco-x', `sumiu-${i}`), proximaEm: '2026-12-01' }));
    const bom = item(oficial.licoes[0].id, oficial.licoes[0].exercicios[0].id);
    const doReforco = item('reforco-x', 'rx-1');
    const p = { ...progressoInicial(), revisao: [...orfaos, bom, doReforco] };
    const locaisReforco = { 1: reforcoCom('2026-12-21T10:00:00Z') };
    expect(pendentes(itensRevisao(p, {}, locaisReforco), '2026-12-21', 10)).toEqual([bom, doReforco]);
    expect(revisoesPendentes(p, {}, locaisReforco, '2026-12-21')).toBe(2);
    expect(revisoesPendentes(p, {}, {}, '2026-12-21')).toBe(1);
  });
  it('resultado de um reforço anterior não vale para o reforço novo', () => {
    const r = { melhorPontuacao: 1, vezes: 1, ultimaEm: '2026-12-21', concluidaEm: '2026-12-21T10:00:00.000Z', perfeita: true };
    expect(resultadoAtual(r, '2026-12-21T09:00:00Z')).toBe(r);
    expect(resultadoAtual(r, '2026-12-21T11:00:00Z')).toBeUndefined();
    expect(resultadoAtual(undefined, '2026-12-21T11:00:00Z')).toBeUndefined();
    // sem horário salvo, vale o dia
    const semHora = { ...r, concluidaEm: undefined };
    expect(resultadoAtual(semHora, '2026-12-22T00:00:00Z')).toBeUndefined();
    expect(resultadoAtual(semHora, '2026-12-20T00:00:00Z')).toBe(semHora);
  });
  it('concluirLicao não herda nota nem 💎 de um reforço anterior', () => {
    const anterior = { melhorPontuacao: 1, vezes: 1, ultimaEm: '2026-01-01', concluidaEm: '2026-01-01T10:00:00.000Z', perfeita: true };
    useJogo.setState({ progresso: { ...progressoInicial(), licoes: { '1:reforco-x': anterior } } });
    const concluir = () => useJogo.getState().concluirLicao({ ilha: 1, licao: 'reforco-x', pontuacao: 0.5, perfeita: false, minutos: 1, desde: '2026-06-01T00:00:00Z' });
    concluir();
    const novo = useJogo.getState().progresso.licoes['1:reforco-x'];
    expect(novo).toMatchObject({ melhorPontuacao: 0.5, perfeita: false, vezes: 2 });
    expect(resultadoAtual(novo, '2026-06-01T00:00:00Z')).toBe(novo);
  });
  it('acharLicao acha lição oficial e de reforço', () => {
    const p = { ...sem, reforcos: { 1: reforcoCom('2026-01-01T00:00:00Z') } };
    expect(acharLicao(1, 'reforco-x', p, {}, {})?.id).toBe('reforco-x');
    expect(acharLicao(1, oficial.licoes[0].id, p, {}, {})).toBe(oficial.licoes[0]);
    expect(acharLicao(1, 'nao-existe', p, {}, {})).toBeUndefined();
  });
  it('licoesFeitas ignora chaves de reforço', () => {
    const licoes = { [`1:reforco-x`]: { melhorPontuacao: 1, vezes: 1, ultimaEm: '2026-12-21', perfeita: true } };
    expect(licoesFeitas({ licoes }, oficial)).toBe(0);
  });
  it('lerReforcoLocal ignora JSON inválido ou fora do schema, com aviso', () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(lerReforcoLocal('não é json', 'x')).toBeUndefined();
    expect(lerReforcoLocal('{}', 'y')).toBeUndefined();
    expect(aviso).toHaveBeenCalledTimes(2);
    expect(String(aviso.mock.calls[0][0])).toContain('x');
    expect(String(aviso.mock.calls[1][0])).toContain('y');
    aviso.mockRestore();
    const r = reforcoCom('2026-01-01T00:00:00Z');
    expect(lerReforcoLocal(JSON.stringify(r), 'z')).toEqual(r);
  });
  it('mesclarPersistido completa progresso antigo sem reforcos/fontesAtualizadas', () => {
    const atual = { progresso: progressoInicial(), perfil: null };
    const { reforcos: _r, fontesAtualizadas: _f, ...antigo } = progressoInicial();
    const m = mesclarPersistido({ perfil: null, progresso: antigo }, atual) as typeof atual & { progresso: ReturnType<typeof progressoInicial> };
    expect(m.progresso.reforcos).toEqual({});
    expect(m.progresso.fontesAtualizadas).toEqual({});
    expect(m.progresso.xp).toEqual([]);
    expect((mesclarPersistido(undefined, atual) as typeof atual).progresso).toEqual(atual.progresso);
  });
});
