// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { montarServiceWorker } from './vite-plugin-pwa';

let pasta = '';
const por = (nome: string, texto: string) => writeFileSync(join(pasta, nome), texto);
const lista = (sw: string) => JSON.parse(/const ARQUIVOS = (.*);/.exec(sw)![1]) as string[];
const versao = (sw: string) => /const VERSAO = '(.*)';/.exec(sw)![1];

beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'bugquest-sw-'));
  for (const d of ['assets', 'telas']) mkdirSync(join(pasta, d));
  por('index.html', 'a');
  por('og.png', 'x');
  por('telas/mapa.png', 'x');
  por('assets/index-1.js', 'x');
});
afterEach(() => rmSync(pasta, { recursive: true }));

describe('service worker da versão web', () => {
  it('guarda o jogo, e não as imagens que só servem para divulgação', () => {
    expect(lista(montarServiceWorker(pasta))).toEqual(['./', 'assets/index-1.js']);
  });
  it('troca de versão só quando algo do jogo muda', () => {
    const v = versao(montarServiceWorker(pasta));
    por('og.png', 'outra');
    por('sw.js', 'saída de um build anterior');
    expect(versao(montarServiceWorker(pasta))).toBe(v);
    por('index.html', 'b');
    expect(versao(montarServiceWorker(pasta))).not.toBe(v);
  });
});
