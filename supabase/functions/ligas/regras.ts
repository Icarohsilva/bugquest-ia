/** Regras das ligas da semana. Usado pelo jogo e pelo servidor; não importa nada. */

export const TEMPORADAS = 4;
/** A liga conta até aqui. Bem acima do que dá para fazer numa semana puxada. */
export const XP_MAX_SEMANA = 6000;
export const SEMANAS_GUARDADAS = 4;

const DIA_MS = 86_400_000;
/** Brasília é UTC-3 o ano todo (não há horário de verão desde 2019). */
const BRASILIA_MS = -3 * 3_600_000;

/** A segunda-feira (AAAA-MM-DD) da semana de um dia. */
export function segundaDe(dia: string): string {
  const ms = Date.parse(`${dia}T00:00:00Z`);
  return new Date(ms - ((new Date(ms).getUTCDay() + 6) % 7) * DIA_MS).toISOString().slice(0, 10);
}

/** A semana vira à meia-noite de domingo para segunda em Brasília, junto para todo mundo. */
export const semanaAtual = (agora: number = Date.now()) => segundaDe(new Date(agora + BRASILIA_MS).toISOString().slice(0, 10));

export const semanaAntes = (semana: string) => segundaDe(new Date(Date.parse(`${semana}T00:00:00Z`) - DIA_MS).toISOString().slice(0, 10));

/** Confere o que chegou do jogo. O XP acima do limite é cortado, não recusado. */
export function conferirEnvio(corpo: Record<string, unknown>, semana: string): { ok: true; temporada: number; xp: number } | { ok: false; erro: string } {
  const { temporada, xp } = corpo;
  if (!Number.isInteger(temporada) || (temporada as number) < 1 || (temporada as number) > TEMPORADAS) return { ok: false, erro: 'invalido' };
  if (!Number.isSafeInteger(xp) || (xp as number) < 1) return { ok: false, erro: 'invalido' };
  if (corpo.semana !== semana) return { ok: false, erro: 'outra-semana' };
  return { ok: true, temporada: temporada as number, xp: Math.min(xp as number, XP_MAX_SEMANA) };
}
