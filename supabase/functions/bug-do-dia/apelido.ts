/** Regras do apelido do ranking. Usado pelo jogo e pelo servidor; não importa nada. */

export const APELIDO_MIN = 2;
export const APELIDO_MAX = 20;

/** Bloqueadas em qualquer parte do apelido (já sem acento, símbolo nem número no lugar de letra). */
const BLOQUEADAS = ['caralh', 'porra', 'buceta', 'boceta', 'xoxota', 'piroca', 'punhet', 'foder', 'fodase', 'putaria', 'putinha', 'filhodaputa', 'arrombad', 'cuzao', 'bicha', 'traveco', 'macaco', 'crioulo', 'retardad', 'mongol', 'estupr', 'pedofil', 'nazis', 'hitler', 'fuck', 'shit', 'bitch', 'nigger', 'nigga', 'faggot', 'whore', 'cunt'];
/** Bloqueadas só quando são uma palavra inteira do apelido. */
const PALAVRAS = ['puta', 'puto', 'cu', 'merda', 'bosta', 'viado', 'pqp', 'fdp', 'vsf', 'vtnc', 'admin', 'bugquest', 'moderador'];

const TROCAS: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' };
const simplificar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[013457]/g, (n) => TROCAS[n]);

/** Limpa o apelido, ou explica por que ele não serve. */
export function conferirApelido(texto: string): { ok: true; apelido: string } | { ok: false; motivo: string } {
  const apelido = texto.normalize('NFC').trim();
  const tamanho = [...apelido].length;
  if (tamanho < APELIDO_MIN || tamanho > APELIDO_MAX) return { ok: false, motivo: `Use de ${APELIDO_MIN} a ${APELIDO_MAX} caracteres.` };
  if (!/^[\p{L}\p{N}._-]+$/u.test(apelido)) return { ok: false, motivo: 'Use só letras, números, ponto, traço ou sublinhado, sem espaços.' };
  if (!/[\p{L}\p{N}]/u.test(apelido)) return { ok: false, motivo: 'Use pelo menos uma letra ou número.' };
  const palavras = simplificar(apelido).split(/[^\p{L}\p{N}]+/u);
  const junto = palavras.join('');
  if (BLOQUEADAS.some((p) => junto.includes(p)) || [...palavras, junto].some((p) => PALAVRAS.includes(p))) return { ok: false, motivo: 'Escolha outro apelido, por favor.' };
  return { ok: true, apelido };
}
