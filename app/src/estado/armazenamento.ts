/**
 * Persistência local: IndexedDB (via idb-keyval). Se o navegador não tiver
 * IndexedDB (ex.: alguns testes), cai para a memória. Nada sai da máquina.
 */
import { createStore, del, get, promisifyRequest } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';
import { MODO_WEB } from '../config';

const memoria = new Map<string, string>();
const temIDB = () => typeof indexedDB !== 'undefined';

let banco: ReturnType<typeof createStore> | undefined;
/**
 * Como o set() do idb-keyval, mas com commit() explícito: sem ele, o navegador descarta a
 * gravação de quem recarrega ou fecha o jogo logo depois de tocar em algo.
 */
function gravar(k: string, v: string): Promise<void> {
  banco ??= createStore('keyval-store', 'keyval');
  return banco('readwrite', (s) => {
    s.put(v, k);
    s.transaction.commit?.();
    return promisifyRequest(s.transaction);
  });
}

export const armazenamentoLocal: StateStorage = {
  getItem: async (k) => (temIDB() ? ((await get<string>(k)) ?? null) : (memoria.get(k) ?? null)),
  setItem: async (k, v) => {
    if (temIDB()) await gravar(k, v);
    else memoria.set(k, v);
  },
  removeItem: async (k) => {
    if (temIDB()) await del(k);
    else memoria.delete(k);
  },
};

/** Espelho em arquivos (meu-progresso/) via servidor de desenvolvimento local. Na versão web não existe. */
export async function salvarArquivoLocal(caminho: string, conteudo: string): Promise<boolean> {
  if (MODO_WEB) return false;
  try {
    const r = await fetch(`/__bugquest/arquivo?caminho=${encodeURIComponent(caminho)}`, { method: 'PUT', body: conteudo });
    return r.ok;
  } catch {
    return false;
  }
}

export async function lerArquivoLocal(caminho: string): Promise<string | null> {
  if (MODO_WEB) return null;
  try {
    const r = await fetch(`/__bugquest/arquivo?caminho=${encodeURIComponent(caminho)}`);
    return r.ok ? await r.text() : null;
  } catch {
    return null;
  }
}

export async function listarArquivosLocais(pasta: string): Promise<string[]> {
  if (MODO_WEB) return [];
  try {
    const r = await fetch(`/__bugquest/listar?pasta=${encodeURIComponent(pasta)}`);
    return r.ok ? ((await r.json()) as string[]) : [];
  } catch {
    return [];
  }
}

export function baixarArquivo(nome: string, conteudo: string | Blob, tipo = 'application/json') {
  const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
