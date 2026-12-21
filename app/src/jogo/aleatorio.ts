/** Gerador pseudoaleatório com semente (mulberry32): mesmo aluno, mesmo sorteio. */
export function hashTexto(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function criarAleatorio(semente: string | number): () => number {
  let a = typeof semente === 'number' ? semente >>> 0 : hashTexto(semente);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Embaralha sem alterar o original. Se sair igual ao original, gira uma posição. */
export function embaralhar<T>(itens: readonly T[], semente: string | number): T[] {
  const r = criarAleatorio(semente);
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  if (copia.length > 1 && copia.every((v, i) => v === itens[i])) copia.push(copia.shift() as T);
  return copia;
}
