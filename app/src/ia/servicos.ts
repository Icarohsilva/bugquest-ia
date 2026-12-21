/**
 * Serviços de IA do jogo: Curador, Gerador da próxima ilha, Avaliador e nota de prompt.
 * Recebem os templates de prompt como texto, então funcionam no navegador e nos evals (Node).
 */
import { z } from 'zod';
import { checarCoberturaTopicos } from '../conteudo/parse';
import { checarReforco } from '../conteudo/reforco';
import {
  ConteudoIlhaSchema,
  ReforcoIlhaSchema,
  CorrecaoIASchema,
  FonteSchema,
  type ConteudoIlha,
  type EnunciadoAvaliacao,
  type Exercicio,
  type Fonte,
  type Grade,
  type Licao,
  type ReforcoIlha,
  type Rubrica,
} from '../schemas';
import { gerarJSON, preencherTemplate } from './json';
import type { ProvedorIA, RespostaIA } from './provedores/tipos';

export interface Templates {
  curador: string;
  geradorIlha: string;
  reforco: string;
  avaliador: string;
  notaPrompt: string;
}

export interface PreferenciasCuradoria {
  orcamento: number;
  idiomas: 'pt-BR' | 'pt-BR-en';
  formatos: { video: boolean; texto: boolean; cursoComCertificado: boolean };
  aceitaSemCertificado: boolean;
}

/** Reaproveita fontes conhecidas: verificadas há menos de 60 dias, no orçamento e no idioma. */
export function fontesReaproveitaveis(fontes: Fonte[], ilha: number, prefs: PreferenciasCuradoria, hoje: string): Fonte[] {
  const limite = new Date(hoje);
  limite.setDate(limite.getDate() - 60);
  const limiteStr = limite.toISOString().slice(0, 10);
  return fontes.filter(
    (f) =>
      f.ilhas.includes(ilha) &&
      f.verificadoEm >= limiteStr &&
      f.precoBRL <= prefs.orcamento &&
      (prefs.idiomas === 'pt-BR-en' || f.idioma === 'pt-BR') &&
      (prefs.aceitaSemCertificado || f.temCertificado),
  );
}

/** Garante o orçamento: remove as pagas mais caras até a soma caber. */
export function aplicarOrcamento(fontes: Fonte[], orcamento: number): Fonte[] {
  const gratis = fontes.filter((f) => f.precoBRL === 0);
  const pagas = fontes.filter((f) => f.precoBRL > 0).sort((a, b) => a.precoBRL - b.precoBRL);
  const escolhidas: Fonte[] = [];
  let soma = 0;
  for (const f of pagas) {
    if (soma + f.precoBRL <= orcamento) {
      escolhidas.push(f);
      soma += f.precoBRL;
    }
  }
  return [...gratis, ...escolhidas];
}

export function promptCurador(t: Templates, ilhaGrade: Grade['ilhas'][number], prefs: PreferenciasCuradoria, conhecidas: Fonte[], hoje: string) {
  const formatos = Object.entries(prefs.formatos)
    .filter(([, v]) => v)
    .map(([k]) => ({ video: 'vídeo', texto: 'texto', cursoComCertificado: 'curso com certificado' })[k])
    .join(', ');
  return preencherTemplate(t.curador, {
    ilha_json: JSON.stringify(ilhaGrade, null, 2),
    orcamento: String(prefs.orcamento),
    idiomas: prefs.idiomas === 'pt-BR' ? 'só português do Brasil' : 'português do Brasil e inglês',
    formatos: formatos || 'qualquer',
    aceita_sem_certificado: prefs.aceitaSemCertificado ? 'sim' : 'não',
    fontes_conhecidas: conhecidas.length ? JSON.stringify(conhecidas, null, 2) : '(nenhuma ainda)',
    data_hoje: hoje,
  });
}

export async function curarFontes(args: {
  provedor: ProvedorIA;
  templates: Templates;
  grade: Grade;
  ilha: number;
  prefs: PreferenciasCuradoria;
  fontesConhecidas: Fonte[];
  hoje: string;
  sinal?: AbortSignal;
}): Promise<{ fontes: Fonte[]; respostas: RespostaIA[] }> {
  const ilhaGrade = args.grade.ilhas.find((i) => i.numero === args.ilha);
  if (!ilhaGrade) throw new Error(`Ilha ${args.ilha} não existe na grade`);
  const conhecidas = fontesReaproveitaveis(args.fontesConhecidas, args.ilha, args.prefs, args.hoje);
  if (!args.provedor.suportaPesquisaWeb) {
    // Sem pesquisa na web (ex.: Ollama): só o que a comunidade já verificou. Nada inventado.
    return { fontes: aplicarOrcamento(conhecidas, args.prefs.orcamento), respostas: [] };
  }
  const { dados, respostas } = await gerarJSON(
    args.provedor,
    { sistema: 'Você é um curador de conteúdo educacional rigoroso. Nunca inventa links ou preços.', mensagem: promptCurador(args.templates, ilhaGrade, args.prefs, conhecidas, args.hoje), pesquisarWeb: true, maxTokens: 16000, sinal: args.sinal },
    z.array(FonteSchema).min(1).max(10),
  );
  const unicas = new Map<string, Fonte>();
  for (const f of [...conhecidas, ...dados]) unicas.set(f.url, { ...f, ilhas: f.ilhas.includes(args.ilha) ? f.ilhas : [...f.ilhas, args.ilha] });
  return { fontes: aplicarOrcamento([...unicas.values()], args.prefs.orcamento), respostas };
}

