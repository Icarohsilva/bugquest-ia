import type { IdProvedor } from '../../estado/tipos';

export interface PedidoIA {
  sistema: string;
  mensagem: string;
  /** Pede ao provedor para pesquisar na web (se ele suportar). */
  pesquisarWeb?: boolean;
  maxTokens?: number;
  sinal?: AbortSignal;
}

export interface RespostaIA {
  texto: string;
  modelo: string;
  tokensEntrada: number;
  tokensSaida: number;
  buscasWeb: number;
}

export interface ProvedorIA {
  id: IdProvedor;
  nome: string;
  modelo: string;
  suportaPesquisaWeb: boolean;
  gerarTexto(pedido: PedidoIA): Promise<RespostaIA>;
}

export class ErroIA extends Error {
  constructor(
    message: string,
    public readonly tipo: 'chave' | 'limite' | 'recusa' | 'rede' | 'formato' | 'outro' = 'outro',
  ) {
    super(message);
    this.name = 'ErroIA';
  }
}

export interface ConfigProvedor {
  provedor: IdProvedor;
  modelo: string;
  chave?: string;
  urlOllama?: string;
}
