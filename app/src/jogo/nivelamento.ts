/** Teste rápido de nivelamento (opcional): 5 perguntas de temas variados. */
export const PERGUNTAS_NIVELAMENTO = [
  {
    pergunta: 'Um teste automatizado passou. O que isso garante?',
    opcoes: ['Que o sistema não tem defeitos', 'Que o comportamento verificado por ele funcionou naquela execução', 'Que a cobertura é de 100%', 'Que o usuário vai gostar'],
    correta: 1,
  },
  {
    pergunta: 'Idade permitida: de 18 a 65 anos. Quais valores testam melhor os limites?',
    opcoes: ['20 e 40', '17, 18, 65 e 66', '0 e 100', 'Só 18'],
    correta: 1,
  },
  {
    pergunta: 'Qual é a diferença entre severidade e prioridade?',
    opcoes: ['São sinônimos', 'Severidade é o impacto técnico; prioridade é a urgência de corrigir', 'Prioridade é sempre definida pelo QA', 'Severidade só existe em bugs visuais'],
    correta: 1,
  },
  {
    pergunta: 'Num pipeline de CI, o que é um quality gate?',
    opcoes: ['Um servidor de produção', 'Um critério objetivo que bloqueia a mudança se não for atendido', 'Uma reunião de aprovação semanal', 'O nome de um framework de testes'],
    correta: 1,
  },
  {
    pergunta: 'Uma IA gerou casos de teste. Qual é a atitude correta?',
    opcoes: ['Usar direto, porque a IA não erra', 'Revisar oráculos, limites e casos faltantes antes de usar', 'Descartar tudo', 'Pedir para outra IA confirmar e aceitar'],
    correta: 1,
  },
] as const;

export function sugestaoPorNivelamento(acertos: number): { nivel: 'iniciante' | 'intermediario' | 'avancado'; mensagem: string } {
  if (acertos >= 5) return { nivel: 'avancado', mensagem: 'Você já tem uma boa base! Sugerimos um ritmo mais rápido nas primeiras ilhas. A Ilha 1 continua obrigatória, mas deve voar.' };
  if (acertos >= 3) return { nivel: 'intermediario', mensagem: 'Boa base! Você vai reconhecer muita coisa na Temporada 1 e aproveitar para preencher lacunas.' };
  return { nivel: 'iniciante', mensagem: 'Perfeito para começar do começo. A trilha foi feita para você: uma lição curta por vez.' };
}
