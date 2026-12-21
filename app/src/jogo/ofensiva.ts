import { diasEntre, somarDias } from './datas';

export interface EstadoOfensiva {
  atual: number;
  recorde: number;
  ultimoDia?: string;
  congelamentos: number;
  congeladosUsados: string[];
}

export const MAX_CONGELAMENTOS = 2;

/**
 * Chamado ao abrir o jogo: se o aluno pulou dias, usa congelamentos
 * (um por dia perdido). Sem congelamentos suficientes, a ofensiva zera.
 */
export function verificarOfensiva(o: EstadoOfensiva, hoje: string): EstadoOfensiva {
  if (!o.ultimoDia) return o;
  const perdidos = diasEntre(o.ultimoDia, hoje) - 1;
  if (perdidos <= 0) return o;
  if (perdidos <= o.congelamentos) {
    const dias = Array.from({ length: perdidos }, (_, i) => somarDias(o.ultimoDia as string, i + 1));
    return {
      ...o,
      congelamentos: o.congelamentos - perdidos,
      congeladosUsados: [...o.congeladosUsados, ...dias],
      ultimoDia: somarDias(hoje, -1),
    };
  }
  return { ...o, atual: 0 };
}

/** Registra estudo no dia. Só conta uma vez por dia. */
export function registrarEstudo(o: EstadoOfensiva, hoje: string): EstadoOfensiva {
  const base = verificarOfensiva(o, hoje);
  if (base.ultimoDia === hoje) return base;
  const continua = base.ultimoDia && diasEntre(base.ultimoDia, hoje) === 1 && base.atual > 0;
  const atual = continua ? base.atual + 1 : 1;
  return { ...base, atual, recorde: Math.max(base.recorde, atual), ultimoDia: hoje };
}

export function ganharCongelamento(o: EstadoOfensiva): EstadoOfensiva {
  return { ...o, congelamentos: Math.min(MAX_CONGELAMENTOS, o.congelamentos + 1) };
}
