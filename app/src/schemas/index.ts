/**
 * Schemas oficiais do BugQuest.IA.
 *
 * Todo conteúdo (da comunidade ou gerado por IA) e todo arquivo público de aluno
 * passa por estes schemas. Eles são exportados como JSON Schema em
 * `conteudo/schemas/` pelo comando `npm run gerar-schemas`.
 */
import { z } from 'zod';
import { acharFalha } from '../jogo/miniApp';

const dataISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD');
const dataHoraISO = z.string().datetime({ offset: true }).or(dataISO);
const idSlug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use letras minúsculas, números e hífens');
const usuarioGithub = z
  .string()
  .regex(/^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/, 'Usuário do GitHub inválido');

/* ------------------------------------------------------------------ */
/* Grade da trilha                                                     */
/* ------------------------------------------------------------------ */

export const TopicoSchema = z.object({
  id: idSlug,
  titulo: z.string().min(3),
});

export const IlhaGradeSchema = z.object({
  numero: z.number().int().min(1).max(18),
  slug: idSlug,
  titulo: z.string().min(3),
  temporada: z.number().int().min(1).max(4),
  mesSugerido: z.number().int().min(1).max(12),
  cargaHoras: z.number().int().min(1).max(200),
  emoji: z.string().min(1).max(8),
  descricao: z.string().min(10),
  objetivos: z.array(z.string().min(5)).min(2),
  topicosObrigatorios: z.array(TopicoSchema).min(3),
});

