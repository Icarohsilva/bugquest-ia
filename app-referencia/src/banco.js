/** Banco em memória (SQLite embutido do Node). A loja zera ao reiniciar. */
import { DatabaseSync } from 'node:sqlite';

const PRODUTOS = [
  ['Café especial 250 g', 'mercearia', 34.9, 'cafe.svg'],
  ['Caneca de cerâmica "Funciona na minha máquina"', 'casa', 49.9, 'caneca.svg'],
  ['Camiseta Bug Hunter', 'roupas', 79.9, 'camiseta.svg'],
  ['Moletom Teste de Regressão', 'roupas', 159.9, 'moletom.svg'],
  ['Adesivos de lupa (kit com 10)', 'papelaria', 12.5, 'adesivos.svg'],
  ['Caderno pontilhado A5', 'papelaria', 29.9, 'caderno.svg'],
  ['Pato de borracha para depuração', 'casa', 19.9, 'pato.svg'],
  ['Fone com cancelamento de ruído', 'eletronicos', 349.0, 'fone.svg'],
  ['Teclado mecânico compacto', 'eletronicos', 289.9, 'teclado.svg'],
  ['Chá de camomila (para dias de deploy)', 'mercearia', 18.0, 'cha.svg'],
  ['Garrafa térmica 500 ml', 'casa', 59.9, 'garrafa.svg'],
  ['Mouse sem fio', 'eletronicos', 99.9, 'mouse.svg'],
];

export function criarBanco() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE produtos (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, categoria TEXT NOT NULL, preco REAL NOT NULL, imagem TEXT NOT NULL);
    CREATE TABLE clientes (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, email TEXT NOT NULL UNIQUE, cpf INTEGER NOT NULL, senha TEXT NOT NULL);
    CREATE TABLE carrinhos (id TEXT PRIMARY KEY, cupons TEXT NOT NULL DEFAULT '[]');
    CREATE TABLE itens (carrinho TEXT NOT NULL, produto INTEGER NOT NULL, quantidade INTEGER NOT NULL, PRIMARY KEY (carrinho, produto));
    CREATE TABLE pedidos (id INTEGER PRIMARY KEY, carrinho TEXT NOT NULL, cliente INTEGER, cep TEXT NOT NULL, total REAL NOT NULL, criadoEm TEXT NOT NULL);
  `);
  const ins = db.prepare('INSERT INTO produtos (nome, categoria, preco, imagem) VALUES (?, ?, ?, ?)');
  for (const p of PRODUTOS) ins.run(...p);
  return db;
}
