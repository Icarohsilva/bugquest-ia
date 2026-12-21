import { ErroIA, type PedidoIA, type ProvedorIA } from './tipos';

/** Adaptador OpenAI (Chat Completions). O aluno informa o modelo em Configurações. */
export function criarOpenAI(chave: string, modelo: string): ProvedorIA {
  return {
    id: 'openai',
    nome: 'OpenAI',
    modelo,
    suportaPesquisaWeb: false,
    async gerarTexto(p: PedidoIA) {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: p.sinal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${chave}` },
        body: JSON.stringify({
          model: modelo,
          max_completion_tokens: p.maxTokens ?? 16000,
          messages: [
            { role: 'system', content: p.sistema },
            { role: 'user', content: p.mensagem },
          ],
        }),
      }).catch(() => {
        throw new ErroIA('Sem conexão com a OpenAI.', 'rede');
      });
      if (r.status === 401) throw new ErroIA('Chave da OpenAI inválida.', 'chave');
      if (r.status === 429) throw new ErroIA('Limite de uso da OpenAI atingido.', 'limite');
      if (!r.ok) throw new ErroIA(`Erro da OpenAI (${r.status}): ${await r.text()}`);
      const j = await r.json();
      return {
        texto: j.choices?.[0]?.message?.content ?? '',
        modelo: j.model ?? modelo,
        tokensEntrada: j.usage?.prompt_tokens ?? 0,
        tokensSaida: j.usage?.completion_tokens ?? 0,
        buscasWeb: 0,
      };
    },
  };
}
