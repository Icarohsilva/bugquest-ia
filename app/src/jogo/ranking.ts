/** Conversa com o servidor do ranking do Bug do Dia e das ligas. Só envia dados de quem escolhe entrar. */
import { URL_LIGAS, URL_RANKING } from '../config';

export interface LinhaRanking {
  posicao: number;
  apelido: string;
  acertos: number;
  total: number;
  tempoMs: number;
  voce: boolean;
}

export interface Ranking {
  jogadores: number;
  topo: LinhaRanking[];
  /** A linha de quem perguntou, mesmo fora dos 10 primeiros. */
  voce: LinhaRanking | null;
}

const MOTIVOS: Record<string, string> = {
  'fora-do-ar': 'O ranking está fora do ar agora.',
  'outro-dia': 'O relógio deste aparelho está em outro dia. Acerte a data e a hora para entrar no ranking.',
  'tempo-esgotado': 'A partida passou de 30 minutos e ficou fora do ranking.',
  'rapido-demais': 'Foi rápido demais para o ranking.',
  'nao-encontrada': 'O ranking não encontrou esta partida.',
  cheio: 'Muita gente começando agora. Tente de novo em 1 minuto.',
  devagar: 'Muitos pedidos seguidos. Tente de novo em 1 minuto.',
};

export class ErroRanking extends Error {
  readonly codigo: string;
  constructor(codigo: string, motivo?: string) {
    super(motivo ?? MOTIVOS[codigo] ?? MOTIVOS['fora-do-ar']);
    this.codigo = codigo;
  }
  /** Vale tentar de novo: a falha foi da rede ou do servidor, não da partida. */
  get passageiro() {
    return this.codigo === 'fora-do-ar';
  }
}

export async function pedir<T>(corpo: Record<string, unknown>, url = URL_RANKING): Promise<T> {
  if (!url) throw new ErroRanking('fora-do-ar');
  let dados: (T & { erro?: string; motivo?: string }) | null = null;
  let ok = false;
  try {
    // text/plain evita um pedido extra do navegador (preflight) a cada chamada.
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(corpo), credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(7000) });
    ok = r.ok;
    dados = await r.json();
  } catch {
    throw new ErroRanking('fora-do-ar');
  }
  if (!ok || !dados) throw new ErroRanking(dados?.erro ?? 'fora-do-ar', dados?.motivo);
  return dados;
}

export const iniciarNoRanking = async (dia: string): Promise<string> => (await pedir<{ codigo: string }>({ acao: 'iniciar', dia })).codigo;

/** Pode ser repetido sem medo: o servidor só considera o primeiro que chegar. */
export async function terminarNoRanking(fim: { codigo: string; apelido: string; achados?: number[]; acertos?: number; erros: number }, tentativas = 3, esperaMs = 1200): Promise<Ranking> {
  for (let n = 1; ; n++) {
    try {
      return await pedir<Ranking>({ acao: 'terminar', ...fim });
    } catch (e) {
      if (!(e instanceof ErroRanking) || !e.passageiro || n >= tentativas) throw e;
      await new Promise((r) => setTimeout(r, esperaMs * n));
    }
  }
}

export const verRanking = (dia: string, codigo?: string): Promise<Ranking> => pedir<Ranking>({ acao: 'ranking', dia, codigo });

export const sairDoRanking = (codigos: string[]): Promise<{ apagadas: number }> => pedir({ acao: 'sair', codigos: codigos.slice(-100) });

export const sairDasLigas = (codigo: string): Promise<{ apagadas: number }> => pedir({ acao: 'sair', codigo }, URL_LIGAS);
