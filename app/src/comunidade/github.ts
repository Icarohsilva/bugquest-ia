/**
 * Sincronização do Modo comunidade pela API REST do GitHub.
 * Fluxo: garante o fork → atualiza com o original → cria um branch →
 * grava os arquivos em alunos/<usuario>/ → abre um Pull Request.
 * O token fica só no navegador do aluno e só é enviado para api.github.com.
 */
import { DONO_REPO, NOME_REPO } from '../config';

const API = 'https://api.github.com';

export class ErroGitHub extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

type Requisitar = (caminho: string, init?: RequestInit) => Promise<Response>;

export function criarCliente(token: string, f: typeof fetch = fetch): Requisitar {
  return (caminho, init = {}) =>
    f(`${API}${caminho}`, {
      ...init,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
    });
}

async function json<T>(r: Response, contexto: string): Promise<T> {
  if (!r.ok) {
    const corpo = await r.text().catch(() => '');
    const dica = r.status === 401 ? ' Confira se o token está certo e não expirou.' : r.status === 403 ? ' O token precisa de permissão de escrita em "Contents" e "Pull requests".' : '';
    throw new ErroGitHub(`${contexto} falhou (HTTP ${r.status}).${dica} ${corpo.slice(0, 200)}`, r.status);
  }
  return (await r.json()) as T;
}

export function base64Utf8(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface ArquivoSync {
  caminho: string;
  conteudo: string;
}

export async function sincronizar(args: { token: string; arquivos: ArquivoSync[]; titulo: string; corpo: string; aoProgredir?: (msg: string) => void; f?: typeof fetch; pausaMs?: number }): Promise<{ urlPR: string; usuario: string }> {
  const gh = criarCliente(args.token, args.f);
  const passo = args.aoProgredir ?? (() => {});
  const pausa = args.pausaMs ?? 2000;

  passo('Conferindo seu usuário no GitHub…');
  const { login } = await json<{ login: string }>(await gh('/user'), 'Ler usuário');
  for (const a of args.arquivos) {
    if (!a.caminho.startsWith(`alunos/${login}/`) && !a.caminho.startsWith('comunidade/') && !a.caminho.startsWith('desafios/propostos/')) {
      throw new ErroGitHub(`O arquivo ${a.caminho} está fora da sua pasta (alunos/${login}/). O usuário do token é "${login}": confira o usuário em Configurações.`);
    }
  }

  passo('Garantindo o seu fork do BugQuest.IA…');
  await json(await gh(`/repos/${DONO_REPO}/${NOME_REPO}/forks`, { method: 'POST', body: JSON.stringify({ default_branch_only: true }) }), 'Criar fork');
  let ref: { object: { sha: string } } | null = null;
  for (let i = 0; i < 10 && !ref; i++) {
    const r = await gh(`/repos/${login}/${NOME_REPO}/git/ref/heads/main`);
    if (r.ok) ref = (await r.json()) as { object: { sha: string } };
    else await esperar(pausa);
  }
  if (!ref) throw new ErroGitHub('O fork ainda não ficou pronto. Espere 1 minuto e tente de novo.');

  passo('Atualizando o fork com o repositório original…');
  const sync = await gh(`/repos/${login}/${NOME_REPO}/merge-upstream`, { method: 'POST', body: JSON.stringify({ branch: 'main' }) });
  if (sync.ok) ref = await json<{ object: { sha: string } }>(await gh(`/repos/${login}/${NOME_REPO}/git/ref/heads/main`), 'Ler main');

  const branch = `sync-${login.toLowerCase()}-${Date.now()}`;
  passo('Criando um branch para a sincronização…');
  await json(await gh(`/repos/${login}/${NOME_REPO}/git/refs`, { method: 'POST', body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: ref.object.sha }) }), 'Criar branch');

  for (const a of args.arquivos) {
    passo(`Gravando ${a.caminho}…`);
    const atual = await gh(`/repos/${login}/${NOME_REPO}/contents/${a.caminho}?ref=${branch}`);
    const sha = atual.ok ? ((await atual.json()) as { sha: string }).sha : undefined;
    await json(
      await gh(`/repos/${login}/${NOME_REPO}/contents/${a.caminho}`, { method: 'PUT', body: JSON.stringify({ message: `chore(aluno): sincroniza ${a.caminho}`, content: base64Utf8(a.conteudo), branch, ...(sha ? { sha } : {}) }) }),
      `Gravar ${a.caminho}`,
    );
  }

  passo('Abrindo o Pull Request…');
  const pr = await json<{ html_url: string }>(await gh(`/repos/${DONO_REPO}/${NOME_REPO}/pulls`, { method: 'POST', body: JSON.stringify({ title: args.titulo, head: `${login}:${branch}`, base: 'main', body: args.corpo, maintainer_can_modify: true }) }), 'Abrir Pull Request');
  return { urlPR: pr.html_url, usuario: login };
}
