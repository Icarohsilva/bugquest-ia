/**
 * Correção de exercícios. Cada tipo tem um formato de resposta próprio.
 * Funções puras: fáceis de testar e iguais no jogo e nos scripts.
 */
import type { Exercicio } from '../schemas';
import { falhou, saidaDoApp, saidaEsperada, type Entrada } from './miniApp';

export type Resposta =
  | { tipo: 'multipla-escolha'; opcao: number }
  | { tipo: 'verdadeiro-falso'; valor: boolean }
  | { tipo: 'ache-o-bug'; linha: number }
  | { tipo: 'complete-gherkin'; passos: string[] }
  | { tipo: 'ordene'; itens: string[] }
  | { tipo: 'classifique'; escolhas: Record<string, string> }
  | { tipo: 'julgue-a-ia'; marcados: number[] }
  | { tipo: 'melhore-o-prompt'; texto: string; notaIA?: number }
  | { tipo: 'teste-o-app'; entrada: Entrada }
  | { tipo: 'monte-a-tabela'; regras: RegraMontada[] }
  | { tipo: 'pegue-a-mentira'; mensagem: number };

/** Uma coluna da tabela que o aluno está montando. `null`: ainda não preencheu. */
export interface RegraMontada {
  valores: (boolean | null)[];
  acao: string | null;
}

export interface Correcao {
  correto: boolean;
  /** 0 a 1, para exercícios com acerto parcial. */
  pontuacao: number;
  detalhe?: string;
}

const chavePasso = (p: { palavra: string; texto: string }) => `${p.palavra} ${p.texto}`;
const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Avaliação offline do "melhore o prompt": quais critérios o texto atende. */
export function avaliarPromptOffline(ex: Extract<Exercicio, { tipo: 'melhore-o-prompt' }>, texto: string) {
  const t = normalizar(texto);
  const atendidos = ex.criterios.filter((c) => c.palavrasChave.some((p) => t.includes(normalizar(p))));
  const tamanhoOk = texto.trim().length >= 80;
  const pontuacao = (atendidos.length + (tamanhoOk ? 1 : 0)) / (ex.criterios.length + 1);
  return { atendidos: atendidos.map((c) => c.id), tamanhoOk, pontuacao };
}

export function corrigir(ex: Exercicio, r: Resposta): Correcao {
  if (ex.tipo !== r.tipo) throw new Error(`Resposta do tipo ${r.tipo} para exercício ${ex.tipo}`);
  switch (ex.tipo) {
    case 'multipla-escolha': {
      const ok = (r as Extract<Resposta, { tipo: 'multipla-escolha' }>).opcao === ex.correta;
      return { correto: ok, pontuacao: ok ? 1 : 0 };
    }
    case 'verdadeiro-falso': {
      const ok = (r as Extract<Resposta, { tipo: 'verdadeiro-falso' }>).valor === ex.resposta;
      return { correto: ok, pontuacao: ok ? 1 : 0 };
    }
    case 'ache-o-bug': {
      const ok = (r as Extract<Resposta, { tipo: 'ache-o-bug' }>).linha === ex.linhaComBug;
      return { correto: ok, pontuacao: ok ? 1 : 0 };
    }
    case 'complete-gherkin': {
      const esperado = ex.passos.map(chavePasso);
      const dado = (r as Extract<Resposta, { tipo: 'complete-gherkin' }>).passos;
      const ok = dado.length === esperado.length && dado.every((p, i) => p === esperado[i]);
      const certos = dado.filter((p, i) => p === esperado[i]).length;
      return { correto: ok, pontuacao: certos / esperado.length };
    }
    case 'ordene': {
      const dado = (r as Extract<Resposta, { tipo: 'ordene' }>).itens;
      const ok = dado.length === ex.itens.length && dado.every((p, i) => p === ex.itens[i]);
      const certos = dado.filter((p, i) => p === ex.itens[i]).length;
      return { correto: ok, pontuacao: certos / ex.itens.length };
    }
    case 'classifique': {
      const escolhas = (r as Extract<Resposta, { tipo: 'classifique' }>).escolhas;
      const certos = ex.itens.filter((i) => escolhas[i.texto] === i.categoria).length;
      return { correto: certos === ex.itens.length, pontuacao: certos / ex.itens.length };
    }
    case 'julgue-a-ia': {
      const marcados = new Set((r as Extract<Resposta, { tipo: 'julgue-a-ia' }>).marcados);
      const certos = ex.saidaIA.filter((s, i) => s.temErro === marcados.has(i)).length;
      return { correto: certos === ex.saidaIA.length, pontuacao: certos / ex.saidaIA.length };
    }
    case 'melhore-o-prompt': {
      const resp = r as Extract<Resposta, { tipo: 'melhore-o-prompt' }>;
      if (typeof resp.notaIA === 'number') {
        return { correto: resp.notaIA >= 6, pontuacao: resp.notaIA / 10, detalhe: `Nota da IA: ${resp.notaIA.toFixed(1)}` };
      }
      const { pontuacao, atendidos } = avaliarPromptOffline(ex, resp.texto);
      return {
        correto: pontuacao >= 0.6,
        pontuacao,
        detalhe: `Critérios atendidos: ${atendidos.length} de ${ex.criterios.length}`,
      };
    }
    case 'teste-o-app': {
      const { entrada } = r as Extract<Resposta, { tipo: 'teste-o-app' }>;
      const ok = falhou(ex, entrada);
      return {
        correto: ok,
        pontuacao: ok ? 1 : 0,
        detalhe: ok ? `O app mostrou “${saidaDoApp(ex, entrada)}”, mas a regra pede “${saidaEsperada(ex, entrada)}”.` : `Nesse teste o app acertou: a regra pede mesmo “${saidaEsperada(ex, entrada)}”.`,
      };
    }
    case 'monte-a-tabela': {
      const { regras } = r as Extract<Resposta, { tipo: 'monte-a-tabela' }>;
      const montada = (valores: boolean[]) => regras.find((m) => m.valores.join() === valores.join());
      const faltam = ex.regras.filter((x) => !montada(x.valores)).length;
      const certas = ex.regras.filter((x) => montada(x.valores)?.acao === x.acao).length;
      const erradas = ex.regras.length - faltam - certas;
      const problemas = [faltam && `combinações que faltaram: ${faltam}`, erradas && `ações trocadas: ${erradas}`].filter(Boolean).join(', ');
      return { correto: certas === ex.regras.length, pontuacao: certas / ex.regras.length, detalhe: problemas ? `Na sua tabela, ${problemas}.` : undefined };
    }
    case 'pegue-a-mentira': {
      const c = ex.conversa[(r as Extract<Resposta, { tipo: 'pegue-a-mentira' }>).mensagem];
      return { correto: !!c?.mentira, pontuacao: c?.mentira ? 1 : 0, detalhe: c?.porque };
    }
  }
}

export { chavePasso };
