// @vitest-environment node
import type { IncomingMessage } from 'node:http';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { caminhoSeguro, origemLocal } from './vite-plugin-arquivos';

const raiz = resolve('/tmp/repo/meu-progresso');

describe('plugin de arquivos do meu-progresso', () => {
  it('aceita só .json, .md e .yaml dentro da pasta', () => {
    expect(caminhoSeguro(raiz, 'progresso.json')).toBe(resolve(raiz, 'progresso.json'));
    expect(caminhoSeguro(raiz, 'ilhas/ilha-02/conteudo.json')).toBe(resolve(raiz, 'ilhas/ilha-02/conteudo.json'));
    expect(caminhoSeguro(raiz, 'notas.md')).not.toBeNull();
  });
  it('bloqueia path traversal, extensões perigosas e caminhos vazios', () => {
    expect(caminhoSeguro(raiz, '../package.json')).toBeNull();
    expect(caminhoSeguro(raiz, '../../etc/passwd.json')).toBeNull();
    expect(caminhoSeguro(raiz, '/etc/x.json')).toBeNull();
    expect(caminhoSeguro(raiz, 'script.js')).toBeNull();
    expect(caminhoSeguro(raiz, '.env')).toBeNull();
    expect(caminhoSeguro(raiz, 'a\0.json')).toBeNull();
    expect(caminhoSeguro(raiz, null)).toBeNull();
  });
  it('só aceita pedidos vindos de localhost', () => {
    const req = (host: string, origin?: string) => ({ headers: { host, origin } }) as unknown as IncomingMessage;
    expect(origemLocal(req('localhost:5173'))).toBe(true);
    expect(origemLocal(req('localhost:5173', 'http://localhost:5173'))).toBe(true);
    expect(origemLocal(req('localhost:5173', 'https://site-malicioso.com'))).toBe(false);
    expect(origemLocal(req('meu-ip.exemplo:5173'))).toBe(false);
  });
});
