/**
 * Gerador da próxima ilha (Modo A) e instruções do Modo B.
 * Mostra a estimativa de custo ANTES de gerar e registra o gasto real depois.
 */
import { useRef, useState } from 'react';
import { fontesConhecidas, grade, ilhasBase } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { useConteudoLocal } from '../estado/seletores';
import { diaLocal } from '../jogo/datas';
import { mapaDeDominio, topicosFracos } from '../jogo/dominio';
import { custoUSD, estimar, formatarBRL, formatarUSD } from '../ia/custo';
import { criarProvedor, ErroIA } from '../ia/provedores';
import { curarFontes, gerarIlha, promptCurador, promptGeradorIlha, type PreferenciasCuradoria } from '../ia/servicos';
import { TEMPLATES } from '../ia/templates';
import type { RespostaIA } from '../ia/provedores/tipos';
import { Mascote } from './Mascote';

const SAIDA_ESPERADA = 30_000;

export function GerarIlha({ ilha, somenteCuradoria = false, aoTerminar }: { ilha: number; somenteCuradoria?: boolean; aoTerminar?: () => void }) {
  const { config, segredos, perfil, progresso } = useJogo();
  const salvar = useJogo((s) => s.salvarIlhaGerada);
  const registrarGasto = useJogo((s) => s.registrarGastoTokens);
  const recarregar = useConteudoLocal((s) => s.carregar);
  const [etapa, setEtapa] = useState<'inicio' | 'gerando' | 'erro' | 'ok'>('inicio');
  const [status, setStatus] = useState('');
  const [erro, setErro] = useState('');
  const abortar = useRef<AbortController | null>(null);
  const ilhaGrade = grade.ilhas.find((i) => i.numero === ilha);
  if (!ilhaGrade || !perfil) return null;

  const prefs: PreferenciasCuradoria = { orcamento: config.orcamentoPorIlha, idiomas: config.idiomaFontes, formatos: config.formatos, aceitaSemCertificado: config.aceitaSemCertificado };
  const hoje = diaLocal();
  const fracos = topicosFracos(mapaDeDominio(progresso, grade, Object.keys(ilhasBase).map(Number))).map((t) => t.titulo);
  const exemplo = ilhasBase[1].licoes[0];
  const textoEstimativa =
    promptCurador(TEMPLATES, ilhaGrade, prefs, fontesConhecidas(), hoje) +
    (somenteCuradoria ? '' : promptGeradorIlha({ templates: TEMPLATES, ilhaGrade, fontes: fontesConhecidas().slice(0, 6), perfil: { nivel: perfil.nivelDeclarado, objetivo: perfil.objetivo }, topicosFracos: fracos, hoje, exemploLicao: exemplo, pesquisaWeb: true }));
  const est = estimar(config.provedor, config.modelo || 'claude-opus-5-5', textoEstimativa, somenteCuradoria ? 4000 : SAIDA_ESPERADA, config.cotacaoDolar);

  if (config.modoIA !== 'chave-propria') {
    const n = String(ilha).padStart(2, '0');
    return (
      <div className="cartao grid gap-3">
        <h3 className="text-lg font-extrabold">{somenteCuradoria ? 'Atualizar a curadoria pelo Claude Code' : `Gerar a Ilha ${ilha} pelo Claude Code (Modo B)`}</h3>
        <ol className="list-decimal space-y-1 pl-6">
          <li>Abra um terminal na pasta do BugQuest.IA (a mesma onde você rodou npm run dev).</li>
          <li>
            Digite <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">claude</code> e aperte Enter.
          </li>
          <li>
            Digite <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{somenteCuradoria ? `/atualizar-curadoria ${ilha}` : `/proxima-ilha ${ilha}`}</code> e aperte Enter.
          </li>
          <li>
            Espere o Claude criar <code>meu-progresso/ilhas/ilha-{n}/conteudo.json</code> e dizer que validou o schema.
          </li>
          <li>Volte aqui e clique em “Carregar arquivos do Claude Code”.</li>
        </ol>
        <button type="button" className="botao-primario justify-self-start" onClick={() => void recarregar()}>
          Carregar arquivos do Claude Code
        </button>
        {config.modoIA === 'depois' && (
          <p className="ajuda">
            Prefere gerar aqui dentro? Escolha o “Modo A” em{' '}
            <a className="link" href="#/config">
              Configurações
            </a>
            . Com o Ollama é grátis.
          </p>
        )}
      </div>
    );
  }

  async function gerar() {
    if (!ilhaGrade || !perfil) return;
    setEtapa('gerando');
    setErro('');
    abortar.current = new AbortController();
    const registrar = (op: string, rs: RespostaIA[]) =>
      rs.forEach((r) => registrarGasto({ data: new Date().toISOString(), operacao: op, provedor: config.provedor, modelo: r.modelo, tokensEntrada: r.tokensEntrada, tokensSaida: r.tokensSaida, custoUSD: custoUSD(config.provedor, r.modelo, r.tokensEntrada, r.tokensSaida) ?? 0 }));
    try {
      const provedor = criarProvedor({ provedor: config.provedor, modelo: config.modelo, chave: segredos.chaves[config.provedor], urlOllama: config.urlOllama });
      setStatus(provedor.suportaPesquisaWeb ? '🔎 O Curador está pesquisando fontes atuais na web…' : '📚 Separando as fontes verificadas pela comunidade (Ollama não pesquisa na web)…');
      const { fontes, respostas: r1 } = await curarFontes({ provedor, templates: TEMPLATES, grade, ilha, prefs, fontesConhecidas: fontesConhecidas(), hoje, sinal: abortar.current.signal });
      registrar('curadoria', r1);
      const atual = useJogo.getState().progresso.ilhasGeradas[ilha] ?? ilhasBase[ilha];
      if (somenteCuradoria && atual) {
        salvar({ ...atual, fontes, geradoEm: new Date().toISOString() });
      } else {
        setStatus('✍️ Escrevendo lições, exercícios e a avaliação prática… (pode levar alguns minutos)');
        const { conteudo, respostas: r2 } = await gerarIlha({
          provedor,
          templates: TEMPLATES,
          grade,
          ilha,
          fontes,
          perfil: { nivel: perfil.nivelDeclarado, objetivo: perfil.objetivo },
          topicosFracos: fracos,
          hoje,
          exemploLicao: exemplo,
          sinal: abortar.current.signal,
          aoTentar: (n) => n > 1 && setStatus(`🔧 Corrigindo o formato (tentativa ${n} de 3)…`),
        });
        registrar('gerar-ilha', r2);
        salvar(conteudo);
      }
      setEtapa('ok');
      aoTerminar?.();
    } catch (e) {
      setErro(e instanceof ErroIA || e instanceof Error ? e.message : String(e));
      setEtapa('erro');
    }
  }

  return (
    <div className="cartao grid gap-3" aria-live="polite">
      <h3 className="text-lg font-extrabold">{somenteCuradoria ? 'Atualizar esta ilha' : `Gerar a Ilha ${ilha}: ${ilhaGrade.titulo}`}</h3>
      {etapa === 'inicio' && (
        <>
          <p>{somenteCuradoria ? 'Pesquiso de novo as fontes, respeitando seu orçamento atual.' : 'Vou pesquisar o que há de mais atual sobre o tema e montar lições, exercícios e a avaliação, sempre a partir do esqueleto oficial da grade.'}</p>
          <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
            <dt>Orçamento de cursos</dt>
            <dd className="font-bold">{formatarBRL(config.orcamentoPorIlha)}</dd>
            <dt>Tokens estimados</dt>
            <dd className="font-bold">
              ~{est.tokensEntrada.toLocaleString('pt-BR')} de entrada + ~{est.tokensSaida.toLocaleString('pt-BR')} de saída
            </dd>
            <dt>Custo estimado da IA</dt>
            <dd className="font-bold">{est.usd === null ? 'sem tabela de preço para este provedor (veja o painel dele)' : est.usd === 0 ? 'grátis (modelo local)' : `${formatarUSD(est.usd)} ≈ ${formatarBRL(est.brl ?? 0)}`}</dd>
          </dl>
          <p className="ajuda">É uma estimativa: tentativas extras e buscas na web podem aumentar o valor. O gasto real aparece no Mentor. Entender custo em tokens também é matéria da Ilha 2. 😉</p>
          <button type="button" className="botao-primario justify-self-start" onClick={() => void gerar()}>
            {somenteCuradoria ? 'Atualizar curadoria' : 'Gerar ilha agora'}
          </button>
        </>
      )}
      {etapa === 'gerando' && (
        <div className="flex items-center gap-3" role="status">
          <Mascote humor="pensando" tamanho={64} className="animate-bounce" />
          <div className="flex-1">
            <p className="font-bold">{status}</p>
            <button type="button" className="link mt-1 text-sm" onClick={() => abortar.current?.abort()}>
              Cancelar
            </button>
          </div>
        </div>
      )}
      {etapa === 'erro' && (
        <div className="grid gap-2" role="alert">
          <p className="font-bold text-rose-700 dark:text-rose-300">Não deu certo desta vez.</p>
          <pre className="max-h-48 overflow-auto rounded-xl bg-slate-100 p-3 text-xs whitespace-pre-wrap dark:bg-slate-800">{erro}</pre>
          <button type="button" className="botao-secundario justify-self-start" onClick={() => setEtapa('inicio')}>
            Tentar de novo
          </button>
        </div>
      )}
      {etapa === 'ok' && <p className="font-bold text-limao-700 dark:text-limao-300">Pronto! Conteúdo salvo e validado. 🎉</p>}
    </div>
  );
}
