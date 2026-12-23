export const NIVEIS = [
  { titulo: 'Estagiário(a) de QA', xp: 0 },
  { titulo: 'QA Jr', xp: 800 },
  { titulo: 'QA Pleno', xp: 3500 },
  { titulo: 'QA Sênior', xp: 8000 },
  { titulo: 'QA Lead', xp: 13000 },
  { titulo: 'Arquiteto(a) de Qualidade com IA', xp: 18000 },
] as const;

/** O que o Bugo tem em cada nível, na ordem de NIVEIS. Cada fase soma às anteriores (desenho em Mascote.tsx). */
export const EVOLUCOES = ['chapéu e lupa', 'um crachá de QA', 'asas', 'uma capa', 'uma medalha', 'coroa e lupa de ouro'] as const;

export const XP = {
  acerto: 10,
  acertoNaSegunda: 5,
  licaoConcluida: 10,
  licaoPerfeita: 20,
  revisaoAcerto: 5,
  bugDoDia: 15,
  /** Primeira vitória contra o chefão de cada ilha. */
  chefaoVencido: 50,
  /** Primeira vitória sem errar nada. */
  chefaoSemErros: 20,
  /** Vitórias seguintes contra o mesmo chefão. */
  chefaoDeNovo: 10,
  /** Cada defeito da Loja Bugada confirmado na caçada. */
  bugAchado: 30,
  avaliacaoBase: 100,
  avaliacaoPorPonto: 10,
} as const;

export function nivelPorXP(xp: number) {
  let indice = 0;
  NIVEIS.forEach((n, i) => {
    if (xp >= n.xp) indice = i;
  });
  const atual = NIVEIS[indice];
  const proximo = NIVEIS[indice + 1];
  const progresso = proximo ? (xp - atual.xp) / (proximo.xp - atual.xp) : 1;
  return { indice, titulo: atual.titulo, proximo: proximo?.titulo, faltam: proximo ? proximo.xp - xp : 0, progresso };
}
