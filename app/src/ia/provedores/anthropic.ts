/**
 * Adaptador da Anthropic (Claude) usando o SDK oficial.
 *
 * A chave é do próprio aluno e fica no navegador dele. Por isso usamos
 * `dangerouslyAllowBrowser`: o jogo roda só em localhost e a chave vai
 * direto para api.anthropic.com, sem passar por nenhum servidor nosso.
 */
import Anthropic from '@anthropic-ai/sdk';
import { ErroIA, type PedidoIA, type ProvedorIA, type RespostaIA } from './tipos';

export const MODELO_PADRAO_ANTHROPIC = 'claude-opus-5-5';

/** Modelos que aceitam o fallback automático do servidor em caso de recusa. */
const COM_FALLBACK = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5', 'claude-fable-5-2', 'claude-fable-5-1']);

export function criarAnthropic(chave: string, modelo = MODELO_PADRAO_ANTHROPIC): ProvedorIA {
  const cliente = new Anthropic({ apiKey: chave, dangerouslyAllowBrowser: true });
  return {
    id: 'anthropic',
    nome: 'Anthropic (Claude)',
    modelo,
    suportaPesquisaWeb: true,
    async gerarTexto(p: PedidoIA): Promise<RespostaIA> {
      const mensagens: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: p.mensagem }];
      let entrada = 0;
      let saida = 0;
      let buscas = 0;
      let texto = '';
      let modeloUsado = modelo;
      try {
        // pause_turn: a busca na web pode pausar a resposta; continuamos até 4 vezes.
        for (let volta = 0; volta < 4; volta++) {
          const fluxo = cliente.beta.messages.stream(
            {
              model: modelo,
              max_tokens: p.maxTokens ?? 16000,
              system: p.sistema,
              messages: mensagens,
              thinking: { type: 'adaptive' },
              output_config: { effort: 'medium' },
              ...(COM_FALLBACK.has(modelo) ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
              ...(p.pesquisarWeb ? { tools: [{ type: 'web_search_20260318' as const, name: 'web_search' as const, max_uses: 8 }] } : {}),
            },
            { signal: p.sinal },
          );
          const resposta = await fluxo.finalMessage();
          entrada += resposta.usage.input_tokens + (resposta.usage.cache_read_input_tokens ?? 0);
          saida += resposta.usage.output_tokens;
          buscas += resposta.usage.server_tool_use?.web_search_requests ?? 0;
          modeloUsado = resposta.model;
          if (resposta.stop_reason === 'refusal') {
            throw new ErroIA('A IA recusou este pedido. Tente reformular ou use outro modelo nas Configurações.', 'recusa');
          }
          for (const bloco of resposta.content) if (bloco.type === 'text') texto += bloco.text;
          if (resposta.stop_reason !== 'pause_turn') break;
          mensagens.push({ role: 'assistant', content: resposta.content });
        }
      } catch (e) {
        if (e instanceof ErroIA) throw e;
        if (e instanceof Anthropic.AuthenticationError) throw new ErroIA('Chave da Anthropic inválida. Confira em Configurações.', 'chave');
        if (e instanceof Anthropic.RateLimitError) throw new ErroIA('Limite de uso atingido. Espere um pouco e tente de novo.', 'limite');
        if (e instanceof Anthropic.APIConnectionError) throw new ErroIA('Sem conexão com a Anthropic. Verifique sua internet.', 'rede');
        if (e instanceof Anthropic.APIError) throw new ErroIA(`Erro da API da Anthropic (${e.status}): ${e.message}`);
        throw e;
      }
      return { texto, modelo: modeloUsado, tokensEntrada: entrada, tokensSaida: saida, buscasWeb: buscas };
    },
  };
}