export function promptGeradorIlha(args: {
  templates: Templates;
  ilhaGrade: Grade['ilhas'][number];
  fontes: Fonte[];
  perfil: { nivel: string; objetivo: string };
  topicosFracos: string[];
  hoje: string;
  exemploLicao: Licao;
  pesquisaWeb: boolean;
}) {
  return preencherTemplate(args.templates.geradorIlha, {
    ilha_json: JSON.stringify(args.ilhaGrade, null, 2),
    fontes_json: JSON.stringify(args.fontes, null, 2),
    perfil: `Nível: ${args.perfil.nivel}. Objetivo de carreira: ${args.perfil.objetivo || 'não informado'}.`,
    topicos_fracos: args.topicosFracos.length ? args.topicosFracos.join(', ') : 'nenhum identificado',
    data_hoje: args.hoje,
    novidades_pedido: args.pesquisaWeb
      ? 'Pesquise na web o estado atual do tema (versões, ferramentas, mudanças recentes) e use isso nas lições.'
      : 'Você não tem acesso à web: não afirme novidades das quais não tem certeza e deixe "novidades" vazio.',
    exemplo_licao: JSON.stringify(args.exemploLicao, null, 2),
  });
}

export async function gerarIlha(args: {
  provedor: ProvedorIA;
  templates: Templates;
  grade: Grade;
  ilha: number;
  fontes: Fonte[];
  perfil: { nivel: string; objetivo: string };
  topicosFracos: string[];
  hoje: string;
  exemploLicao: Licao;
  sinal?: AbortSignal;
  aoTentar?: (n: number) => void;
}): Promise<{ conteudo: ConteudoIlha; respostas: RespostaIA[] }> {
  const ilhaGrade = args.grade.ilhas.find((i) => i.numero === args.ilha);
  if (!ilhaGrade) throw new Error(`Ilha ${args.ilha} não existe na grade`);
  const mensagem = promptGeradorIlha({ ...args, ilhaGrade, pesquisaWeb: args.provedor.suportaPesquisaWeb });
  const { dados, respostas } = await gerarJSON(
    args.provedor,
    { sistema: 'Você escreve conteúdo educacional original em português do Brasil e responde sempre em JSON válido.', mensagem, pesquisarWeb: args.provedor.suportaPesquisaWeb, maxTokens: 64000, sinal: args.sinal },
    ConteudoIlhaSchema,
    {
      aoTentar: args.aoTentar,
      validarExtra: (c) => [
        ...(c.ilha !== args.ilha ? [`"ilha" deveria ser ${args.ilha}`] : []),
        ...(c.avaliacao.ilha !== args.ilha ? [`"avaliacao.ilha" deveria ser ${args.ilha}`] : []),
        ...checarCoberturaTopicos(c, args.grade),
      ],
    },
  );
  // As fontes oficiais são as do Curador: a IA não pode trocá-las.
  return { conteudo: { ...dados, origem: 'gerado-ia', fontes: args.fontes, modelo: args.provedor.modelo }, respostas };
}

type TopicoReforco = { id: string; titulo: string; pct: number | null };

export function promptReforco(args: {
  templates: Templates;
  ilhaGrade: Grade['ilhas'][number];
  topicos: TopicoReforco[];
  licoesOficiais: { titulo: string; resumo: string }[];
  perfil: { nivel: string; objetivo: string };
  hoje: string;
  exemploLicao: Licao;
}) {
  return preencherTemplate(args.templates.reforco, {
    ilha_json: JSON.stringify(args.ilhaGrade, null, 2),
    topicos_json: JSON.stringify(args.topicos, null, 2),
    licoes_oficiais: args.licoesOficiais.map((l) => `- ${l.titulo}: ${l.resumo}`).join('\n'),
    perfil: `Nível: ${args.perfil.nivel}. Objetivo de carreira: ${args.perfil.objetivo || 'não informado'}.`,
    data_hoje: args.hoje,
    exemplo_licao: JSON.stringify(args.exemploLicao, null, 2),
  });
}

