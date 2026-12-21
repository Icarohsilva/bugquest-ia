/**
 * Plugin do servidor de desenvolvimento: espelha o progresso em arquivos na
 * pasta meu-progresso/ (ignorada pelo git), para backup e para o Modo B
 * (Claude Code e outras IAs leem e escrevem nesses mesmos arquivos).
 *
 * Segurança: só aceita requisições de localhost, só mexe dentro de
 * meu-progresso/ e só em arquivos .json, .md e .yaml de até 5 MB.
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { dirname, join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';

const EXTENSOES = /\.(json|md|yaml)$/;
const LIMITE = 5 * 1024 * 1024;

export function caminhoSeguro(raiz: string, caminho: string | null): string | null {
  if (!caminho || !EXTENSOES.test(caminho) || caminho.includes('\0')) return null;
  const alvo = resolve(raiz, caminho);
  if (alvo !== raiz && !alvo.startsWith(raiz + sep)) return null;
  return alvo;
}

export function origemLocal(req: IncomingMessage): boolean {
  const host = (req.headers.host ?? '').split(':')[0];
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(host);
  const origem = req.headers.origin;
  if (!origem) return local;
  try {
    return local && ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origem).hostname);
  } catch {
    return false;
  }
}

function listar(dir: string, base: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => {
    const c = join(dir, n);
    if (statSync(c).isDirectory()) return listar(c, base);
    return EXTENSOES.test(n) ? [relative(base, c).split(sep).join('/')] : [];
  });
}

export function pluginArquivos(raizRepo: string): Plugin {
  const raiz = resolve(raizRepo, 'meu-progresso');
  return {
    name: 'bugquest-arquivos',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/__bugquest/')) return next();
        if (!origemLocal(req)) {
          res.statusCode = 403;
          return res.end('Somente localhost');
        }
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname === '/__bugquest/listar') {
          const pasta = url.searchParams.get('pasta') ?? '';
          const dir = resolve(raiz, pasta);
          if (dir !== raiz && !dir.startsWith(raiz + sep)) {
            res.statusCode = 400;
            return res.end('Pasta inválida');
          }
          res.setHeader('content-type', 'application/json');
          return res.end(JSON.stringify(listar(dir, raiz)));
        }
        if (url.pathname !== '/__bugquest/arquivo') return next();
        const alvo = caminhoSeguro(raiz, url.searchParams.get('caminho'));
        if (!alvo) {
          res.statusCode = 400;
          return res.end('Caminho inválido');
        }
        if (req.method === 'GET') {
          if (!existsSync(alvo)) {
            res.statusCode = 404;
            return res.end('Não encontrado');
          }
          return res.end(readFileSync(alvo));
        }
        if (req.method === 'PUT') {
          const partes: Buffer[] = [];
          let tamanho = 0;
          req.on('data', (p: Buffer) => {
            tamanho += p.length;
            if (tamanho <= LIMITE) partes.push(p);
          });
          req.on('end', () => {
            if (tamanho > LIMITE) {
              res.statusCode = 413;
              return res.end('Arquivo grande demais');
            }
            mkdirSync(dirname(alvo), { recursive: true });
            writeFileSync(alvo, Buffer.concat(partes));
            res.statusCode = 204;
            res.end();
          });
          return;
        }
        res.statusCode = 405;
        res.end();
      });
    },
  };
}
