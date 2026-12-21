/**
 * npm run validar-pr-aluno
 * Usado pela Action "automerge-alunos". Confere se um Pull Request de aluno:
 *  1. só mexe na pasta do próprio autor (alunos/<autor>/perfil.json e progresso.json),
 *     ou só ADICIONA pesquisa em comunidade/ilha-XX/<data>-<autor>.yaml
 *     ou proposta em desafios/propostos/<id>.yaml (até 2 por semana);
 *  2. passa nos schemas;
 *  3. não contém segredos (chaves de API, tokens).
 * Se tudo passar, a Action faz o merge automático.
 *
 * O código do PR NUNCA é executado: os arquivos são lidos como texto pela API.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { DesafioSchema, PerfilPublicoSchema, PesquisaComunidadeSchema, ProgressoPublicoSchema, formatarErros } from '../app/src/schemas';
import { semanaISO, deDia } from '../app/src/jogo/datas';
import { ler, listar } from './repo';

export interface ArquivoPR {
  caminho: string;
  status: 'added' | 'modified' | 'removed' | 'renamed' | 'copied' | 'changed' | 'unchanged';
  conteudo: string;
}

export const LIMITE_BYTES = 200_000;
export const MAX_PROPOSTAS_SEMANA = 2;

export const PADROES_SEGREDO: [string, RegExp][] = [
  ['chave da Anthropic', /sk-ant-[A-Za-z0-9_-]{10,}/],
  ['chave da OpenAI', /sk-(?:proj-)?[A-Za-z0-9]{20,}/],
  ['token do GitHub', /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/],
  ['chave do Google', /AIza[0-9A-Za-z_-]{30,}/],
  ['chave da AWS', /AKIA[0-9A-Z]{16}/],
  ['token do Slack', /xox[abprs]-[A-Za-z0-9-]{10,}/],
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

export function procurarSegredos(texto: string): string[] {
  return PADROES_SEGREDO.filter(([, re]) => re.test(texto)).map(([nome]) => nome);
}

export interface ResultadoValidacao {
  ok: boolean;
  problemas: string[];
  resumo: string[];
}

/** Validação pura (testável). `propostasExistentes` = desafios já no repositório (autor + data). */
export function validarPR(args: { autor: string; arquivos: ArquivoPR[]; propostasExistentes: { autor: string; criadoEm: string }[]; hoje?: Date }): ResultadoValidacao {
  const autor = args.autor.toLowerCase();
  const problemas: string[] = [];
  const resumo: string[] = [];
  const semana = semanaISO(args.hoje ?? new Date());
  let propostasNovas = 0;

  if (args.arquivos.length === 0) problemas.push('O Pull Request não tem arquivos.');
  if (args.arquivos.length > 20) problemas.push('Arquivos demais num só Pull Request (máximo 20).');

  for (const a of args.arquivos) {
    const p = a.caminho;
    const erro = (msg: string) => problemas.push(`${p}: ${msg}`);
    if (Buffer.byteLength(a.conteudo, 'utf8') > LIMITE_BYTES) erro('arquivo maior que 200 KB.');
    const segredos = procurarSegredos(a.conteudo);
    if (segredos.length) erro(`parece conter segredo (${segredos.join(', ')}). Remova e gere uma chave nova, porque esta já vazou.`);
    if (a.status === 'removed' || a.status === 'renamed') {
      erro('remover ou renomear arquivos não é permitido no merge automático.');
      continue;
    }

    const aluno = /^alunos\/([^/]+)\/(perfil|progresso)\.json$/.exec(p);
    const pesquisa = /^comunidade\/ilha-(\d{2})\/(\d{4}-\d{2}-\d{2})-([^/]+)\.yaml$/.exec(p);
    const desafio = /^desafios\/propostos\/([a-z0-9-]+)\.yaml$/.exec(p);

    try {
      if (aluno) {
        if (aluno[1].toLowerCase() !== autor) {
          erro(`fora da sua pasta. Você só pode alterar alunos/${args.autor}/.`);
          continue;
        }
        const schema = aluno[2] === 'perfil' ? PerfilPublicoSchema : ProgressoPublicoSchema;
        const r = schema.safeParse(JSON.parse(a.conteudo));
        if (!r.success) erro(formatarErros(r.error).join('; '));
        else if (r.data.usuario.toLowerCase() !== autor) erro(`o campo "usuario" precisa ser "${args.autor}".`);
        else resumo.push(`${p}: ok`);
      } else if (pesquisa) {
        if (a.status !== 'added') erro('pesquisas da comunidade só podem ser adicionadas, não editadas.');
        if (pesquisa[3].toLowerCase() !== autor) erro(`o nome do arquivo precisa terminar com -${args.autor}.yaml.`);
        const r = PesquisaComunidadeSchema.safeParse(parse(a.conteudo));
        if (!r.success) erro(formatarErros(r.error).join('; '));
        else {
          if (r.data.usuario.toLowerCase() !== autor) erro(`o campo "usuario" precisa ser "${args.autor}".`);
          if (r.data.ilha !== Number(pesquisa[1])) erro('o campo "ilha" não bate com a pasta.');
          if (r.data.data !== pesquisa[2]) erro('o campo "data" não bate com o nome do arquivo.');
          resumo.push(`${p}: ok`);
        }
      } else if (desafio) {
        if (a.status !== 'added') erro('propostas de desafio só podem ser adicionadas.');
        const r = DesafioSchema.safeParse(parse(a.conteudo));
        if (!r.success) erro(formatarErros(r.error).join('; '));
        else {
          if (r.data.autor.toLowerCase() !== autor) erro(`o campo "autor" precisa ser "${args.autor}".`);
          if (r.data.id !== desafio[1]) erro('o "id" precisa ser igual ao nome do arquivo.');
          propostasNovas++;
          resumo.push(`${p}: ok (proposta de desafio)`);
        }
      } else {
        erro('este caminho não é aceito no merge automático. Mudanças no jogo passam por revisão humana.');
      }
    } catch (e) {
      erro(`não consegui ler o arquivo (${(e as Error).message}).`);
    }
  }

  const daSemana = args.propostasExistentes.filter((d) => d.autor.toLowerCase() === autor && semanaISO(deDia(d.criadoEm)) === semana).length;
  if (propostasNovas && daSemana + propostasNovas > MAX_PROPOSTAS_SEMANA) {
    problemas.push(`Limite de ${MAX_PROPOSTAS_SEMANA} propostas de desafio por semana atingido (você já tem ${daSemana}).`);
  }
  return { ok: problemas.length === 0, problemas, resumo };
}

