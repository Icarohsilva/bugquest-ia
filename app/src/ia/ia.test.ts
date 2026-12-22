import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { gerarJSON, extrairJSON, preencherTemplate } from './json';
import { aplicarOrcamento, conferirRelatos, fontesReaproveitaveis, gerarReforco, promptCacada, promptReforco } from './servicos';
import { TEMPLATES } from './templates';
import { grade, ilhasBase } from '../conteudo/repositorio';
import { estimar, custoUSD } from './custo';
import type { ProvedorIA } from './provedores/tipos';
import type { Fonte, Licao } from '../schemas';

const fonte = (id: string, preco: number, extra: Partial<Fonte> = {}): Fonte => ({
  id,
  titulo: `Fonte ${id}`,
  plataforma: 'P',
  url: `https://exemplo.org/${id}`,
  idioma: 'pt-BR',
  tipo: 'curso',
  duracao: '1h',
  precoBRL: preco,
  temCertificado: true,
  verificadoEm: '2026-12-01',
  motivo: 'motivo bem explicado',
  ilhas: [2],
  ...extra,
});

describe('extração de JSON', () => {
  it('lê bloco ```json e texto solto', () => {
    expect(extrairJSON('oi\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extrairJSON('Resultado: [1,2] fim')).toEqual([1, 2]);
    expect(() => extrairJSON('sem json')).toThrow();
  });
  it('preenche template e remove o comentário de cabeçalho', () => {
    expect(preencherTemplate('<!-- cabeçalho -->\nOlá {{nome}} {{outro}}', { nome: 'Ana' })).toBe('Olá Ana {{outro}}');
  });
});

describe('gerarJSON', () => {
  it('tenta de novo enviando os erros de validação', async () => {
    const respostas = ['```json\n{"n": "x"}\n```', '```json\n{"n": 3}\n```'];
    const gerarTexto = vi.fn(async () => ({ texto: respostas.shift() as string, modelo: 'm', tokensEntrada: 10, tokensSaida: 5, buscasWeb: 0 }));
    const provedor: ProvedorIA = { id: 'ollama', nome: 'teste', modelo: 'm', suportaPesquisaWeb: false, gerarTexto };
    const r = await gerarJSON(provedor, { sistema: 's', mensagem: 'm' }, z.object({ n: z.number() }));
    expect(r.dados.n).toBe(3);
    expect(gerarTexto).toHaveBeenCalledTimes(2);
    expect((gerarTexto.mock.calls[1] as unknown as [{ mensagem: string }])[0].mensagem).toContain('NÃO PASSOU NA VALIDAÇÃO');
  });
});

describe('curadoria', () => {
  it('respeita o orçamento e prefere grátis', () => {
    const r = aplicarOrcamento([fonte('a', 0), fonte('b', 60), fonte('c', 30), fonte('d', 50)], 85);
    expect(r.map((f) => f.id).sort()).toEqual(['a', 'c', 'd']);
    expect(r.reduce((s, f) => s + f.precoBRL, 0)).toBeLessThanOrEqual(85);
  });
  it('reaproveita só fontes recentes, da ilha e no idioma', () => {
    const prefs = { orcamento: 0, idiomas: 'pt-BR' as const, formatos: { video: true, texto: true, cursoComCertificado: true }, aceitaSemCertificado: true };
    const lista = [fonte('ok', 0), fonte('velha', 0, { verificadoEm: '2026-01-01' }), fonte('ingles', 0, { idioma: 'en' }), fonte('paga', 10), fonte('outra-ilha', 0, { ilhas: [5] })];
    expect(fontesReaproveitaveis(lista, 2, prefs, '2026-12-21').map((f) => f.id)).toEqual(['ok']);
  });
});

describe('custo', () => {
  it('calcula custo da Anthropic e não inventa preço de outros', () => {
    expect(custoUSD('anthropic', 'claude-opus-5-5', 1_000_000, 1_000_000)).toBe(24);
    expect(custoUSD('openai', 'qualquer', 1000, 1000)).toBeNull();
    expect(custoUSD('ollama', 'x', 1000, 1000)).toBe(0);
    expect(estimar('anthropic', 'claude-haiku-5-5', 'x'.repeat(3500), 1000, 5).brl).toBeCloseTo(((1000 * 0.1 + 1000 * 0.5) / 1e6) * 5);
  });
});

describe('reforço', () => {
  const oficial = ilhasBase[1];
  const ilhaGrade = grade.ilhas.find((i) => i.numero === 1)!;
  const topico = 'pensamento-critico-ia';
  const topicos = [{ id: topico, titulo: 'Pensamento crítico sobre respostas de IA', pct: 40 }];
  const perfil = { nivel: 'iniciante', objetivo: 'QA' };
  const base = oficial.licoes.find((l) => l.id === 'pensamento-critico-ia') as Licao;
  const licaoReforco = (prefixo: string, topicoEx = topico) => ({
    ...base,
    id: `reforco-${topico}`,
    exercicios: base.exercicios.map((e, i) => ({ ...e, id: `${prefixo}-${i}`, topico: topicoEx })),
  });
  const reforcoJSON = (licao: unknown) => '```json\n' + JSON.stringify({ ilha: 1, geradoEm: '2000-01-01T00:00:00.000Z', topicos: [topico], licoes: [licao] }) + '\n```';
  const resp = (texto: string) => ({ texto, modelo: 'm', tokensEntrada: 10, tokensSaida: 5, buscasWeb: 0 });
  const args = (provedor: ProvedorIA) => ({ provedor, templates: TEMPLATES, grade, oficial, topicos, perfil, hoje: '2026-12-21', exemploLicao: base });

  it('tenta de novo quando a IA usa tópico não pedido ou id repetido da ilha oficial', async () => {
    const respostas = [reforcoJSON(licaoReforco('rf1', 'principios-de-teste')), reforcoJSON(licaoReforco('rf1'))];
    const gerarTexto = vi.fn(async () => resp(respostas.shift() as string));
    const provedor: ProvedorIA = { id: 'ollama', nome: 'teste', modelo: 'modelo-x', suportaPesquisaWeb: false, gerarTexto };
    const r = await gerarReforco(args(provedor));
    expect(gerarTexto).toHaveBeenCalledTimes(2);
    expect((gerarTexto.mock.calls[1] as unknown as [{ mensagem: string }])[0].mensagem).toContain('principios-de-teste');
    expect(r.reforco.modelo).toBe('modelo-x');
    expect(r.reforco.topicos).toEqual([topico]);
    expect(r.reforco.geradoEm).not.toBe('2000-01-01T00:00:00.000Z');
    expect(r.respostas).toHaveLength(2);
  });

  it('falha com clareza depois de 3 tentativas com id colidindo com a ilha oficial', async () => {
    const colide = reforcoJSON(licaoReforco('x')).replace('"x-0"', JSON.stringify(oficial.licoes[0].exercicios[0].id));
    const gerarTexto = vi.fn(async () => resp(colide));
    const provedor: ProvedorIA = { id: 'ollama', nome: 'teste', modelo: 'm', suportaPesquisaWeb: false, gerarTexto };
    await expect(gerarReforco(args(provedor))).rejects.toThrow();
    expect(gerarTexto).toHaveBeenCalledTimes(3);
  });

  it('exige que os tópicos devolvidos sejam iguais aos pedidos', async () => {
    const outro = JSON.parse(reforcoJSON(licaoReforco('rf2')).replace(/```json\n|\n```/g, ''));
    outro.topicos = ['principios-de-teste'];
    outro.licoes[0].exercicios.forEach((e: { topico: string }) => (e.topico = 'principios-de-teste'));
    const gerarTexto = vi.fn(async () => resp('```json\n' + JSON.stringify(outro) + '\n```'));
    const provedor: ProvedorIA = { id: 'ollama', nome: 'teste', modelo: 'm', suportaPesquisaWeb: false, gerarTexto };
    await expect(gerarReforco(args(provedor))).rejects.toThrow();
    expect(gerarTexto).toHaveBeenCalledTimes(3);
  });

  it('o prompt traz tópico, lições oficiais e proíbe a Loja Bugada', () => {
    const p = promptReforco({ templates: TEMPLATES, ilhaGrade, topicos, licoesOficiais: oficial.licoes.map((l) => ({ titulo: l.titulo, resumo: l.resumo ?? '' })), perfil, hoje: '2026-12-21', exemploLicao: base });
    expect(p).toContain(topicos[0].titulo);
    for (const l of oficial.licoes) expect(p).toContain(l.titulo);
    expect(p).not.toMatch(/\{\{\w+\}\}/);
    const linhas = p.split('\n').filter((l) => l.includes('Loja Bugada'));
    expect(linhas.length).toBeGreaterThan(0);
    for (const l of linhas) expect(l.toLowerCase()).toContain('nunca');
    expect(p).toMatch(/biblioteca/);
    expect(p).not.toMatch(/pós-graduação(?! nem)/);
  });
});

describe('caçada na Loja Bugada', () => {
  const gabarito = [
    { id: 'd-a', regra: 'RN01', onde: 'api', descricao: 'Defeito A' },
    { id: 'd-b', regra: 'RN02', onde: 'web', descricao: 'Defeito B' },
  ];
  const relatos = [{ id: 'r1', titulo: 'Busca', passos: 'buscar cafe', esperado: 'achar Café', obtido: 'nada', regra: 'RN01', criadoEm: '2026-12-22T00:00:00Z' }];

  it('o prompt leva a especificação, o gabarito e os relatos como dado, com a regra de não dar spoiler', () => {
    const p = promptCacada(TEMPLATES, gabarito, 'RN01. A busca não diferencia maiúsculas.', relatos);
    expect(p).toContain('RN01. A busca não diferencia maiúsculas.');
    expect(p).toContain('"id": "d-b"');
    expect(p).toContain('<<<RELATOS');
    expect(p).toContain('"passos": "buscar cafe"');
    expect(p).not.toContain('criadoEm');
    expect(p).toMatch(/NUNCA cite, descreva nem dê pista de defeitos do gabarito que não foram confirmados/);
    expect(p).not.toMatch(/\{\{\w+\}\}/);
  });

  it('pede de novo quando a IA inventa um defeito ou esquece um relato', async () => {
    const respostas = [
      '```json\n{"resultados":[{"relato":"r1","defeito":"inventado","comentario":"Bateu certinho."}]}\n```',
      '```json\n{"resultados":[{"relato":"r1","defeito":"d-a","comentario":"Bateu certinho."}]}\n```',
    ];
    const gerarTexto = vi.fn(async () => ({ texto: respostas.shift() as string, modelo: 'm', tokensEntrada: 10, tokensSaida: 5, buscasWeb: 0 }));
    const provedor: ProvedorIA = { id: 'ollama', nome: 'teste', modelo: 'm', suportaPesquisaWeb: false, gerarTexto };
    const { dados } = await conferirRelatos({ provedor, templates: TEMPLATES, gabarito, especificacao: 'spec', relatos });
    expect(dados.resultados).toEqual([{ relato: 'r1', defeito: 'd-a', comentario: 'Bateu certinho.' }]);
    expect((gerarTexto.mock.calls[1] as unknown as [{ mensagem: string }])[0].mensagem).toContain('"inventado" não é id de nenhum defeito');
  });
});
