/**
 * npm run validar-conteudo
 * Valida TODO o conteúdo versionado contra os schemas: grade, ilhas base,
 * rubricas, curadoria, pastas de alunos, pesquisas da comunidade e desafios.
 */
import { basename, dirname } from 'node:path';
import { parse } from 'yaml';
import {
  checarCoberturaTopicos,
  montarConteudoIlha,
  parseFontes,
  parseGrade,
  parseRubrica,
  ConteudoInvalidoError,
} from '../app/src/conteudo/parse';
import {
  DesafioSchema,
  PerfilPublicoSchema,
  PesquisaComunidadeSchema,
  ProgressoPublicoSchema,
  formatarErros,
} from '../app/src/schemas';
import { ler, listar } from './repo';

export function validarTudo(): { erros: string[]; resumo: string[] } {
  const erros: string[] = [];
  const resumo: string[] = [];
  const tentar = (arquivo: string, fn: () => void) => {
    try {
      fn();
    } catch (e) {
      if (e instanceof ConteudoInvalidoError) erros.push(...e.problemas.map((p) => `${e.arquivo}: ${p}`));
      else erros.push(`${arquivo}: ${(e as Error).message}`);
    }
  };

  let grade: ReturnType<typeof parseGrade> | undefined;
  tentar('conteudo/grade.yaml', () => {
    grade = parseGrade(ler('conteudo/grade.yaml'));
    resumo.push(`grade.yaml: ${grade.ilhas.length} ilhas em ${grade.temporadas.length} temporadas`);
  });

  let fontes: ReturnType<typeof parseFontes> = [];
  tentar('curadoria/fontes-verificadas.yaml', () => {
    fontes = parseFontes(ler('curadoria/fontes-verificadas.yaml'));
    const ids = new Set<string>();
    for (const f of fontes) {
      if (ids.has(f.id)) erros.push(`curadoria/fontes-verificadas.yaml: id repetido "${f.id}"`);
      ids.add(f.id);
    }
    resumo.push(`fontes-verificadas.yaml: ${fontes.length} fontes`);
  });

  const rubricas = new Set<string>();
  for (const arq of listar('conteudo/rubricas', (n) => n.endsWith('.yaml'))) {
    tentar(arq, () => {
      const r = parseRubrica(ler(arq), arq);
      if (`${r.id}.yaml` !== basename(arq)) erros.push(`${arq}: o id "${r.id}" precisa ser igual ao nome do arquivo`);
      rubricas.add(r.id);
    });
  }
  resumo.push(`rubricas: ${rubricas.size}`);

  const pastasIlha = [...new Set(listar('conteudo/base', (n) => n === 'ilha.yaml').map((a) => dirname(a)))];
  for (const pasta of pastasIlha) {
    tentar(pasta, () => {
      const licoes = listar(pasta, (n) => /^licao-\d{2}\.yaml$/.test(n)).map((arquivo) => ({ arquivo, yaml: ler(arquivo) }));
      const conteudo = montarConteudoIlha(ler(`${pasta}/ilha.yaml`), licoes, fontes);
      const esperado = `ilha-${String(conteudo.ilha).padStart(2, '0')}`;
      if (basename(pasta) !== esperado) erros.push(`${pasta}: a pasta deveria se chamar ${esperado}`);
      if (grade) erros.push(...checarCoberturaTopicos(conteudo, grade).map((p) => `${pasta}: ${p}`));
      if (!rubricas.has(conteudo.avaliacao.rubrica)) erros.push(`${pasta}: rubrica "${conteudo.avaliacao.rubrica}" não existe`);
      const exercicios = conteudo.licoes.reduce((s, l) => s + l.exercicios.length, 0);
      resumo.push(`${pasta}: ${conteudo.licoes.length} lições, ${exercicios} exercícios`);
    });
  }

  const json = (arq: string) => JSON.parse(ler(arq));
  const alunos = listar('alunos', (n) => n.endsWith('.json'));
  for (const arq of alunos) {
    tentar(arq, () => {
      const partes = arq.split('/');
      if (partes.length !== 3) throw new Error('arquivos de aluno ficam em alunos/<usuario>/<arquivo>.json');
      const [, usuario, nome] = partes;
      const schema = nome === 'perfil.json' ? PerfilPublicoSchema : nome === 'progresso.json' ? ProgressoPublicoSchema : null;
      if (!schema) throw new Error('só são permitidos perfil.json e progresso.json');
      const r = schema.safeParse(json(arq));
      if (!r.success) throw new Error(formatarErros(r.error).join('; '));
      if (r.data.usuario.toLowerCase() !== usuario.toLowerCase()) throw new Error(`"usuario" (${r.data.usuario}) diferente da pasta (${usuario})`);
    });
  }
  resumo.push(`alunos: ${new Set(alunos.map((a) => a.split('/')[1])).size}`);

  for (const arq of listar('comunidade', (n) => n.endsWith('.yaml'))) {
    tentar(arq, () => {
      const r = PesquisaComunidadeSchema.safeParse(parse(ler(arq)));
      if (!r.success) throw new Error(formatarErros(r.error).join('; '));
    });
  }

  for (const arq of listar('desafios', (n) => n.endsWith('.yaml'))) {
    tentar(arq, () => {
      const r = DesafioSchema.safeParse(parse(ler(arq)));
      if (!r.success) throw new Error(formatarErros(r.error).join('; '));
      if (`${r.data.id}.yaml` !== basename(arq)) throw new Error(`o id "${r.data.id}" precisa ser igual ao nome do arquivo`);
    });
  }

  return { erros, resumo };
}

if (process.argv[1]?.endsWith('validar-conteudo.ts')) {
  const { erros, resumo } = validarTudo();
  for (const r of resumo) console.log(`✔ ${r}`);
  if (erros.length) {
    console.error(`\n✖ ${erros.length} problema(s) encontrado(s):`);
    for (const e of erros) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log('\nTudo certo: todo o conteúdo passou nos schemas. 🐞🔍');
}
