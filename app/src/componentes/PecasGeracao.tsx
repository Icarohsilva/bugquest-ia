/**
 * Peças compartilhadas pelos geradores de IA (GerarReforco e AtualizarFontes):
 * estimativa de custo, estados de andamento/erro e os passos do Modo B.
 */
import type { ReactNode } from 'react';
import { useJogo } from '../estado/loja';
import { useConteudoLocal } from '../estado/seletores';
import { custoUSD, formatarBRL, formatarUSD, type estimar } from '../ia/custo';
import type { RespostaIA } from '../ia/provedores/tipos';
import { Mascote } from './Mascote';

export function EstimativaCusto({ est, orcamento }: { est: ReturnType<typeof estimar>; orcamento?: number }) {
  return (
    <>
      <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
        {orcamento !== undefined && (
          <>
            <dt>Orçamento de cursos</dt>
            <dd className="font-bold">{formatarBRL(orcamento)}</dd>
          </>
        )}
        <dt>Tokens estimados</dt>
        <dd className="font-bold">
          ~{est.tokensEntrada.toLocaleString('pt-BR')} de entrada + ~{est.tokensSaida.toLocaleString('pt-BR')} de saída
        </dd>
        <dt>Custo estimado da IA</dt>
        <dd className="font-bold">{est.usd === null ? 'sem tabela de preço para este provedor (veja o painel dele)' : est.usd === 0 ? 'grátis (modelo local)' : `${formatarUSD(est.usd)} ≈ ${formatarBRL(est.brl ?? 0)}`}</dd>
      </dl>
      <p className="ajuda">É uma estimativa: tentativas extras e buscas na web podem aumentar o valor. O gasto real aparece no Mentor. Entender custo em tokens também é matéria da Ilha 2. 😉</p>
    </>
  );
}

export function EstadoGerando({ status, aoCancelar }: { status: string; aoCancelar: () => void }) {
  return (
    <div className="flex items-center gap-3" role="status">
      <Mascote humor="pensando" tamanho={64} className="animate-bounce" />
      <div className="flex-1">
        <p className="font-bold">{status}</p>
        <button type="button" className="link mt-1 text-sm" onClick={aoCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

export function EstadoErro({ erro, aoTentarDeNovo }: { erro: string; aoTentarDeNovo: () => void }) {
  return (
    <div className="grid gap-2" role="alert">
      <p className="font-bold text-rose-700 dark:text-rose-300">Não deu certo desta vez.</p>
      <pre className="max-h-48 overflow-auto rounded-xl bg-slate-100 p-3 text-xs whitespace-pre-wrap dark:bg-slate-800">{erro}</pre>
      <button type="button" className="botao-secundario justify-self-start" onClick={aoTentarDeNovo}>
        Tentar de novo
      </button>
    </div>
  );
}

const Codigo = ({ children }: { children: ReactNode }) => <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{children}</code>;

const PassosAbrirClaude = ({ comando }: { comando: string }) => (
  <>
    <li>Abra um terminal na pasta do BugQuest.IA (a mesma onde você rodou npm run dev).</li>
    <li>
      Digite <Codigo>claude</Codigo> e aperte Enter.
    </li>
    <li>
      Digite <Codigo>{comando}</Codigo> e aperte Enter.
    </li>
  </>
);

function DicaModoA() {
  const modoIA = useJogo((s) => s.config.modoIA);
  if (modoIA !== 'depois') return null;
  return (
    <p className="ajuda">
      Prefere gerar aqui dentro? Escolha o “Modo A” em{' '}
      <a className="link" href="#/config">
        Configurações
      </a>
      . Com o Ollama é grátis.
    </p>
  );
}

/** Modo B: o aluno roda um comando no Claude Code e o jogo lê o arquivo gerado. */
export function PassosModoB({ titulo, comando, arquivo }: { titulo: string; comando: string; arquivo: string }) {
  const recarregar = useConteudoLocal((s) => s.carregar);
  return (
    <div className="cartao grid gap-3">
      <h3 className="text-lg font-extrabold">{titulo}</h3>
      <ol className="list-decimal space-y-1 pl-6">
        <PassosAbrirClaude comando={comando} />
        <li>
          Espere o Claude criar <code>{arquivo}</code> e dizer que validou o schema.
        </li>
        <li>Volte aqui e clique em “Carregar arquivos do Claude Code”.</li>
      </ol>
      <button type="button" className="botao-primario justify-self-start" onClick={() => void recarregar()}>
        Carregar arquivos do Claude Code
      </button>
      <DicaModoA />
    </div>
  );
}

/** Modo B da curadoria: o comando só mostra as mudanças; não há arquivo para o jogo carregar. */
export function PassosCuradoriaModoB({ comando, aoFechar }: { comando: string; aoFechar?: () => void }) {
  return (
    <div className="cartao grid gap-3">
      <h3 className="text-lg font-extrabold">Atualizar a curadoria pelo Claude Code</h3>
      <ol className="list-decimal space-y-1 pl-6">
        <PassosAbrirClaude comando={comando} />
        <li>O Claude mostra uma tabela com as mudanças verificadas. Confira os links ou proponha as mudanças no repositório.</li>
      </ol>
      <button type="button" className="botao-secundario justify-self-start" onClick={aoFechar}>
        Fechar
      </button>
      <DicaModoA />
    </div>
  );
}

/** Devolve a função que registra o gasto real (tokens) de cada resposta da IA. */
export function useRegistrarGasto() {
  const provedor = useJogo((s) => s.config.provedor);
  const registrarGasto = useJogo((s) => s.registrarGastoTokens);
  return (operacao: string, respostas: RespostaIA[]) =>
    respostas.forEach((r) =>
      registrarGasto({ data: new Date().toISOString(), operacao, provedor, modelo: r.modelo, tokensEntrada: r.tokensEntrada, tokensSaida: r.tokensSaida, custoUSD: custoUSD(provedor, r.modelo, r.tokensEntrada, r.tokensSaida) ?? 0 }),
    );
}
