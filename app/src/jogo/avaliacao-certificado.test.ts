import { describe, expect, it } from 'vitest';
import type { EnunciadoAvaliacao, Rubrica } from '../schemas';
import { CertificadoSchema } from '../schemas';
import { enunciadoDoAluno, hashDaEntrega, montarResultado, notaPonderada, tentativasHoje } from './avaliacao';
import { criarCertificado, FRASE_OBRIGATORIA, svgCertificado, textoPost, urlLinkedIn } from './certificado';
import { gerarICS } from './ics';
import { jsonEstavel } from './hash';

const rubrica: Rubrica = {
  id: 'padrao',
  titulo: 'R',
  notaMinima: 6,
  criterios: [
    { id: 'a', nome: 'A', peso: 35, descricao: 'descrição a', niveis: [{ nota: 0, descricao: 'zero' }, { nota: 10, descricao: 'dez!' }] },
    { id: 'b', nome: 'B', peso: 65, descricao: 'descrição b', niveis: [{ nota: 0, descricao: 'zero' }, { nota: 10, descricao: 'dez!' }] },
  ],
};

describe('avaliação', () => {
  it('nota ponderada pelos pesos', () => {
    expect(notaPonderada(rubrica, { a: 10, b: 5 })).toBe(6.8);
    expect(() => notaPonderada(rubrica, { a: 10 })).toThrow(/b/);
  });
  it('sorteia variáveis de forma estável por aluno', () => {
    const e = {
      ilha: 1,
      titulo: 'T {{x}}',
      contexto: 'Contexto {{x}}',
      requisitos: ['Req {{x}}'],
      restricoes: [],
      entregaveis: ['Entregável'],
      criteriosAceite: ['c1 longo', 'c2 longo'],
      variaveis: { x: ['um', 'dois', 'três', 'quatro'] },
      perguntasDecisao: ['pergunta 1 longa', 'pergunta 2 longa'],
      rubrica: 'padrao',
    } satisfies EnunciadoAvaliacao;
    const a = enunciadoDoAluno(e, 'aluno-1');
    expect(a.contexto).toBe(enunciadoDoAluno(e, 'aluno-1').contexto);
    expect(a.contexto).not.toContain('{{');
    const variados = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((s) => enunciadoDoAluno(e, s).titulo));
    expect(variados.size).toBeGreaterThan(1);
  });
  it('resultado aprova com nota mínima e conta tentativas do dia', async () => {
    const hash = await hashDaEntrega({ ilha: 1, texto: 't', arquivos: [], link: '', respostasDecisao: [] });
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    const r = montarResultado({ rubrica, correcao: { notasPorCriterio: { a: 6, b: 6 }, pontosFortes: ['x'], melhorar: ['y'], desafioExtra: 'desafio', diagnostico: 'diagnóstico ok' }, ilha: 1, tentativa: 1, hashEntrega: hash, corrigidoPor: 'teste' });
    expect(r.aprovado).toBe(true);
    expect(tentativasHoje([{ ilha: 1, data: '2026-12-21T10:00:00Z' }, { ilha: 2, data: '2026-12-21T10:00:00Z' }], 1, '2026-12-21')).toBe(1);
  });
});

describe('certificado', () => {
  it('gera certificado válido com a frase obrigatória', async () => {
    const c = await criarCertificado({ tipo: 'ilha', referencia: 1, titulo: 'Ilha 1: Fundamentos', nome: 'Ana <Teste>', cargaHoras: 20, data: '2026-12-21', nota: 8.5 }, { a: 1 });
    expect(CertificadoSchema.safeParse(c).success).toBe(true);
    const svg = svgCertificado(c);
    expect(svg).toContain(FRASE_OBRIGATORIA);
    expect(svg).toContain('Ana &lt;Teste&gt;');
    expect(svg).not.toMatch(/pós-graduação oficial|especialização|lato sensu/i);
    expect(urlLinkedIn(c)).toContain('startTask=CERTIFICATION_NAME');
    expect(textoPost(c)).toContain('não é pós-graduação');
  });
  it('json estável ignora ordem de chaves', () => {
    expect(jsonEstavel({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe(jsonEstavel({ a: [2, { c: 2, d: 1 }], b: 1 }));
  });
  it('gera .ics só nos dias escolhidos', () => {
    const ics = gerarICS({ inicio: '2026-12-21', semanas: 1, dias: [1, 3], hora: '19:00', minutos: 30, titulo: 'Estudo' });
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('DTSTART:20261221T190000');
  });
});
