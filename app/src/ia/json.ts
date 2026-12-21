import { z } from 'zod';
import { formatarErros } from '../schemas';
import { ErroIA, type PedidoIA, type ProvedorIA, type RespostaIA } from './provedores/tipos';

/** Extrai JSON de uma resposta de IA: bloco ```json ou do primeiro { / [ até o último } / ]. */
export function extrairJSON(texto: string): unknown {
  const bloco = texto.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidato = bloco ? bloco[1] : texto;
  const inicio = candidato.search(/[[{]/);
  if (inicio < 0) throw new ErroIA('A IA não devolveu JSON.', 'formato');
  const fim = Math.max(candidato.lastIndexOf('}'), candidato.lastIndexOf(']'));
  try {
    return JSON.parse(candidato.slice(inicio, fim + 1));
  } catch (e) {
    throw new ErroIA(`JSON inválido na resposta da IA: ${(e as Error).message}`, 'formato');
  }
}

export function preencherTemplate(template: string, valores: Record<string, string>): string {
  return template
    .replace(/<!--[\s\S]*?-->\s*/, '')
    .replace(/\{\{\s*([\w_]+)\s*\}\}/g, (orig, k: string) => (k in valores ? valores[k] : orig));
}

export interface ResultadoJSON<T> {
  dados: T;
  respostas: RespostaIA[];
}

/**
 * Pede JSON à IA, valida no schema e, se falhar, devolve os erros para a IA
 * corrigir (até `tentativas` vezes). Retorna também o uso de tokens de cada chamada.
 */
export async function gerarJSON<T>(
  provedor: ProvedorIA,
  pedido: PedidoIA,
  schema: z.ZodType<T>,
  opcoes: { tentativas?: number; validarExtra?: (d: T) => string[]; aoTentar?: (n: number) => void } = {},
): Promise<ResultadoJSON<T>> {
  const respostas: RespostaIA[] = [];
  let mensagem = pedido.mensagem;
  let ultimoErro = '';
  const max = opcoes.tentativas ?? 3;
  for (let n = 1; n <= max; n++) {
    opcoes.aoTentar?.(n);
    const r = await provedor.gerarTexto({ ...pedido, mensagem, pesquisarWeb: n === 1 ? pedido.pesquisarWeb : false });
    respostas.push(r);
    let problemas: string[];
    try {
      const bruto = extrairJSON(r.texto);
      const v = schema.safeParse(bruto);
      if (v.success) {
        problemas = opcoes.validarExtra?.(v.data) ?? [];
        if (!problemas.length) return { dados: v.data, respostas };
      } else {
        problemas = formatarErros(v.error);
      }
    } catch (e) {
      problemas = [(e as Error).message];
    }
    ultimoErro = problemas.slice(0, 30).join('\n- ');
    mensagem = `${pedido.mensagem}\n\nSUA RESPOSTA ANTERIOR NÃO PASSOU NA VALIDAÇÃO. Corrija estes problemas e responda de novo, só com o JSON completo:\n- ${ultimoErro}\n\nResposta anterior:\n${r.texto.slice(0, 60_000)}`;
  }
  throw new ErroIA(`A IA não conseguiu gerar um conteúdo válido depois de ${max} tentativas.\nÚltimos problemas:\n- ${ultimoErro}`, 'formato');
}
