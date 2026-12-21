/**
 * npm run verificar-links
 * Confere se os links da curadoria (e das pesquisas da comunidade) ainda abrem.
 * Gera um relatório em markdown. Com --estrito, falha se algum link oficial quebrou.
 */
import { writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { parseFontes } from '../app/src/conteudo/parse';
import { ler, listar } from './repo';

export type Situacao = 'ok' | 'redirecionado' | 'quebrado' | 'bloqueado' | 'erro';

export function classificar(status: number | null): Situacao {
  if (status === null) return 'erro';
  if (status >= 200 && status < 300) return 'ok';
  if (status >= 300 && status < 400) return 'redirecionado';
  if (status === 401 || status === 403 || status === 429) return 'bloqueado';
  return 'quebrado';
}

async function checar(url: string): Promise<{ status: number | null; final?: string }> {
  const tentar = async (metodo: 'HEAD' | 'GET') => {
    const r = await fetch(url, { method: metodo, redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'BugQuest.IA verificador de links' } });
    return { status: r.status, final: r.url };
  };
  try {
    const h = await tentar('HEAD');
    return h.status === 405 || h.status === 404 || h.status === 403 ? await tentar('GET') : h;
  } catch {
    try {
      return await tentar('GET');
    } catch {
      return { status: null };
    }
  }
}

async function principal() {
  const estrito = process.argv.includes('--estrito');
  const oficiais = parseFontes(ler('curadoria/fontes-verificadas.yaml')).map((f) => ({ id: f.id, url: f.url, origem: 'curadoria' }));
  const comunidade = listar('comunidade', (n) => n.endsWith('.yaml')).flatMap((a) => ((parse(ler(a)) as { fontes?: { id: string; url: string }[] }).fontes ?? []).map((f) => ({ id: f.id, url: f.url, origem: a })));
  const linhas = ['| Situação | Fonte | Origem | Status |', '| --- | --- | --- | --- |'];
  let quebradosOficiais = 0;
  for (const f of [...oficiais, ...comunidade]) {
    const r = await checar(f.url);
    const s = classificar(r.status);
    if (f.origem === 'curadoria' && (s === 'quebrado' || s === 'erro')) quebradosOficiais++;
    const icone = { ok: '✅', redirecionado: '↪️', bloqueado: '🔒', quebrado: '❌', erro: '⚠️' }[s];
    linhas.push(`| ${icone} ${s} | [${f.id}](${f.url}) | ${f.origem} | ${r.status ?? 'sem resposta'} |`);
    console.log(`${icone} ${f.id}: ${r.status ?? 'sem resposta'}`);
  }
  const relatorio = `# Verificação de links (${new Date().toISOString().slice(0, 10)})\n\n${linhas.join('\n')}\n\n“Bloqueado” costuma ser proteção anti-robô do site: confira manualmente no navegador.\n`;
  writeFileSync(process.env.ARQUIVO_RELATORIO ?? 'relatorio-links.md', relatorio);
  if (estrito && quebradosOficiais) {
    console.error(`✖ ${quebradosOficiais} link(s) da curadoria oficial quebrado(s).`);
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith('verificar-links.ts')) void principal();
