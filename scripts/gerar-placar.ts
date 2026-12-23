/**
 * npm run placar
 * Gera o site estático do GitHub Pages em placar/dist:
 *  - placar.json      ligas da semana, pódio da semana passada e ranking geral (só quem ativou "participaRanking")
 *  - certificados.json  IDs de certificados para a página de verificação
 *  - praca.json       discussões recentes (com GITHUB_TOKEN) e feed de conquistas
 *  - index.html e verificar.html (copiados de placar/)
 * Inclui sinais antifraude: não bloqueiam ninguém, só marcam para revisão humana.
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PerfilPublicoSchema, ProgressoPublicoSchema, type PerfilPublico, type ProgressoPublico } from '../app/src/schemas';
import { parseGrade } from '../app/src/conteudo/parse';
import { deDia, semanaISO } from '../app/src/jogo/datas';
import { montarLigas, semanaAnterior } from '../app/src/jogo/ligas';
import { diaBrasilia } from '../app/src/jogo/agenda';
import { RAIZ, existe, ler, listar } from './repo';

export const XP_MAX_SEMANA_PLAUSIVEL = 6000;

export interface Aluno {
  perfil: PerfilPublico;
  progresso: ProgressoPublico;
}

export function carregarAlunos(): Aluno[] {
  const usuarios = [...new Set(listar('alunos', (n) => n.endsWith('.json')).map((a) => a.split('/')[1]))];
  const alunos: Aluno[] = [];
  for (const u of usuarios) {
    if (!existe(`alunos/${u}/perfil.json`) || !existe(`alunos/${u}/progresso.json`)) continue;
    const perfil = PerfilPublicoSchema.safeParse(JSON.parse(ler(`alunos/${u}/perfil.json`)));
    const progresso = ProgressoPublicoSchema.safeParse(JSON.parse(ler(`alunos/${u}/progresso.json`)));
    if (perfil.success && progresso.success) alunos.push({ perfil: perfil.data, progresso: progresso.data });
  }
  return alunos;
}

/** Sinais de possível fraude (para revisão humana, nunca punição automática). */
export function alertasAntifraude(a: Aluno, todos: Aluno[]): string[] {
  const alertas: string[] = [];
  const semanas = Object.values(a.progresso.xpPorSemana);
  if (semanas.some((x) => x > XP_MAX_SEMANA_PLAUSIVEL)) alertas.push(`mais de ${XP_MAX_SEMANA_PLAUSIVEL} XP numa semana`);
  const soma = semanas.reduce((s, x) => s + x, 0);
  if (Math.abs(soma - a.progresso.xpTotal) > 1) alertas.push('XP total diferente da soma das semanas');
  const ilhas = a.progresso.ilhasConcluidas.map((i) => i.ilha).sort((x, y) => x - y);
  if (ilhas.some((n, i) => n !== i + 1)) alertas.push('ilhas concluídas fora de ordem');
  const hashes = new Set(a.progresso.ilhasConcluidas.map((i) => i.hashEntrega));
  const copia = todos.find((o) => o !== a && o.progresso.ilhasConcluidas.some((i) => hashes.has(i.hashEntrega)));
  if (copia) alertas.push(`entrega idêntica à de @${copia.perfil.usuario}`);
  const diasDesdeInicio = (Date.parse(a.progresso.atualizadoEm) - Date.parse(a.perfil.criadoEm)) / 86_400_000;
  if (ilhas.length > 0 && diasDesdeInicio / ilhas.length < 3) alertas.push('ilhas concluídas rápido demais (menos de 3 dias cada)');
  return alertas;
}

