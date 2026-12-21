/**
 * Funções puras para transformar o YAML do repositório em objetos validados.
 * Usadas pelo jogo (no navegador) e pelos scripts (no Node).
 */
import { parse } from 'yaml';
import { z } from 'zod';
import {
  ConteudoIlhaSchema,
  FontesVerificadasSchema,
  GradeSchema,
  LicaoSchema,
  RubricaSchema,
  formatarErros,
  type ConteudoIlha,
  type Fonte,
  type Grade,
  type Rubrica,
} from '../schemas';

export class ConteudoInvalidoError extends Error {
  constructor(
    public readonly arquivo: string,
    public readonly problemas: string[],
  ) {
    super(`Conteúdo inválido em ${arquivo}:\n- ${problemas.join('\n- ')}`);
    this.name = 'ConteudoInvalidoError';
  }
}

export function validar<T>(schema: z.ZodType<T>, dado: unknown, arquivo: string): T {
  const r = schema.safeParse(dado);
  if (!r.success) throw new ConteudoInvalidoError(arquivo, formatarErros(r.error));
  return r.data;
}

export function lerYaml(texto: string, arquivo: string): unknown {
  try {
    return parse(texto);
  } catch (e) {
    throw new ConteudoInvalidoError(arquivo, [`YAML mal formado: ${(e as Error).message}`]);
  }
}

export const parseGrade = (yaml: string): Grade => validar(GradeSchema, lerYaml(yaml, 'grade.yaml'), 'conteudo/grade.yaml');

export const parseRubrica = (yaml: string, arquivo = 'rubrica'): Rubrica => validar(RubricaSchema, lerYaml(yaml, arquivo), arquivo);

export const parseFontes = (yaml: string): Fonte[] =>
  validar(FontesVerificadasSchema, lerYaml(yaml, 'fontes-verificadas.yaml'), 'curadoria/fontes-verificadas.yaml').fontes;

/**
 * Monta o conteúdo completo de uma ilha da comunidade a partir do ilha.yaml,
 * dos arquivos licao-XX.yaml e das fontes verificadas que citam a ilha.
 */
export function montarConteudoIlha(
  ilhaYaml: string,
  licoes: { arquivo: string; yaml: string }[],
  fontes: Fonte[],
): ConteudoIlha {
  const meta = lerYaml(ilhaYaml, 'ilha.yaml') as Record<string, unknown>;
  const numero = Number(meta?.ilha);
  const licoesValidas = [...licoes]
    .sort((a, b) => a.arquivo.localeCompare(b.arquivo))
    .map((l) => validar(LicaoSchema, lerYaml(l.yaml, l.arquivo), l.arquivo));
  return validar(
    ConteudoIlhaSchema,
    { ...meta, licoes: licoesValidas, fontes: fontes.filter((f) => f.ilhas.includes(numero)) },
    `ilha-${String(numero).padStart(2, '0')}`,
  );
}

/**
 * Regras que vão além do schema: tópicos usados nas lições precisam existir na
 * grade, e (para conteúdo completo) todo tópico obrigatório precisa ser coberto.
 */
export function checarCoberturaTopicos(conteudo: ConteudoIlha, grade: Grade, exigirTodos = true): string[] {
  const ilha = grade.ilhas.find((i) => i.numero === conteudo.ilha);
  if (!ilha) return [`Ilha ${conteudo.ilha} não existe na grade`];
  const obrigatorios = new Set(ilha.topicosObrigatorios.map((t) => t.id));
  const usados = new Set<string>();
  const problemas: string[] = [];
  for (const licao of conteudo.licoes) {
    if (licao.ilha !== conteudo.ilha) problemas.push(`Lição ${licao.id} diz ser da ilha ${licao.ilha}`);
    for (const ex of licao.exercicios) {
      usados.add(ex.topico);
      if (!obrigatorios.has(ex.topico)) problemas.push(`Exercício ${ex.id} usa tópico desconhecido "${ex.topico}"`);
    }
  }
  if (exigirTodos) {
    for (const t of obrigatorios) if (!usados.has(t)) problemas.push(`Tópico obrigatório "${t}" não tem nenhum exercício`);
  }
  const ids = new Set<string>();
  for (const l of conteudo.licoes) {
    for (const e of l.exercicios) {
      if (ids.has(e.id)) problemas.push(`Id de exercício repetido na ilha: ${e.id}`);
      ids.add(e.id);
    }
  }
  return problemas;
}
