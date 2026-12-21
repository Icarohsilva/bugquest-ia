import { ErroIA, type PedidoIA, type ProvedorIA } from './tipos';

/** Adaptador Google Gemini (generateContent), com busca do Google quando pedida. */
export function criarGemini(chave: string, modelo: string): ProvedorIA {
  return {
    id: 'gemini',
    nome: 'Google Gemini',
    modelo,
    suportaPesquisaWeb: true,
    async gerarTexto(p: PedidoIA) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;
      const r = await fetch(url, {
        method: 'POST',
        signal: p.sinal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': chave },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: p.sistema }] },
          contents: [{ role: 'user', parts: [{ text: p.mensagem }] }],
          generationConfig: { maxOutputTokens: p.maxTokens ?? 16000 },
          ...(p.pesquisarWeb ? { tools: [{ google_search: {} }] } : {}),
        }),
      }).catch(() => {
        throw new ErroIA('Sem conexão com o Google Gemini.', 'rede');
      });
      if (r.status === 400 || r.status === 403) throw new ErroIA(`Chave ou modelo do Gemini inválido: ${await r.text()}`, 'chave');
      if (r.status === 429) throw new ErroIA('Limite de uso do Gemini atingido.', 'limite');
      if (!r.ok) throw new ErroIA(`Erro do Gemini (${r.status}): ${await r.text()}`);
      const j = await r.json();
      const partes: { text?: string }[] = j.candidates?.[0]?.content?.parts ?? [];
      return {
        texto: partes.map((x) => x.text ?? '').join(''),
        modelo,
        tokensEntrada: j.usageMetadata?.promptTokenCount ?? 0,
        tokensSaida: j.usageMetadata?.candidatesTokenCount ?? 0,
        buscasWeb: 0,
      };
    },
  };
}
