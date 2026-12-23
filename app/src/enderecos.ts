/**
 * Endereços públicos do projeto. Sem import.meta.env, para os scripts do Node também usarem.
 * Forks podem trocar o dono do repositório num lugar só.
 */
export const DONO_REPO = 'Icarohsilva';
export const NOME_REPO = 'bugquest-ia';
export const URL_REPO = `https://github.com/${DONO_REPO}/${NOME_REPO}`;
export const URL_DISCUSSIONS = `${URL_REPO}/discussions`;
export const URL_PAGES = `https://${DONO_REPO.toLowerCase()}.github.io/${NOME_REPO}`;
/** Endereço público do jogo no navegador (usado no texto de compartilhar). */
export const URL_JOGO = `${URL_PAGES}/jogar/`;
/** Abre direto o desafio de hoje. */
export const URL_BUG_DO_DIA = `${URL_JOGO}#/bug-do-dia`;
export const URL_RELAMPAGO = `${URL_JOGO}#/relampago`;
/** Abre um duelo do modo relâmpago (jogo/duelo.ts). */
export const urlDoDuelo = (codigo: string) => `${URL_JOGO}#/duelo/${codigo}`;
