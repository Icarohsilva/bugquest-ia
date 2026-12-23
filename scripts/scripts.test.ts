import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { validarTudo } from './validar-conteudo';
import { validarArquivo } from './validar-arquivo';
import { montarConteudoIlha, parseFontes } from '../app/src/conteudo/parse';
import { ler, listar } from './repo';
import { procurarSegredos, validarPR, comentario } from './validar-pr-aluno';
import { alertasAntifraude, montarCertificados, montarPlacar, type Aluno } from './gerar-placar';
import { classificar } from './verificar-links';
import { consolidar, promover } from './consolidar-fontes';
import { RAIZ } from './repo';
import { join } from 'node:path';
import { z } from 'zod';
import * as S from '../app/src/schemas';

const perfil = (usuario: string, extra = {}) => ({ usuario, apelido: usuario, nivel: 'QA Jr', participaRanking: true, mostrarNotas: false, criadoEm: '2026-01-05', ...extra });
const progresso = (usuario: string, extra = {}) => ({ usuario, atualizadoEm: '2026-12-21T10:00:00.000Z', xpTotal: 300, xpPorSemana: { '2026-W51': 300 }, ofensiva: 4, ilhasConcluidas: [], certificados: [], ...extra });

describe('validar-conteudo', () => {
  it('todo o conteúdo do repositório passa nos schemas', () => {
    const { erros } = validarTudo();
    expect(erros).toEqual([]);
  });
});

describe('JSON Schemas gerados não estão desatualizados', () => {
  it('conteudo/schemas bate com os schemas Zod', () => {
    const r = z.toJSONSchema(S.GradeSchema, { io: 'input' });
    const salvo = JSON.parse(readFileSync(join(RAIZ, 'conteudo/schemas/grade.schema.json'), 'utf8'));
    expect(salvo.properties).toEqual(r.properties);
  });
});

describe('validar-pr-aluno', () => {
  const hoje = new Date('2026-12-21T12:00:00');
  it('aceita PR só com a pasta do autor', () => {
    const r = validarPR({ autor: 'ana', hoje, propostasExistentes: [], arquivos: [
      { caminho: 'alunos/ana/perfil.json', status: 'added', conteudo: JSON.stringify(perfil('ana')) },
      { caminho: 'alunos/ana/progresso.json', status: 'modified', conteudo: JSON.stringify(progresso('ana')) },
    ] });
    expect(r.problemas).toEqual([]);
    expect(comentario(r, 'ana')).toContain('merge automático');
  });
  it('recusa pasta de outra pessoa, arquivos do jogo e remoções', () => {
    const r = validarPR({ autor: 'ana', hoje, propostasExistentes: [], arquivos: [
      { caminho: 'alunos/bruno/perfil.json', status: 'modified', conteudo: JSON.stringify(perfil('bruno')) },
      { caminho: 'app/src/App.tsx', status: 'modified', conteudo: 'x' },
      { caminho: 'alunos/ana/progresso.json', status: 'removed', conteudo: '' },
    ] });
    expect(r.ok).toBe(false);
    expect(r.problemas).toHaveLength(3);
  });
  it('recusa usuario divergente e schema inválido', () => {
    const r = validarPR({ autor: 'ana', hoje, propostasExistentes: [], arquivos: [
      { caminho: 'alunos/ana/perfil.json', status: 'added', conteudo: JSON.stringify(perfil('bruno')) },
      { caminho: 'alunos/ana/progresso.json', status: 'added', conteudo: '{"usuario":"ana"}' },
    ] });
    expect(r.problemas).toHaveLength(2);
  });
  it('detecta segredos', () => {
    expect(procurarSegredos('minha chave sk-ant-api03-abcdefghijklmnop')).toContain('chave da Anthropic');
    expect(procurarSegredos('ghp_abcdefghijklmnopqrstuvwxyz0123')).toContain('token do GitHub');
    expect(procurarSegredos('texto normal sem nada')).toEqual([]);
    const r = validarPR({ autor: 'ana', hoje, propostasExistentes: [], arquivos: [{ caminho: 'alunos/ana/perfil.json', status: 'added', conteudo: JSON.stringify(perfil('ana', { objetivo: 'sk-ant-api03-abcdefghijklmnopqrst' })) }] });
    expect(r.ok).toBe(false);
  });
  it('pesquisa da comunidade e limite de propostas de desafio', () => {
    const pesquisa = { ilha: 1, data: '2026-12-21', usuario: 'ana', faixaOrcamentoBRL: 0, fontes: [], notas: 'boa' };
    const desafio = { id: 'teste-de-cupom', titulo: 'Testar cupons da loja', tema: 'cupons', enunciado: 'Encontre todos os problemas dos cupons da Loja Bugada e documente.', entregaveis: ['Um arquivo .md'], criteriosAceite: ['Passos claros', 'Evidências'], nivel: 'facil', xpSugerido: 50, autor: 'ana', criadoEm: '2026-12-21' };
    const ok = validarPR({ autor: 'ana', hoje, propostasExistentes: [], arquivos: [
      { caminho: 'comunidade/ilha-01/2026-12-21-ana.yaml', status: 'added', conteudo: stringify(pesquisa) },
      { caminho: 'desafios/propostos/teste-de-cupom.yaml', status: 'added', conteudo: stringify(desafio) },
    ] });
    expect(ok.problemas).toEqual([]);
    const limite = validarPR({ autor: 'ana', hoje, propostasExistentes: [{ autor: 'ana', criadoEm: '2026-12-21' }, { autor: 'ana', criadoEm: '2026-12-22' }], arquivos: [{ caminho: 'desafios/propostos/teste-de-cupom.yaml', status: 'added', conteudo: stringify(desafio) }] });
    expect(limite.problemas.join()).toContain('Limite');
  });
});

