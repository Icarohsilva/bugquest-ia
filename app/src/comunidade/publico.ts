/**
 * Monta os dados PÚBLICOS do aluno para o Modo comunidade.
 * Só entra o que o aluno escolheu publicar. Nunca entram chaves, tokens,
 * textos de entrega, diário, objetivo ou gastos.
 * Mudou algo aqui? Atualize a lista do Modo comunidade em telas/Configuracoes.tsx.
 */
import type { Configuracoes, Perfil, Progresso } from '../estado/tipos';
import { semanaISO, deDia } from '../jogo/datas';
import { nivelPorXP } from '../jogo/niveis';
import { PerfilPublicoSchema, ProgressoPublicoSchema, type PerfilPublico, type ProgressoPublico } from '../schemas';

export function perfilPublico(perfil: Perfil, config: Configuracoes, xp: number): PerfilPublico {
  return PerfilPublicoSchema.parse({
    usuario: config.comunidade.usuarioGithub,
    apelido: (perfil.apelido || perfil.nome.split(' ')[0]).slice(0, 40),
    nivel: nivelPorXP(xp).titulo,
    participaRanking: config.comunidade.participaRanking,
    mostrarNotas: config.comunidade.mostrarNotas,
    criadoEm: perfil.criadoEm.slice(0, 10),
  });
}

export function progressoPublico(progresso: Progresso, config: Configuracoes, dominio: Record<string, number>, agora = new Date()): ProgressoPublico {
  const xpPorSemana: Record<string, number> = {};
  for (const e of progresso.xp) {
    const s = semanaISO(deDia(e.data));
    xpPorSemana[s] = (xpPorSemana[s] ?? 0) + e.xp;
  }
  const melhores = new Map<number, Progresso['avaliacoes'][number]>();
  for (const a of progresso.avaliacoes) if (a.aprovado && (!melhores.get(a.ilha) || melhores.get(a.ilha)!.nota < a.nota)) melhores.set(a.ilha, a);
  return ProgressoPublicoSchema.parse({
    usuario: config.comunidade.usuarioGithub,
    atualizadoEm: agora.toISOString(),
    xpTotal: progresso.xp.reduce((s, e) => s + e.xp, 0),
    xpPorSemana,
    ofensiva: progresso.ofensiva.atual,
    ilhasConcluidas: [...melhores.values()]
      .sort((a, b) => a.ilha - b.ilha)
      .map((a) => ({ ilha: a.ilha, data: a.data.slice(0, 10), nota: config.comunidade.mostrarNotas ? Math.round(a.nota * 10) / 10 : undefined, hashEntrega: a.hashEntrega })),
    certificados: config.comunidade.publicarConquistas ? progresso.certificados.map((c) => ({ id: c.id, tipo: c.tipo, referencia: c.referencia, data: c.data })) : [],
    dominio: config.comunidade.publicarConquistas ? dominio : {},
    desafiosResolvidos: [],
  });
}