export const TemporadaSchema = z.object({
  numero: z.number().int().min(1).max(4),
  titulo: z.string().min(3),
  meses: z.string(),
  cor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export const GradeSchema = z
  .object({
    versao: z.string(),
    temporadas: z.array(TemporadaSchema).length(4),
    ilhas: z.array(IlhaGradeSchema).length(18),
    projetoFinal: z.object({
      titulo: z.string(),
      descricao: z.string(),
      mesSugerido: z.number().int().min(1).max(12),
      entregaveis: z.array(z.string()).min(1),
    }),
  })
  .superRefine((grade, ctx) => {
    grade.ilhas.forEach((ilha, i) => {
      if (ilha.numero !== i + 1) {
        ctx.addIssue({ code: 'custom', message: `Ilha na posição ${i + 1} tem número ${ilha.numero}`, path: ['ilhas', i, 'numero'] });
      }
    });
  });

/* ------------------------------------------------------------------ */
/* Exercícios                                                          */
/* ------------------------------------------------------------------ */

const ExercicioBase = z.object({
  id: idSlug,
  topico: idSlug,
  enunciado: z.string().min(5),
  explicacao: z.string().min(10),
});

export const MultiplaEscolhaSchema = ExercicioBase.extend({
  tipo: z.literal('multipla-escolha'),
  opcoes: z.array(z.string().min(1)).min(2).max(5),
  correta: z.number().int().min(0),
}).refine((e) => e.correta < e.opcoes.length, { message: 'Índice "correta" fora das opções', path: ['correta'] });

export const VerdadeiroFalsoSchema = ExercicioBase.extend({
  tipo: z.literal('verdadeiro-falso'),
  afirmacao: z.string().min(5),
  resposta: z.boolean(),
});

export const AcheOBugSchema = ExercicioBase.extend({
  tipo: z.literal('ache-o-bug'),
  formato: z.enum(['codigo', 'requisito', 'texto']),
  linguagem: z.string().optional(),
  linhas: z.array(z.string()).min(2).max(30),
  linhaComBug: z.number().int().min(0),
}).refine((e) => e.linhaComBug < e.linhas.length, { message: '"linhaComBug" fora das linhas', path: ['linhaComBug'] });

export const PalavraGherkin = z.enum(['Dado', 'Quando', 'Então', 'E', 'Mas']);
export const CompleteGherkinSchema = ExercicioBase.extend({
  tipo: z.literal('complete-gherkin'),
  funcionalidade: z.string().min(3),
  cenario: z.string().min(3),
  passos: z.array(z.object({ palavra: PalavraGherkin, texto: z.string().min(3) })).min(3).max(8),
  distratores: z.array(z.object({ palavra: PalavraGherkin, texto: z.string().min(3) })).max(4).default([]),
});

export const OrdeneSchema = ExercicioBase.extend({
  tipo: z.literal('ordene'),
  itens: z.array(z.string().min(2)).min(3).max(8),
});

export const ClassifiqueSchema = ExercicioBase.extend({
  tipo: z.literal('classifique'),
  categorias: z.array(z.string().min(1)).min(2).max(5),
  itens: z.array(z.object({ texto: z.string().min(2), categoria: z.string().min(1) })).min(2).max(8),
}).refine((e) => e.itens.every((i) => e.categorias.includes(i.categoria)), {
  message: 'Todo item precisa usar uma das categorias',
  path: ['itens'],
});

export const JulgueAIASchema = ExercicioBase.extend({
  tipo: z.literal('julgue-a-ia'),
  contexto: z.string().min(5),
  prompt: z.string().min(5),
  saidaIA: z
    .array(z.object({ texto: z.string().min(3), temErro: z.boolean(), porque: z.string().min(3) }))
    .min(3)
    .max(8),
}).refine((e) => e.saidaIA.some((s) => s.temErro), { message: 'Pelo menos um item da IA precisa ter erro', path: ['saidaIA'] });

export const MelhoreOPromptSchema = ExercicioBase.extend({
  tipo: z.literal('melhore-o-prompt'),
  promptOriginal: z.string().min(5),
  criterios: z.array(z.object({ id: idSlug, descricao: z.string().min(5), palavrasChave: z.array(z.string()).min(1) })).min(2).max(6),
  exemploMelhorado: z.string().min(20),
});

const CasoMiniAppSchema = z.object({
  quando: z.array(z.object({ campo: idSlug, op: z.enum(['=', '!=', '<', '<=', '>', '>=']), valor: z.union([z.number().int(), z.string().min(1)]) })).max(4),
  mostra: z.string().min(2),
});

/** Mini app com um defeito: o aluno roda, compara com as regras e aponta um teste que falha. */
export const TesteOAppSchema = ExercicioBase.extend({
  tipo: z.literal('teste-o-app'),
  app: z.string().min(3),
  regras: z.array(z.string().min(5)).min(1).max(5),
  campos: z
    .array(
      z.discriminatedUnion('tipo', [
        z.object({ id: idSlug, rotulo: z.string().min(2), tipo: z.literal('numero') }),
        z.object({ id: idSlug, rotulo: z.string().min(2), tipo: z.literal('escolha'), opcoes: z.array(z.string().min(1)).min(2).max(5) }),
      ]),
    )
    .min(1)
    .max(3),
  botao: z.string().min(2),
  /** Como o app deveria se comportar. Vale o primeiro caso que bate; o último não tem condições. */
  esperado: z.array(CasoMiniAppSchema).min(2).max(10),
  /** Casos em que o app faz outra coisa. */
  defeito: z.array(CasoMiniAppSchema).min(1).max(3),
}).superRefine((e, ctx) => {
  const campos = new Map(e.campos.map((c) => [c.id, c]));
  for (const parte of ['esperado', 'defeito'] as const) {
    e[parte].forEach((caso, i) =>
      caso.quando.forEach((q, j) => {
        const campo = campos.get(q.campo);
        const ok = campo?.tipo === 'numero' ? typeof q.valor === 'number' : campo?.tipo === 'escolha' && (q.op === '=' || q.op === '!=') && campo.opcoes.some((o) => o === q.valor);
        if (!ok) ctx.addIssue({ code: 'custom', message: `Condição não combina com o campo "${q.campo}"`, path: [parte, i, 'quando', j] });
      }),
    );
  }
  if (e.esperado.at(-1)?.quando.length) ctx.addIssue({ code: 'custom', message: 'O último caso de "esperado" precisa ter "quando" vazio', path: ['esperado'] });
  if (!acharFalha(e)) ctx.addIssue({ code: 'custom', message: 'O "defeito" nunca aparece: o app faz sempre o esperado', path: ['defeito'] });
});

/** Tabela de decisão com 2 condições: o aluno monta as 4 combinações e a ação de cada uma. */
export const MonteATabelaSchema = ExercicioBase.extend({
  tipo: z.literal('monte-a-tabela'),
  condicoes: z.array(z.string().min(3)).length(2),
  acoes: z.array(z.string().min(2)).min(2).max(4),
  regras: z.array(z.object({ valores: z.array(z.boolean()).length(2), acao: z.string().min(2) })).length(4),
})
  .refine((e) => new Set(e.regras.map((r) => r.valores.join())).size === 4, { message: 'As 4 combinações precisam ser diferentes', path: ['regras'] })
  .refine((e) => e.regras.every((r) => e.acoes.includes(r.acao)), { message: 'Toda regra precisa usar uma das ações', path: ['regras'] });

/** Conversa com uma IA que mente uma vez. O aluno pergunta, duvida e compara com os fatos. */
export const PegueAMentiraSchema = ExercicioBase.extend({
  tipo: z.literal('pegue-a-mentira'),
  fonte: z.string().min(3),
  fatos: z.array(z.string().min(5)).min(2).max(6),
  conversa: z
    .array(
      z.object({
        pergunta: z.string().min(5),
        resposta: z.string().min(5),
        /** O que ela diz quando o aluno pergunta "Tem certeza?". Não traz fato novo. */
        seDuvidar: z.string().min(5),
        mentira: z.boolean().default(false),
        porque: z.string().min(5),
      }),
    )
    .min(3)
    .max(5),
}).refine((e) => e.conversa.filter((c) => c.mentira).length === 1, { message: 'Exatamente uma resposta precisa ser mentira', path: ['conversa'] });

export const ExercicioSchema = z.union([
  MultiplaEscolhaSchema,
  VerdadeiroFalsoSchema,
  AcheOBugSchema,
  CompleteGherkinSchema,
  OrdeneSchema,
  ClassifiqueSchema,
  JulgueAIASchema,
  MelhoreOPromptSchema,
  TesteOAppSchema,
  MonteATabelaSchema,
  PegueAMentiraSchema,
]);

export const TIPOS_EXERCICIO = [
  'multipla-escolha',
  'verdadeiro-falso',
  'ache-o-bug',
  'complete-gherkin',
  'ordene',
  'classifique',
  'julgue-a-ia',
  'melhore-o-prompt',
  'teste-o-app',
  'monte-a-tabela',
  'pegue-a-mentira',
] as const;

/* ------------------------------------------------------------------ */
/* Fontes externas (curadoria)                                         */
/* ------------------------------------------------------------------ */

export const FonteSchema = z.object({
  id: idSlug,
  titulo: z.string().min(3),
  plataforma: z.string().min(2),
  url: z.string().url().startsWith('https://', 'Use apenas links https'),
  idioma: z.enum(['pt-BR', 'en', 'es']),
  tipo: z.enum(['curso', 'documentacao', 'video', 'artigo', 'syllabus', 'livro', 'ferramenta']),
  duracao: z.string().min(1),
  precoBRL: z.number().min(0),
  precoObservacao: z.string().optional(),
  temCertificado: z.boolean(),
  verificadoEm: dataISO,
  motivo: z.string().min(10),
  ilhas: z.array(z.number().int().min(1).max(18)).min(1),
});

export const FontesVerificadasSchema = z.object({
  atualizadoEm: dataISO,
  aviso: z.string(),
  fontes: z.array(FonteSchema),
});

/* ------------------------------------------------------------------ */
/* Lições, avaliação e rubricas                                        */
/* ------------------------------------------------------------------ */

export const CartaoTeoriaSchema = z.object({
  titulo: z.string().min(3),
  texto: z.string().min(20),
  exemplo: z.string().optional(),
});

const LicaoBaseSchema = z.object({
  id: idSlug,
  ilha: z.number().int().min(1).max(18),
  numero: z.number().int().min(1).max(12),
  titulo: z.string().min(3),
  resumo: z.string().min(10),
  duracaoMin: z.number().int().min(3).max(15),
  teoria: z.array(CartaoTeoriaSchema).min(1).max(4),
  exercicios: z.array(ExercicioSchema).min(8).max(12),
});

const refinarLicao = (licao: { exercicios: { id: string; tipo: string }[] }, ctx: z.RefinementCtx) => {
  const ids = new Set<string>();
  licao.exercicios.forEach((e, i) => {
    if (ids.has(e.id)) ctx.addIssue({ code: 'custom', message: `Exercício repetido: ${e.id}`, path: ['exercicios', i, 'id'] });
    ids.add(e.id);
  });
  const tipos = new Set(licao.exercicios.map((e) => e.tipo));
  if (tipos.size < 3) {
    ctx.addIssue({ code: 'custom', message: 'Cada lição precisa misturar pelo menos 3 tipos de exercício', path: ['exercicios'] });
  }
};

export const LicaoSchema = LicaoBaseSchema.superRefine(refinarLicao);

/** Lição de reforço: 8 a 10 exercícios. */
export const LicaoReforcoSchema = LicaoBaseSchema.extend({
  exercicios: z.array(ExercicioSchema).min(8).max(10),
}).superRefine(refinarLicao);

export const EnunciadoAvaliacaoSchema = z.object({
  ilha: z.number().int().min(1).max(18),
  titulo: z.string().min(5),
  contexto: z.string().min(30),
  requisitos: z.array(z.string().min(5)).min(1),
  restricoes: z.array(z.string().min(5)).default([]),
  entregaveis: z.array(z.string().min(5)).min(1),
  criteriosAceite: z.array(z.string().min(5)).min(2),
  /** Partes variáveis sorteadas por aluno. Use {{chave}} no contexto/requisitos. */
  variaveis: z.record(z.string(), z.array(z.string().min(1)).min(2)).default({}),
  perguntasDecisao: z.array(z.string().min(10)).min(2).max(3),
  rubrica: idSlug,
});

export const CriterioRubricaSchema = z.object({
  id: idSlug,
  nome: z.string().min(3),
  peso: z.number().min(0).max(100),
  descricao: z.string().min(10),
  niveis: z.array(z.object({ nota: z.number().min(0).max(10), descricao: z.string().min(5) })).min(2),
});

export const RubricaSchema = z
  .object({
    id: idSlug,
    titulo: z.string(),
    notaMinima: z.number().min(0).max(10),
    criterios: z.array(CriterioRubricaSchema).min(1),
  })
  .refine((r) => Math.abs(r.criterios.reduce((s, c) => s + c.peso, 0) - 100) < 0.001, {
    message: 'A soma dos pesos da rubrica precisa ser 100',
    path: ['criterios'],
  });

export const ConteudoIlhaSchema = z.object({
  ilha: z.number().int().min(1).max(18),
  versao: z.string(),
  geradoEm: dataHoraISO,
  origem: z.enum(['comunidade', 'gerado-ia']),
  modelo: z.string().optional(),
  novidades: z.array(z.string()).default([]),
  licoes: z.array(LicaoSchema).min(1).max(10),
  avaliacao: EnunciadoAvaliacaoSchema,
  fontes: z.array(FonteSchema).default([]),
});

/** Lições de reforço geradas por IA sobre tópicos fracos; nunca substituem o conteúdo oficial. */
export const ReforcoIlhaSchema = z.object({
  ilha: z.number().int().min(1).max(18),
  geradoEm: dataHoraISO,
  modelo: z.string().optional(),
  topicos: z.array(idSlug).min(1).max(2),
  licoes: z.array(LicaoReforcoSchema).min(1).max(2),
}).refine((r) => new Set(r.topicos).size === r.topicos.length, {
  message: 'A lista de tópicos tem tópicos repetidos',
  path: ['topicos'],
});

export const ResultadoAvaliacaoSchema = z.object({
  ilha: z.number().int().min(1).max(18),
  data: dataHoraISO,
  tentativa: z.number().int().min(1),
  nota: z.number().min(0).max(10),
  aprovado: z.boolean(),
  notasPorCriterio: z.record(z.string(), z.number().min(0).max(10)),
  pontosFortes: z.array(z.string()).min(1),
  melhorar: z.array(z.string()).min(1),
  desafioExtra: z.string(),
  diagnostico: z.string().optional(),
  hashEntrega: z.string().regex(/^[0-9a-f]{64}$/),
  corrigidoPor: z.string(),
});

/** O que a IA avaliadora devolve (antes de o jogo anexar hash, data e tentativa). */
export const CorrecaoIASchema = z.object({
  notasPorCriterio: z.record(z.string(), z.number().min(0).max(10)),
  pontosFortes: z.array(z.string()).min(1),
  melhorar: z.array(z.string()).min(1),
  desafioExtra: z.string().min(5),
  diagnostico: z.string().min(10),
});

/** Caçada na Loja Bugada: relato de um bug achado pelo aluno. */
export const RelatoCacadaSchema = z.object({
  id: z.string().min(1),
  titulo: z.string().min(3),
  passos: z.string().min(5),
  esperado: z.string().min(3),
  obtido: z.string().min(3),
  /** Regra da especificação que o aluno acha que foi quebrada (ex.: RN-04). Opcional. */
  regra: z.string().optional(),
  criadoEm: z.string(),
});
export type RelatoCacada = z.infer<typeof RelatoCacadaSchema>;

/** Resposta de quem confere os relatos (IA no jogo ou Claude Code no Modo B). */
export const ConfirmacaoCacadaSchema = z.object({
  resultados: z
    .array(
      z.object({
        /** id do relato conferido */
        relato: z.string().min(1),
        /** id do defeito do gabarito que o relato encontrou, ou null se não bate com nenhum */
        defeito: z.string().min(1).nullable(),
        /** 1 ou 2 frases para o aluno, sem revelar outros defeitos */
        comentario: z.string().min(5),
      }),
    )
    .min(1),
});
export type ConfirmacaoCacada = z.infer<typeof ConfirmacaoCacadaSchema>;

export const CertificadoSchema = z.object({
  id: z.string().regex(/^BQ-[0-9A-F]{12}$/),
  tipo: z.enum(['ilha', 'temporada', 'trilha']),
  referencia: z.number().int().min(0).max(18),
  titulo: z.string(),
  nome: z.string().min(1),
  cargaHoras: z.number().int().min(1),
  data: dataISO,
  nota: z.number().min(0).max(10).optional(),
  hashProgresso: z.string().regex(/^[0-9a-f]{64}$/),
});

/* ------------------------------------------------------------------ */
/* Modo comunidade                                                     */
/* ------------------------------------------------------------------ */

export const PerfilPublicoSchema = z.object({
  usuario: usuarioGithub,
  apelido: z.string().min(1).max(40),
  nivel: z.string(),
  participaRanking: z.boolean(),
  mostrarNotas: z.boolean(),
  objetivo: z.string().max(140).optional(),
  criadoEm: dataISO,
});

export const ProgressoPublicoSchema = z.object({
  usuario: usuarioGithub,
  atualizadoEm: dataHoraISO,
  xpTotal: z.number().int().min(0),
  xpPorSemana: z.record(z.string().regex(/^\d{4}-W\d{2}$/), z.number().int().min(0)),
  ofensiva: z.number().int().min(0),
  ilhasConcluidas: z.array(
    z.object({
      ilha: z.number().int().min(1).max(18),
      data: dataISO,
      nota: z.number().min(0).max(10).optional(),
      hashEntrega: z.string().regex(/^[0-9a-f]{64}$/),
    }),
  ),
  certificados: z.array(z.object({ id: z.string(), tipo: z.string(), referencia: z.number().int(), data: dataISO })),
  dominio: z.record(z.string(), z.number().min(0).max(100)).default({}),
  desafiosResolvidos: z.array(z.string()).default([]),
});

export const PesquisaComunidadeSchema = z.object({
  ilha: z.number().int().min(1).max(18),
  data: dataISO,
  usuario: usuarioGithub,
  faixaOrcamentoBRL: z.number().min(0).max(100),
  fontes: z.array(FonteSchema.extend({ utilidade: z.number().min(1).max(5).optional() })),
  notas: z.string().default(''),
  avaliacoes: z
    .array(z.object({ fonte: idSlug, voto: z.enum(['me-ajudou', 'link-quebrado', 'preco-mudou']) }))
    .default([]),
});

export const DesafioSchema = z.object({
  id: idSlug,
  titulo: z.string().min(5).max(90),
  ilha: z.number().int().min(1).max(18).optional(),
  tema: z.string().min(3),
  enunciado: z.string().min(40),
  entregaveis: z.array(z.string().min(5)).min(1),
  criteriosAceite: z.array(z.string().min(5)).min(2),
  nivel: z.enum(['facil', 'medio', 'dificil']),
  xpSugerido: z.number().int(),
  autor: usuarioGithub,
  criadoEm: dataISO,
});

export const XP_DESAFIO = { facil: 50, medio: 100, dificil: 200 } as const;

export type Topico = z.infer<typeof TopicoSchema>;
export type IlhaGrade = z.infer<typeof IlhaGradeSchema>;
export type Temporada = z.infer<typeof TemporadaSchema>;
export type Grade = z.infer<typeof GradeSchema>;
export type Exercicio = z.infer<typeof ExercicioSchema>;
export type TipoExercicio = Exercicio['tipo'];
export type Fonte = z.infer<typeof FonteSchema>;
export type Licao = z.infer<typeof LicaoSchema>;
export type EnunciadoAvaliacao = z.infer<typeof EnunciadoAvaliacaoSchema>;
export type Rubrica = z.infer<typeof RubricaSchema>;
export type ConteudoIlha = z.infer<typeof ConteudoIlhaSchema>;
export type ReforcoIlha = z.infer<typeof ReforcoIlhaSchema>;
export type ResultadoAvaliacao = z.infer<typeof ResultadoAvaliacaoSchema>;
export type CorrecaoIA = z.infer<typeof CorrecaoIASchema>;
export type Certificado = z.infer<typeof CertificadoSchema>;
export type PerfilPublico = z.infer<typeof PerfilPublicoSchema>;
export type ProgressoPublico = z.infer<typeof ProgressoPublicoSchema>;
export type PesquisaComunidade = z.infer<typeof PesquisaComunidadeSchema>;
export type Desafio = z.infer<typeof DesafioSchema>;

/** Formata erros do Zod em PT-BR legível, uma linha por problema. */
export function formatarErros(erro: z.ZodError): string[] {
  return erro.issues.map((i) => `${i.path.length ? i.path.join('.') : '(raiz)'}: ${i.message}`);
}