describe('gerar-placar', () => {
  const aluno = (u: string, p = {}, r = {}): Aluno => ({ perfil: S.PerfilPublicoSchema.parse(perfil(u, p)), progresso: S.ProgressoPublicoSchema.parse(progresso(u, r)) });
  it('ordena pelo XP da semana e respeita quem não participa', () => {
    const agora = new Date('2026-12-16T12:00:00');
    const p = montarPlacar([aluno('ana'), aluno('bia', {}, { xpTotal: 500, xpPorSemana: { '2026-W51': 500 } }), aluno('caio', { participaRanking: false })], agora);
    expect(p.ranking.map((l) => l.usuario)).toEqual(['bia', 'ana']);
  });
  it('monta as ligas da semana, o pódio da anterior e vira a semana na meia-noite de Brasília', () => {
    const xpPorSemana = { '2026-W51': 300, '2026-W52': 40 };
    const lista = [aluno('ana', {}, { xpPorSemana }), aluno('bia', {}, { xpPorSemana: { '2026-W51': 500 } }), aluno('caio', { participaRanking: false }, { xpPorSemana })];
    // 23h de domingo em Brasília já é segunda em UTC.
    expect(montarPlacar(lista, new Date('2026-12-21T02:00:00Z')).semana).toBe('2026-W51');
    const p = montarPlacar(lista, new Date('2026-12-21T03:00:00Z'));
    expect(p.semana).toBe('2026-W52');
    expect(p.ligas[0]).toMatchObject({ temporada: 1, inscritos: 2, pessoas: [{ usuario: 'ana', posicao: 1, xp: 40 }] });
    expect(p.semanaPassada.semana).toBe('2026-W51');
    expect(p.semanaPassada.ligas[0].pessoas.map((x) => x.usuario)).toEqual(['bia', 'ana']);
    expect(JSON.stringify(p)).not.toContain('caio');
  });
  it('marca sinais antifraude', () => {
    const hash = 'a'.repeat(64);
    const a = aluno('ana', {}, { xpTotal: 9000, xpPorSemana: { '2026-W51': 9000 }, ilhasConcluidas: [{ ilha: 2, data: '2026-12-20', hashEntrega: hash }] });
    const b = aluno('bia', {}, { ilhasConcluidas: [{ ilha: 1, data: '2026-12-20', hashEntrega: hash }] });
    const alertas = alertasAntifraude(a, [a, b]);
    expect(alertas.join(' | ')).toMatch(/6000 XP.*fora de ordem.*@bia/);
  });
  it('lista certificados para verificação', () => {
    const c = { id: 'BQ-0123456789AB', tipo: 'ilha', referencia: 1, data: '2026-12-20' };
    expect(montarCertificados([aluno('ana', {}, { certificados: [c] })])[0]).toMatchObject({ id: c.id, usuario: 'ana' });
  });
});

describe('verificar-links e consolidar-fontes', () => {
  it('classifica status HTTP', () => {
    expect([200, 301, 403, 404, null].map(classificar)).toEqual(['ok', 'redirecionado', 'bloqueado', 'quebrado', 'erro']);
  });
  it('sugere promover fontes bem avaliadas', () => {
    const fonte = { id: 'curso-x', titulo: 'Curso X', url: 'https://exemplo.org/x', plataforma: 'Exemplo', idioma: 'pt-BR', tipo: 'curso', duracao: '2h', precoBRL: 0, temCertificado: true, verificadoEm: '2026-12-01', motivo: 'Muito bom para a ilha.', ilhas: [1], utilidade: 5 };
    const p = (u: string) => S.PesquisaComunidadeSchema.parse({ ilha: 1, data: '2026-12-21', usuario: u, faixaOrcamentoBRL: 0, fontes: [fonte] });
    const lista = consolidar([p('ana'), p('bia')], new Set());
    expect(lista[0].indicacoes).toBe(2);
    expect(promover(lista[0])).toBe(true);
  });
});

describe('validar-arquivo reforco', () => {
  it('aceita reforço válido e rejeita vazio', () => {
    const licoes = listar('conteudo/base/ilha-01', (n) => /^licao-\d{2}\.yaml$/.test(n)).map((arquivo) => ({ arquivo, yaml: ler(arquivo) }));
    const oficial = montarConteudoIlha(ler('conteudo/base/ilha-01/ilha.yaml'), licoes, parseFontes(ler('curadoria/fontes-verificadas.yaml')));
    const licao = structuredClone(oficial.licoes[0]);
    const topico = licao.exercicios[0].topico;
    licao.id = 'reforco-x';
    licao.exercicios.forEach((e, i) => {
      e.id = `rf1-${i + 1}`;
      e.topico = topico;
    });
    const valido = { ilha: 1, geradoEm: '2026-12-21T10:00:00Z', topicos: [topico], licoes: [licao] };
    expect(validarArquivo('reforco', valido)).toEqual([]);
    expect(validarArquivo('reforco', {}).length).toBeGreaterThan(0);
    const semPrefixo = structuredClone(valido);
    semPrefixo.licoes[0].id = 'extra-x';
    expect(validarArquivo('reforco', semPrefixo).join('\n')).toContain('começando com "reforco-"');
  });

  it('valida a conferência da caçada na Loja Bugada (Modo B)', () => {
    expect(validarArquivo('cacada', { resultados: [{ relato: 'r1', defeito: null, comentario: 'Faltou o resultado observado.' }] })).toEqual([]);
    expect(validarArquivo('cacada', { resultados: [] }).length).toBeGreaterThan(0);
    expect(validarArquivo('cacada', { resultados: [{ relato: 'r1', comentario: 'sem o campo defeito' }] }).length).toBeGreaterThan(0);
  });
});
