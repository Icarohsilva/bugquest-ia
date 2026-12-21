export const MAX_VIDAS = 5;
export const RECARGA_MS = 2 * 60 * 60 * 1000; // 1 vida a cada 2 horas

export interface EstadoVidas {
  quantidade: number;
  dia: string;
  ultimaRecargaMs: number;
}

/** Aplica a renovação diária (5 vidas por dia) e a recarga com o tempo. */
export function atualizarVidas(v: EstadoVidas, hoje: string, agoraMs: number): EstadoVidas {
  if (v.dia !== hoje) return { quantidade: MAX_VIDAS, dia: hoje, ultimaRecargaMs: agoraMs };
  if (v.quantidade >= MAX_VIDAS) return { ...v, ultimaRecargaMs: agoraMs };
  const ganhas = Math.floor((agoraMs - v.ultimaRecargaMs) / RECARGA_MS);
  if (ganhas <= 0) return v;
  return {
    ...v,
    quantidade: Math.min(MAX_VIDAS, v.quantidade + ganhas),
    ultimaRecargaMs: v.ultimaRecargaMs + ganhas * RECARGA_MS,
  };
}

export function msParaProximaVida(v: EstadoVidas, agoraMs: number): number | null {
  if (v.quantidade >= MAX_VIDAS) return null;
  return Math.max(0, v.ultimaRecargaMs + RECARGA_MS - agoraMs);
}
