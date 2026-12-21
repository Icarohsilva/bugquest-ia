import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { gerarJSON, extrairJSON, preencherTemplate } from './json';
import { aplicarOrcamento, fontesReaproveitaveis } from './servicos';
import { estimar, custoUSD } from './custo';
import type { ProvedorIA } from './provedores/tipos';
import type { Fonte } from '../schemas';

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