export function comentario(r: ResultadoValidacao, autor: string): string {
  if (r.ok) return `✅ Tudo certo, @${autor}! Os arquivos passaram nos schemas e na checagem de segredos. O merge automático vai acontecer em instantes. 🐞🔍`;
  return [`🔎 Oi, @${autor}! Encontrei alguns pontos antes do merge automático:`, '', ...r.problemas.map((p) => `- ${p}`), '', 'Corrija e envie de novo (pelo botão “Sincronizar” do jogo ou editando o PR). Dúvidas? Abra uma Discussion na categoria “Dúvidas por ilha”.'].join('\n');
}

async function principal() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  const numero = process.env.PR_NUMERO;
  const autor = process.env.PR_AUTOR;
  if (!token || !repo || !numero || !autor) {
    console.error('Defina GITHUB_TOKEN, GITHUB_REPOSITORY, PR_NUMERO e PR_AUTOR.');
    process.exit(2);
  }
  const cab = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  const arquivos: ArquivoPR[] = [];
  for (let pagina = 1; pagina <= 5; pagina++) {
    const r = await fetch(`https://api.github.com/repos/${repo}/pulls/${numero}/files?per_page=100&page=${pagina}`, { headers: cab });
    if (!r.ok) throw new Error(`Falha ao listar arquivos do PR: HTTP ${r.status}`);
    const lista = (await r.json()) as { filename: string; status: ArquivoPR['status']; raw_url: string }[];
    for (const f of lista) {
      const conteudo = f.status === 'removed' ? '' : await (await fetch(f.raw_url, { headers: { Authorization: `Bearer ${token}` } })).text();
      arquivos.push({ caminho: f.filename, status: f.status, conteudo });
    }
    if (lista.length < 100) break;
  }
  const propostasExistentes = listar('desafios', (n) => n.endsWith('.yaml')).map((a) => parse(ler(a)) as { autor: string; criadoEm: string });
  const r = validarPR({ autor, arquivos, propostasExistentes });
  for (const l of r.resumo) console.log(`✔ ${l}`);
  for (const p of r.problemas) console.log(`✖ ${p}`);
  writeFileSync(process.env.ARQUIVO_COMENTARIO ?? 'comentario-pr.md', comentario(r, autor));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `automerge=${r.ok}\n`);
  if (!r.ok) process.exitCode = 1;
}

if (process.argv[1]?.endsWith('validar-pr-aluno.ts')) {
  principal().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
