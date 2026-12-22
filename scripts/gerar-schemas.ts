/**
 * npm run gerar-schemas
 * Exporta os schemas Zod como JSON Schema em conteudo/schemas/, para quem
 * gera conteúdo com outras ferramentas (Modo B, editores, outras IAs).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import * as S from '../app/src/schemas';
import { RAIZ } from './repo';

export const SCHEMAS_EXPORTADOS: Record<string, z.ZodType> = {
  grade: S.GradeSchema,
  licao: S.LicaoSchema,
  exercicio: S.ExercicioSchema,
  fonte: S.FonteSchema,
  'fontes-verificadas': S.FontesVerificadasSchema,
  'conteudo-ilha': S.ConteudoIlhaSchema,
  'reforco-ilha': S.ReforcoIlhaSchema,
  'enunciado-avaliacao': S.EnunciadoAvaliacaoSchema,
  rubrica: S.RubricaSchema,
  'resultado-avaliacao': S.ResultadoAvaliacaoSchema,
  'correcao-ia': S.CorrecaoIASchema,
  'relato-cacada': S.RelatoCacadaSchema,
  'confirmacao-cacada': S.ConfirmacaoCacadaSchema,
  certificado: S.CertificadoSchema,
  'perfil-publico': S.PerfilPublicoSchema,
  'progresso-publico': S.ProgressoPublicoSchema,
  'pesquisa-comunidade': S.PesquisaComunidadeSchema,
  desafio: S.DesafioSchema,
};

export function gerarJsonSchemas(): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(SCHEMAS_EXPORTADOS).map(([nome, schema]) => [
      nome,
      {
        $id: `https://github.com/Icarohsilva/bugquest-ia/conteudo/schemas/${nome}.schema.json`,
        ...z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }),
      },
    ]),
  );
}

if (process.argv[1]?.endsWith('gerar-schemas.ts')) {
  const pasta = join(RAIZ, 'conteudo/schemas');
  mkdirSync(pasta, { recursive: true });
  for (const [nome, json] of Object.entries(gerarJsonSchemas())) {
    writeFileSync(join(pasta, `${nome}.schema.json`), JSON.stringify(json, null, 2) + '\n');
    console.log(`✔ conteudo/schemas/${nome}.schema.json`);
  }
}