export function montarPlacar(alunos: Aluno[], agora = new Date()) {
  // O robô roda em UTC, mas a semana vira à meia-noite de Brasília.
  const semana = semanaISO(deDia(diaBrasilia(agora.getTime())));
  const grade = parseGrade(ler('conteudo/grade.yaml'));
  const participantes = alunos.filter((a) => a.perfil.participaRanking);
  const candidatos = participantes.map((a) => ({ usuario: a.perfil.usuario, apelido: a.perfil.apelido, xpPorSemana: a.progresso.xpPorSemana, ilhasConcluidas: a.progresso.ilhasConcluidas, alertas: alertasAntifraude(a, alunos) }));
  const passada = semanaAnterior(semana);
  const semanaPassada = { semana: passada, ligas: montarLigas(candidatos, passada, grade).map((l) => ({ ...l, pessoas: l.pessoas.filter((p) => p.posicao <= 3) })) };
  const ranking = participantes
    .map((a) => ({
      usuario: a.perfil.usuario,
      apelido: a.perfil.apelido,
      nivel: a.perfil.nivel,
      xpSemana: a.progresso.xpPorSemana[semana] ?? 0,
      xpTotal: a.progresso.xpTotal,
      ofensiva: a.progresso.ofensiva,
      ilhas: a.progresso.ilhasConcluidas.length,
      alertas: alertasAntifraude(a, alunos),
    }))
    .sort((x, y) => y.xpSemana - x.xpSemana || y.xpTotal - x.xpTotal || x.usuario.localeCompare(y.usuario));
  return { geradoEm: agora.toISOString(), semana, ligas: montarLigas(candidatos, semana, grade), semanaPassada, ranking };
}

export function montarCertificados(alunos: Aluno[]) {
  return alunos.flatMap((a) => a.progresso.certificados.map((c) => ({ ...c, usuario: a.perfil.usuario, apelido: a.perfil.apelido })));
}

export function montarFeed(alunos: Aluno[]) {
  const feed = alunos
    .filter((a) => a.perfil.participaRanking)
    .flatMap((a) => a.progresso.ilhasConcluidas.map((i) => ({ texto: `@${a.perfil.usuario} concluiu a Ilha ${i.ilha}! 🎉`, data: i.data })));
  return feed.sort((x, y) => y.data.localeCompare(x.data)).slice(0, 50);
}

async function buscarDiscussoes(): Promise<unknown[]> {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !repo) return [];
  const [dono, nome] = repo.split('/');
  const consulta = `query($dono:String!,$nome:String!){repository(owner:$dono,name:$nome){discussions(first:20,orderBy:{field:CREATED_AT,direction:DESC}){nodes{title url createdAt author{login} category{name} comments{totalCount}}}}}`;
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: consulta, variables: { dono, nome } }) });
  if (!r.ok) return [];
  const j = (await r.json()) as { data?: { repository?: { discussions?: { nodes: { title: string; url: string; createdAt: string; author: { login: string } | null; category: { name: string }; comments: { totalCount: number } }[] } } } };
  return (j.data?.repository?.discussions?.nodes ?? []).map((d) => ({ titulo: d.title, url: d.url, criadaEm: d.createdAt, autor: d.author?.login ?? 'fantasma', categoria: d.category.name, comentarios: d.comments.totalCount }));
}

async function principal() {
  const alunos = carregarAlunos();
  const saida = join(RAIZ, 'placar', 'dist');
  mkdirSync(saida, { recursive: true });
  const json = (n: string, d: unknown) => writeFileSync(join(saida, n), JSON.stringify(d, null, 2));
  json('placar.json', montarPlacar(alunos));
  json('certificados.json', montarCertificados(alunos));
  json('praca.json', { geradoEm: new Date().toISOString(), discussoes: await buscarDiscussoes(), feed: montarFeed(alunos) });
  for (const f of ['index.html', 'verificar.html']) copyFileSync(join(RAIZ, 'placar', f), join(saida, f));
  writeFileSync(join(saida, '.nojekyll'), '');
  console.log(`✔ Placar gerado em placar/dist com ${alunos.length} aluno(s).`);
}

if (process.argv[1]?.endsWith('gerar-placar.ts')) {
  principal().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
