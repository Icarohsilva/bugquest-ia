import { ErroIA, type PedidoIA, type ProvedorIA } from './tipos';

/**
 * Adaptador Ollama: modelo rodando na sua máquina, 100% gratuito.
 * Não pesquisa na web, então a curadoria usa só fontes verificadas da comunidade.
 */
export function criarOllama(url: string, modelo: string): ProvedorIA {
  const base = url.replace(/\/$/, '');
  return {
    id: 'ollama',
    nome: 'Ollama (local, grátis)',
    modelo,
    suportaPesquisaWeb: false,
    async gerarTexto(p: PedidoIA) {
      const r = await fetch(`${base}/api/chat`, {
        method: 'POST',
        signal: p.sinal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: modelo,
          stream: false,
          options: { num_predict: p.maxTokens ?? 16000 },
          messages: [
            { role: 'system', content: p.sistema },
            { role: 'user', content: p.mensagem },
          ],
        }),
      }).catch(() => {
        throw new ErroIA(`Não encontrei o Ollama em ${base}. Ele está aberto? Rode "ollama serve".`, 'rede');
      });
      if (r.status === 404) throw new ErroIA(`Modelo "${modelo}" não encontrado no Ollama. Rode "ollama pull ${modelo}".`, 'chave');
      if (!r.ok) throw new ErroIA(`Erro do Ollama (${r.status}): ${await r.text()}`);
      const j = await r.json();
      return {
        texto: j.message?.content ?? '',
        modelo,
        tokensEntrada: j.prompt_eval_count ?? 0,
        tokensSaida: j.eval_count ?? 0,
        buscasWeb: 0,
      };
    },
  };
}