export async function gerarReforco(args: {
  provedor: ProvedorIA;
  templates: Templates;
  grade: Grade;
  oficial: ConteudoIlha;
  topicos: TopicoReforco[];
  perfil: { nivel: string; objetivo: string };
  hoje: string;
  exemploLicao: Licao;
  sinal?: AbortSignal;
  aoTentar?: (n: number) => void;
}): Promise<{ reforco: ReforcoIlha; respostas: RespostaIA[] }> {
  const ilhaGrade = args.grade.ilhas.find((i) => i.numero === args.oficial.ilha);
  if (!ilhaGrade) throw new Error(`Ilha ${args.oficial.ilha} não existe na grade`);
  const mensagem = promptReforco({
    templates: args.templates,
    ilhaGrade,
    topicos: args.topicos,
    licoesOficiais: args.oficial.licoes.map((l) => ({ titulo: l.titulo, resumo: l.resumo })),
    perfil: args.perfil,
    hoje: args.hoje,
    exemploLicao: args.exemploLicao,
  });
  const pedidos = args.topicos.map((t) => t.id);
  const { dados, respostas } = await gerarJSON(
    args.provedor,
    { sistema: 'Você escreve conteúdo educacional original em português do Brasil e responde sempre em JSON válido.', mensagem, pesquisarWeb: false, maxTokens: 16000, sinal: args.sinal },
    ReforcoIlhaSchema,
    {
      aoTentar: args.aoTentar,
      validarExtra: (r) => [
        ...(r.topicos.length !== pedidos.length || pedidos.some((t) => !r.topicos.includes(t))
          ? [`"topicos" deveria ser exatamente: ${pedidos.join(', ')}`]
          : []),
        ...checarReforco(r, args.oficial, args.grade),
      ],
    },
  );
  // A data vem do código e o modelo, do provedor: a IA não decide nenhum dos dois.
  return { reforco: { ...dados, geradoEm: new Date().toISOString(), modelo: args.provedor.modelo }, respostas };
}

export function promptAvaliador(t: Templates, rubrica: Rubrica, enunciado: EnunciadoAvaliacao, entrega: string, respostasDecisao: { pergunta: string; resposta: string }[]) {
  return preencherTemplate(t.avaliador, {
    rubrica_json: JSON.stringify(rubrica, null, 2),
    enunciado_json: JSON.stringify(enunciado, null, 2),
    entrega,
    respostas_decisao: respostasDecisao.map((r) => `P: ${r.pergunta}\nR: ${r.resposta}`).join('\n\n'),
  });
}

export async function corrigirEntrega(args: {
  provedor: ProvedorIA;
  templates: Templates;
  rubrica: Rubrica;
  enunciado: EnunciadoAvaliacao;
  entrega: string;
  respostasDecisao: { pergunta: string; resposta: string }[];
  sinal?: AbortSignal;
}) {
  return gerarJSON(
    args.provedor,
    { sistema: 'Você é uma banca avaliadora justa. Responde sempre em JSON válido.', mensagem: promptAvaliador(args.templates, args.rubrica, args.enunciado, args.entrega, args.respostasDecisao), maxTokens: 8000, sinal: args.sinal },
    CorrecaoIASchema,
    {
      validarExtra: (c) => args.rubrica.criterios.filter((cr) => typeof c.notasPorCriterio[cr.id] !== 'number').map((cr) => `Falta nota para o critério "${cr.id}"`),
    },
  );
}

export async function notaDoPrompt(args: { provedor: ProvedorIA; templates: Templates; exercicio: Extract<Exercicio, { tipo: 'melhore-o-prompt' }>; texto: string }) {
  const mensagem = preencherTemplate(args.templates.notaPrompt, {
    enunciado: args.exercicio.enunciado,
    prompt_original: args.exercicio.promptOriginal,
    criterios: args.exercicio.criterios.map((c) => `- ${c.descricao}`).join('\n'),
    prompt_aluno: args.texto,
  });
  return gerarJSON(args.provedor, { sistema: 'Você é um avaliador objetivo. Responde em JSON.', mensagem, maxTokens: 2000 }, z.object({ nota: z.number().min(0).max(10), comentario: z.string() }), { tentativas: 2 });
}

/** Junta entrega (texto + arquivos + link) num texto único para a IA. */
export function montarTextoEntrega(e: { texto: string; arquivos: { nome: string; conteudo: string }[]; link: string }): string {
  const partes = [e.texto.trim()];
  if (e.link.trim()) partes.push(`Link enviado: ${e.link.trim()}`);
  for (const a of e.arquivos) partes.push(`--- Arquivo: ${a.nome} ---\n${a.conteudo}`);
  return partes.filter(Boolean).join('\n\n');
}
