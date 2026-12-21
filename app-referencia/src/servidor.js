/**
 * Loja Bugada: servidor HTTP sem dependências (node:http + node:sqlite).
 * Rode com: npm run loja (na raiz do repositório) e abra http://localhost:3000
 */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarBanco } from './banco.js';
import { filtrarProdutos, resumoCarrinho, validarCliente, validarCupom, validarQuantidade } from './regras.js';
import { responder } from './assistente.js';

const PASTA_PUBLICA = fileURLToPath(new URL('../public/', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

function enviar(res, status, dados) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(dados));
}

async function lerCorpo(req) {
  let texto = '';
  for await (const parte of req) {
    texto += parte;
    if (texto.length > 100_000) throw Object.assign(new Error('Corpo muito grande'), { status: 413 });
  }
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch {
    throw Object.assign(new Error('JSON inválido'), { status: 400 });
  }
}

export function criarApp(db = criarBanco()) {
  const produtos = () => db.prepare('SELECT * FROM produtos').all();
  const itensDo = (id) => db.prepare('SELECT p.id, p.nome, p.preco, i.quantidade FROM itens i JOIN produtos p ON p.id = i.produto WHERE i.carrinho = ?').all(id);
  const carrinho = (id) => db.prepare('SELECT * FROM carrinhos WHERE id = ?').get(id);

  const rotas = [
    ['GET', /^\/api\/produtos$/, (_req, url) => [200, filtrarProdutos(produtos(), Object.fromEntries(url.searchParams))]],
    [
      'GET',
      /^\/api\/produtos\/(\d+)$/,
      (_req, _url, [id]) => {
        const p = db.prepare('SELECT * FROM produtos WHERE id = ?').get(Number(id));
        return p ? [200, p] : [404, { erro: 'Produto não encontrado.' }];
      },
    ],
    [
      'POST',
      /^\/api\/clientes$/,
      async (req) => {
        const corpo = await lerCorpo(req);
        const v = validarCliente(corpo);
        if (!v.ok) return [400, { erros: v.erros }];
        try {
          const r = db.prepare('INSERT INTO clientes (nome, email, cpf, senha) VALUES (?, ?, ?, ?)').run(corpo.nome, corpo.email, Number(v.cpf), corpo.senha);
          return [201, { id: Number(r.lastInsertRowid), nome: corpo.nome, email: corpo.email }];
        } catch {
          return [409, { erros: ['E-mail já cadastrado.'] }];
        }
      },
    ],
    [
      'POST',
      /^\/api\/login$/,
      async (req) => {
        const { email, senha } = await lerCorpo(req);
        const c = db.prepare('SELECT id, nome FROM clientes WHERE email = ? AND senha = ?').get(email ?? '', senha ?? '');
        return c ? [200, { token: `cliente-${c.id}`, nome: c.nome }] : [401, { erro: 'E-mail ou senha incorretos.' }];
      },
    ],
    [
      'POST',
      /^\/api\/carrinhos$/,
      () => {
        const id = randomUUID();
        db.prepare('INSERT INTO carrinhos (id) VALUES (?)').run(id);
        return [201, { id }];
      },
    ],
    [
      'GET',
      /^\/api\/carrinhos\/([\w-]+)$/,
      (_req, url, [id]) => {
        const c = carrinho(id);
        if (!c) return [404, { erro: 'Carrinho não encontrado.' }];
        return [200, resumoCarrinho(itensDo(id), JSON.parse(c.cupons), url.searchParams.get('cep'))];
      },
    ],
    [
      'POST',
      /^\/api\/carrinhos\/([\w-]+)\/itens$/,
      async (req, _url, [id]) => {
        if (!carrinho(id)) return [404, { erro: 'Carrinho não encontrado.' }];
        const { produtoId, quantidade } = await lerCorpo(req);
        const v = validarQuantidade(quantidade ?? 1);
        if (!v.ok) return [400, { erro: v.motivo }];
        if (!db.prepare('SELECT 1 FROM produtos WHERE id = ?').get(Number(produtoId))) return [404, { erro: 'Produto não encontrado.' }];
        if (v.quantidade === 0) db.prepare('DELETE FROM itens WHERE carrinho = ? AND produto = ?').run(id, Number(produtoId));
        else db.prepare('INSERT INTO itens (carrinho, produto, quantidade) VALUES (?, ?, ?) ON CONFLICT(carrinho, produto) DO UPDATE SET quantidade = excluded.quantidade').run(id, Number(produtoId), v.quantidade);
        return [200, resumoCarrinho(itensDo(id), JSON.parse(carrinho(id).cupons), null)];
      },
    ],
    [
      'POST',
      /^\/api\/carrinhos\/([\w-]+)\/cupons$/,
      async (req, _url, [id]) => {
        const c = carrinho(id);
        if (!c) return [404, { erro: 'Carrinho não encontrado.' }];
        const { codigo } = await lerCorpo(req);
        const v = validarCupom(codigo);
        if (!v.ok) return [400, { erro: v.motivo }];
        const cupons = [...JSON.parse(c.cupons), String(codigo).trim()];
        db.prepare('UPDATE carrinhos SET cupons = ? WHERE id = ?').run(JSON.stringify(cupons), id);
        return [200, resumoCarrinho(itensDo(id), cupons, null)];
      },
    ],
    [
      'POST',
      /^\/api\/carrinhos\/([\w-]+)\/pedido$/,
      async (req, _url, [id]) => {
        const c = carrinho(id);
        if (!c) return [404, { erro: 'Carrinho não encontrado.' }];
        const { cep } = await lerCorpo(req);
        if (!cep) return [400, { erro: 'Informe o CEP.' }];
        const itens = itensDo(id);
        if (!itens.length) return [400, { erro: 'Carrinho vazio.' }];
        const resumo = resumoCarrinho(itens, JSON.parse(c.cupons), cep);
        const cliente = /^cliente-(\d+)$/.exec(req.headers.authorization?.replace('Bearer ', '') ?? '')?.[1];
        const r = db.prepare('INSERT INTO pedidos (carrinho, cliente, cep, total, criadoEm) VALUES (?, ?, ?, ?, ?)').run(id, cliente ? Number(cliente) : null, String(cep), resumo.total, new Date().toISOString());
        return [201, { pedido: Number(r.lastInsertRowid), ...resumo }];
      },
    ],
    [
      'GET',
      /^\/api\/frete$/,
      (_req, url) => {
        const cep = url.searchParams.get('cep');
        if (!cep) return [400, { erro: 'Informe o CEP.' }];
        return [200, resumoCarrinho([{ preco: Number(url.searchParams.get('subtotal') ?? 0), quantidade: 1 }], [], cep)];
      },
    ],
    [
      'POST',
      /^\/api\/assistente$/,
      async (req) => {
        const { mensagem } = await lerCorpo(req);
        if (!mensagem) return [400, { erro: 'Escreva uma mensagem.' }];
        return [200, await responder(mensagem)];
      },
    ],
  ];

  return async function app(req, res) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    try {
      if (url.pathname.startsWith('/api/')) {
        for (const [metodo, padrao, acao] of rotas) {
          const m = padrao.exec(url.pathname);
          if (m && metodo === req.method) {
            const [status, dados] = await acao(req, url, m.slice(1));
            return enviar(res, status, dados);
          }
        }
        return enviar(res, 404, { erro: 'Rota não encontrada.' });
      }
      const caminho = normalize(join(PASTA_PUBLICA, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
      if (!caminho.startsWith(PASTA_PUBLICA)) return enviar(res, 403, { erro: 'Proibido.' });
      const conteudo = await readFile(caminho);
      res.writeHead(200, { 'Content-Type': TIPOS[extname(caminho)] ?? 'application/octet-stream' });
      res.end(conteudo);
    } catch (e) {
      if (e && typeof e === 'object' && 'code' in e && e.code === 'ENOENT') return enviar(res, 404, { erro: 'Arquivo não encontrado.' });
      const status = e && typeof e === 'object' && 'status' in e ? e.status : 500;
      enviar(res, status, { erro: status === 500 ? 'Erro interno.' : e.message });
    }
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const porta = Number(process.env.LOJA_PORTA ?? 3000);
  createServer(criarApp()).listen(porta, 'localhost', () => {
    console.log(`🐞 Loja Bugada rodando em http://localhost:${porta}`);
    console.log(process.env.ANTHROPIC_API_KEY ? 'Assistente: usando modelo de linguagem.' : 'Assistente: modo offline (sem chave de API).');
  });
}
