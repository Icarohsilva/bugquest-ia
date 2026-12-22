/**
 * Caçada na Loja Bugada: o aluno testa a loja (npm run loja), registra os bugs
 * que achou e confere cada relato com a IA (chave própria ou Claude Code) ou,
 * no fim, pela honra, abrindo o gabarito.
 *
 * Sem spoiler: o progresso guarda só o id dos defeitos confirmados. A descrição
 * de um defeito só aparece na tela depois que ele foi achado (ou no modo honra).
 */
import type { ConferidoPor, EstadoCacada, RelatoCacadaSalvo } from '../estado/tipos';
import type { ConfirmacaoCacada, RelatoCacada } from '../schemas';

export interface DefeitoGabarito {
  id: string;
  regra: string;
  onde: string;
  descricao: string;
}

/** O gabarito fica em Base64 para ninguém ler sem querer; o conteúdo é UTF-8. */
export function decodificarGabarito(b64: string): DefeitoGabarito[] {
  const bytes = Uint8Array.from(atob(b64.trim()), (c) => c.charCodeAt(0));
  const dados = JSON.parse(new TextDecoder().decode(bytes)) as { defeitos: DefeitoGabarito[] };
  return dados.defeitos.map(({ id, regra, onde, descricao }) => ({ id, regra, onde, descricao }));
}

/** Carrega o gabarito da Loja Bugada. Só existe no jogo instalado: a versão web não leva o arquivo. */
export async function carregarGabarito(): Promise<DefeitoGabarito[] | null> {
  // A condição vem do build (não de uma constante importada) para o empacotador
  // tirar o arquivo da versão web de verdade, e não só deixar de usá-lo.
  if (import.meta.env.VITE_MODO_WEB === '1') return null;
  const { default: b64 } = await import('../../../app-referencia/gabarito.b64?raw');
  return decodificarGabarito(b64);
}

/** A especificação pública da loja (o oráculo dos testes), para a IA conferir os relatos. */
export async function carregarEspecificacao(): Promise<string> {
  if (import.meta.env.VITE_MODO_WEB === '1') return '';
  const { default: texto } = await import('../../../app-referencia/ESPECIFICACAO.md?raw');
  return texto;
}

export function novoRelato(campos: Omit<RelatoCacada, 'id' | 'criadoEm'>, id: string, agora: string): RelatoCacadaSalvo {
  const regra = campos.regra?.trim();
  return {
    id,
    titulo: campos.titulo.trim(),
    passos: campos.passos.trim(),
    esperado: campos.esperado.trim(),
    obtido: campos.obtido.trim(),
    ...(regra ? { regra } : {}),
    criadoEm: agora,
    situacao: 'pendente',
  };
}

/**
 * Aplica o que a IA (ou o Claude Code) respondeu. Só mexe em relatos pendentes,
 * aceita só ids que existem no gabarito e conta cada defeito uma vez.
 */
export function aplicarConfirmacoes(
  cacada: EstadoCacada,
  resultados: ConfirmacaoCacada['resultados'],
  gabarito: DefeitoGabarito[],
  por: Exclude<ConferidoPor, 'honra'>,
  agora: string,
): { cacada: EstadoCacada; novos: string[] } {
  if (cacada.encerradaEm) return { cacada, novos: [] };
  const ids = new Set(gabarito.map((d) => d.id));
  const achados = { ...cacada.achados };
  const novos: string[] = [];
  let mudou = false;
  const relatos = cacada.relatos.map((r) => {
    const res = resultados.find((x) => x.relato === r.id);
    if (!res || r.situacao !== 'pendente') return r;
    mudou = true;
    const base = { ...r, comentario: res.comentario, conferidoEm: agora };
    if (!res.defeito || !ids.has(res.defeito)) return { ...base, situacao: 'nao-confirmado' as const };
    if (achados[res.defeito]) return { ...base, situacao: 'repetido' as const, defeito: res.defeito };
    achados[res.defeito] = { relato: r.id, em: agora, por };
    novos.push(res.defeito);
    return { ...base, situacao: 'confirmado' as const, defeito: res.defeito };
  });
  return mudou ? { cacada: { ...cacada, relatos, achados }, novos } : { cacada, novos };
}

/** Modo honra: o aluno abre o gabarito e marca o que achou. A caçada fica encerrada. */
export function encerrarComHonra(cacada: EstadoCacada, marcados: string[], agora: string): EstadoCacada {
  if (cacada.encerradaEm) return cacada;
  const achados = { ...cacada.achados };
  for (const id of marcados) if (!achados[id]) achados[id] = { em: agora, por: 'honra' };
  return { ...cacada, achados, encerradaEm: agora };
}

export function placarCacada(cacada: EstadoCacada, total: number) {
  const achados = Object.keys(cacada.achados).length;
  return {
    achados,
    total,
    faltam: Math.max(0, total - achados),
    pendentes: cacada.relatos.filter((r) => r.situacao === 'pendente').length,
    porHonra: Object.values(cacada.achados).filter((a) => a.por === 'honra').length,
    encerrada: !!cacada.encerradaEm,
  };
}
