import { describe, expect, it } from 'vitest';
import type { Configuracoes, Perfil, Progresso } from '../estado/tipos';
import { perfilPublico, progressoPublico } from './publico';

const perfil = { id: 'x', nome: 'Ana Sobrenome', apelido: 'aninha', nivelDeclarado: 'zero', horasPorSemana: 5, objetivo: 'Sair do meu emprego atual', criadoEm: '2026-12-01T10:00:00Z' } as unknown as Perfil;
const config = { comunidade: { usuarioGithub: 'ana', participaRanking: true, mostrarNotas: false, publicarConquistas: false } } as unknown as Configuracoes;
const progresso = {
  xp: [{ data: '2026-12-22', xp: 50, motivo: 'segredo' }],
  ofensiva: { atual: 2 },
  avaliacoes: [{ ilha: 1, nota: 9, aprovado: true, data: '2026-12-10T10:00:00Z', hashEntrega: 'a'.repeat(64), entrega: 'texto da entrega' }],
  certificados: [{ id: 'BQ-1', tipo: 'ilha', referencia: 1, data: '2026-12-10', nome: 'Ana Sobrenome' }],
  diario: [{ texto: 'meu diário' }],
} as unknown as Progresso;

describe('dados públicos do Modo comunidade', () => {
  it('só publica os campos listados em Configurações', () => {
    expect(Object.keys(perfilPublico(perfil, config, 50)).sort()).toEqual(['apelido', 'criadoEm', 'mostrarNotas', 'nivel', 'participaRanking', 'usuario']);
    const p = progressoPublico(progresso, config, { '1:x': 80 });
    expect(p).toMatchObject({ xpTotal: 50, xpPorSemana: { '2026-W52': 50 }, certificados: [], dominio: {} });
    expect(p.ilhasConcluidas).toEqual([{ ilha: 1, data: '2026-12-10', nota: undefined, hashEntrega: 'a'.repeat(64) }]);
    const tudo = JSON.stringify([perfilPublico(perfil, config, 50), p]);
    for (const particular of ['Sobrenome', 'emprego', 'texto da entrega', 'diário', 'segredo']) expect(tudo).not.toContain(particular);
  });
});
