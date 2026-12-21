import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { parseGrade, parseRubrica, montarConteudoIlha, parseFontes } from '../app/src/conteudo/parse';
import { preencherTemplate } from '../app/src/ia/json';
import { promptAvaliador } from '../app/src/ia/servicos';
import { montarResultado } from '../app/src/jogo/avaliacao';
import { CorrecaoIASchema } from '../app/src/schemas';
import { RAIZ, ler, listar } from '../scripts/repo';
import { lerCasos, lerTemplates, variaveisDeclaradas } from './comum';

const t = lerTemplates();

describe('prompts versionados', () => {
  it.each(Object.entries(t))('%s declara versão e variáveis, e todas são preenchidas', (_nome, template) => {
    expect(template).toMatch(/versionado: v\d+/);
    const vars = variaveisDeclaradas(template);
    expect(vars.length).toBeGreaterThan(0);
    const preenchido = preencherTemplate(template, Object.fromEntries(vars.map((v) => [v, `VALOR_${v}`])));
    for (const v of vars) expect(preenchido).toContain(`VALOR_${v}`);
    expect(preenchido.replace('{{chave}}', '')).not.toMatch(/\{\{\w+\}\}/);
  });
  it('nenhum prompt usa termos proibidos para descrever a trilha', () => {
    for (const template of Object.values(t)) expect(template.toLowerCase()).not.toMatch(/somos uma pós-graduação|lato sensu|reconhecid[oa] pelo mec/);
  });
});

describe('avaliador (offline)', () => {
  const rubrica = parseRubrica(ler('conteudo/rubricas/padrao.yaml'));
  const conteudo = montarConteudoIlha(
    ler('conteudo/base/ilha-01/ilha.yaml'),
    listar('conteudo/base/ilha-01', (n) => n.startsWith('licao-')).map((arquivo) => ({ arquivo, yaml: ler(arquivo) })),
    parseFontes(ler('curadoria/fontes-verificadas.yaml')),
  );
  it('casos de eval são válidos e cobrem aprovação e reprovação', () => {
    const casos = lerCasos();
    expect(casos.map((c) => c.espera.aprovado).sort()).toEqual([false, true]);
  });
  it('o prompt montado leva rubrica, enunciado, entrega e respostas', () => {
    const caso = lerCasos()[0];
    const p = promptAvaliador(t, rubrica, conteudo.avaliacao, caso.entrega, conteudo.avaliacao.perguntasDecisao.map((pergunta, i) => ({ pergunta, resposta: caso.respostasDecisao[i] })));
    expect(p).toContain('"notaMinima": 6');
    expect(p).toContain('Loja Bugada');
    expect(p).toContain('CT03');
    expect(p).toContain('Manteria o caso CT03');
  });
  it('a correção de exemplo valida no schema e gera a nota ponderada', () => {
    const c = CorrecaoIASchema.parse(JSON.parse(readFileSync(join(RAIZ, 'evals/fixtures-correcao.json'), 'utf8')));
    const r = montarResultado({ rubrica, correcao: c, ilha: 1, tentativa: 1, hashEntrega: 'f'.repeat(64), corrigidoPor: 'fixture' });
    expect(r.nota).toBeCloseTo(Math.round((8 * 0.35 + 7.5 * 0.25 + 8 * 0.25 + 7 * 0.15) * 10) / 10);
    expect(r.aprovado).toBe(true);
  });
  it('a grade continua com 18 ilhas (sanidade)', () => {
    expect(parseGrade(ler('conteudo/grade.yaml')).ilhas).toHaveLength(18);
    expect(parse(ler('conteudo/rubricas/padrao.yaml')).criterios).toHaveLength(4);
  });
});
