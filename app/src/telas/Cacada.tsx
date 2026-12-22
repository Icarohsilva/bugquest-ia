import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AvisoWeb } from '../componentes/AvisoWeb';
import { EstadoErro, EstadoGerando, EstimativaCusto, useRegistrarGasto } from '../componentes/PecasGeracao';
import { MODO_WEB } from '../config';
import { baixarArquivo, lerArquivoLocal, salvarArquivoLocal } from '../estado/armazenamento';
import { useJogo } from '../estado/loja';
import type { RelatoCacadaSalvo } from '../estado/tipos';
import { estimar, MODELOS_ANTHROPIC } from '../ia/custo';
import { criarProvedor } from '../ia/provedores';
import { ErroIA } from '../ia/provedores/tipos';
import { conferirRelatos, promptCacada } from '../ia/servicos';
import { TEMPLATES } from '../ia/templates';
import { carregarEspecificacao, carregarGabarito, placarCacada, type DefeitoGabarito } from '../jogo/cacada';
import { XP } from '../jogo/niveis';
import { ConfirmacaoCacadaSchema, formatarErros } from '../schemas';

const ARQ_RELATOS = 'cacada/relatos.json';
const ARQ_CONFIRMACOES = 'cacada/confirmacoes.json';
const SAIDA_ESPERADA = 1500;

export function TelaCacada() {
  const [loja, setLoja] = useState<{ gabarito: DefeitoGabarito[]; especificacao: string } | null>(null);

  useEffect(() => {
    if (MODO_WEB) return;
    void Promise.all([carregarGabarito(), carregarEspecificacao()]).then(([gabarito, especificacao]) => gabarito && setLoja({ gabarito, especificacao }));
  }, []);

  if (MODO_WEB) {
    return (
      <div className="grid gap-5">
        <Cabecalho />
        <AvisoWeb tipo="cacada" />
      </div>
    );
  }
  if (!loja) {
    return (
      <p role="status" className="ajuda">
        Abrindo a caçada…
      </p>
    );
  }
  return <Cacada gabarito={loja.gabarito} especificacao={loja.especificacao} />;
}

function Cabecalho() {
  return (
    <header>
      <p className="text-sm font-extrabold tracking-wide text-uva-600 uppercase dark:text-uva-300">Desafio da Loja Bugada</p>
      <h1 className="titulo-tela">🪲 Caçada na Loja Bugada</h1>
      <p>A Loja Bugada é uma loja fictícia com defeitos plantados de propósito. Teste, ache os bugs e registre cada um aqui. Cada bug confirmado vale +{XP.bugAchado} XP.</p>
    </header>
  );
}

function Cacada({ gabarito, especificacao }: { gabarito: DefeitoGabarito[]; especificacao: string }) {
  const cacada = useJogo((s) => s.progresso.cacada);
  const placar = placarCacada(cacada, gabarito.length);
  const porId = new Map(gabarito.map((d) => [d.id, d]));
  // Fica fora do bloco "Conferir", que some quando não sobra relato pendente.
  const [aviso, setAviso] = useState('');

  return (
    <div className="grid gap-6">
      <Cabecalho />

      <section className="cartao grid gap-3" aria-labelledby="placar">
        <h2 id="placar" className="text-lg font-extrabold">
          Placar: {placar.achados} de {placar.total} bugs achados
        </h2>
        <div className="h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-label="Bugs achados" aria-valuenow={placar.achados} aria-valuemin={0} aria-valuemax={placar.total}>
          <div className="h-full rounded-full bg-limao-500" style={{ width: `${(placar.achados / Math.max(1, placar.total)) * 100}%` }} />
        </div>
        <ol className="grid gap-2 sm:grid-cols-2">
          {gabarito.map((d, i) => {
            const achado = cacada.achados[d.id];
            // Sem spoiler: o que falta aparece como ???, em ordem fixa, até o fim da caçada.
            if (!achado && !placar.encerrada) {
              return (
                <li key={d.id} className="rounded-2xl border-2 border-dashed border-slate-300 p-3 font-mono text-slate-500 dark:border-slate-600 dark:text-slate-400">
                  #{i + 1} ???
                </li>
              );
            }
            return (
              <li key={d.id} className={`rounded-2xl border-2 p-3 ${achado ? 'border-limao-400 bg-limao-100 text-slate-900' : 'border-slate-300 dark:border-slate-600'}`}>
                <span className="block text-xs font-extrabold uppercase">
                  {achado ? '✅ Achado' : '⬜ Não achado'} · {d.regra}
                  {achado?.por === 'honra' && ' · pela honra'}
                </span>
                <span className="text-sm">{d.descricao}</span>
              </li>
            );
          })}
        </ol>
        {placar.encerrada && <p className="ajuda">Caçada encerrada pela honra. {placar.porHonra > 0 ? `${placar.porHonra} bug(s) foram marcados por você ao conferir o gabarito.` : ''}</p>}
      </section>

      {!placar.encerrada && (
        <>
          <ComoJogar />
          <NovoRelato />
        </>
      )}
      <ListaRelatos relatos={cacada.relatos} porId={porId} />
      {aviso && (
        <p className="cartao border-limao-400 font-bold" role="status">
          {aviso}
        </p>
      )}
      {!placar.encerrada && placar.pendentes > 0 && <Conferir gabarito={gabarito} especificacao={especificacao} relatos={cacada.relatos.filter((r) => r.situacao === 'pendente')} aoConferir={setAviso} />}
      {!placar.encerrada && <ModoHonra gabarito={gabarito} />}
    </div>
  );
}

function ComoJogar() {
  return (
    <section className="cartao" aria-labelledby="como">
      <h2 id="como" className="mb-2 text-lg font-extrabold">
        Como caçar
      </h2>
      <ol className="list-decimal space-y-1 pl-6">
        <li>
          Num terminal, na pasta do projeto, rode <code>npm run loja</code>.
        </li>
        <li>
          Abra <code>http://localhost:3000</code> e leia a especificação em <code>app-referencia/ESPECIFICACAO.md</code>: ela diz como a loja <strong>deveria</strong> funcionar.
        </li>
        <li>Teste como caixa-preta (sem abrir o código). Quando a loja fizer algo diferente da especificação, registre abaixo.</li>
        <li>Confira seus relatos com a IA. Os bugs confirmados saem do “???”.</li>
      </ol>
    </section>
  );
}

const VAZIO = { titulo: '', passos: '', esperado: '', obtido: '', regra: '' };

function NovoRelato() {
  const registrar = useJogo((s) => s.registrarRelato);
  const [campos, setCampos] = useState(VAZIO);
  const [salvo, setSalvo] = useState(false);
  const titulo = useRef<HTMLInputElement>(null);
  const pronto = campos.titulo.trim().length >= 3 && campos.passos.trim().length >= 5 && campos.esperado.trim().length >= 3 && campos.obtido.trim().length >= 3;
  const campo = (k: keyof typeof VAZIO) => ({ id: `relato-${k}`, value: campos[k], onChange: (e: { target: { value: string } }) => (setCampos({ ...campos, [k]: e.target.value }), setSalvo(false)) });

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!pronto) return;
    registrar(campos);
    setCampos(VAZIO);
    setSalvo(true);
    titulo.current?.focus();
  }

  return (
    <form className="cartao grid gap-3" aria-labelledby="novo" onSubmit={enviar}>
      <h2 id="novo" className="text-lg font-extrabold">
        Registrar um bug
      </h2>
      <div>
        <label className="rotulo" htmlFor="relato-titulo">
          Título
        </label>
        <input ref={titulo} className="campo" placeholder="Ex.: Busca por “cafe” não acha nada" {...campo('titulo')} />
      </div>
      <div>
        <label className="rotulo" htmlFor="relato-passos">
          Passos para reproduzir
        </label>
        <textarea className="campo min-h-24" placeholder={'1. Abra a loja\n2. ...'} {...campo('passos')} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="rotulo" htmlFor="relato-esperado">
            Resultado esperado
          </label>
          <textarea className="campo" {...campo('esperado')} />
        </div>
        <div>
          <label className="rotulo" htmlFor="relato-obtido">
            Resultado obtido
          </label>
          <textarea className="campo" {...campo('obtido')} />
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor="relato-regra">
          Regra da especificação (opcional)
        </label>
        <input className="campo sm:w-56" placeholder="Ex.: RN01" {...campo('regra')} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="botao-primario" disabled={!pronto}>
          Registrar bug
        </button>
        <p className="ajuda" role="status">
          {salvo ? 'Bug registrado! Ele aparece na lista abaixo, aguardando conferência.' : !pronto ? 'Preencha título, passos, esperado e obtido.' : ''}
        </p>
      </div>
    </form>
  );
}

const SITUACAO: Record<RelatoCacadaSalvo['situacao'], { texto: string; classe: string }> = {
  pendente: { texto: '⏳ Aguardando conferência', classe: 'border-slate-300 dark:border-slate-600' },
  confirmado: { texto: '✅ Bug confirmado', classe: 'border-limao-400' },
  repetido: { texto: '🔁 Esse bug você já tinha achado', classe: 'border-amber-300' },
  'nao-confirmado': { texto: '❌ Não confirmado', classe: 'border-rose-300' },
};

function ListaRelatos({ relatos, porId }: { relatos: RelatoCacadaSalvo[]; porId: Map<string, DefeitoGabarito> }) {
  const remover = useJogo((s) => s.removerRelato);
  if (!relatos.length) return null;
  return (
    <section className="grid gap-3" aria-labelledby="relatos">
      <h2 id="relatos" className="text-lg font-extrabold">
        Seus relatos ({relatos.length})
      </h2>
      <ul className="grid gap-3">
        {[...relatos].reverse().map((r) => {
          const s = SITUACAO[r.situacao];
          const defeito = r.situacao === 'confirmado' && r.defeito ? porId.get(r.defeito) : undefined;
          return (
            <li key={r.id} className={`cartao grid gap-1 border-2 ${s.classe}`}>
              <p className="text-xs font-extrabold uppercase">{s.texto}</p>
              <h3 className="font-extrabold">{r.titulo}</h3>
              {defeito && (
                <p className="text-sm">
                  <strong>{defeito.regra}:</strong> {defeito.descricao}
                </p>
              )}
              {r.comentario && <p className="text-sm">{r.comentario}</p>}
              <details className="text-sm">
                <summary className="cursor-pointer font-bold">Ver o relato</summary>
                <p className="whitespace-pre-wrap">
                  <strong>Passos:</strong> {r.passos}
                </p>
                <p>
                  <strong>Esperado:</strong> {r.esperado}
                </p>
                <p>
                  <strong>Obtido:</strong> {r.obtido}
                </p>
                {r.regra && (
                  <p>
                    <strong>Regra:</strong> {r.regra}
                  </p>
                )}
              </details>
              {r.situacao === 'pendente' && (
                <button type="button" className="link justify-self-start text-sm" onClick={() => remover(r.id)}>
                  Apagar este relato
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Conferir({ gabarito, especificacao, relatos, aoConferir }: { gabarito: DefeitoGabarito[]; especificacao: string; relatos: RelatoCacadaSalvo[]; aoConferir: (aviso: string) => void }) {
  const config = useJogo((s) => s.config);
  const segredos = useJogo((s) => s.segredos);
  const aplicar = useJogo((s) => s.aplicarConfirmacoesCacada);
  const registrarGasto = useRegistrarGasto();
  const [etapa, setEtapa] = useState<'inicio' | 'conferindo' | 'erro' | 'aguardando-claude'>('inicio');
  const [erro, setErro] = useState('');
  const abortar = useRef<AbortController | null>(null);
  useEffect(() => () => abortar.current?.abort(), []);

  const comChave = config.modoIA === 'chave-propria';
  const resumo = (novos: string[]) => aoConferir(novos.length ? `🎉 ${novos.length} bug(s) novo(s) confirmado(s)! +${novos.length * XP.bugAchado} XP` : 'Conferência feita. Veja o comentário em cada relato.');

  async function conferirComIA() {
    setEtapa('conferindo');
    setErro('');
    aoConferir('');
    const controle = new AbortController();
    abortar.current = controle;
    try {
      const provedor = criarProvedor({ provedor: config.provedor, modelo: config.modelo, chave: segredos.chaves[config.provedor], urlOllama: config.urlOllama });
      const { dados, respostas } = await conferirRelatos({ provedor, templates: TEMPLATES, gabarito, especificacao, relatos, sinal: controle.signal });
      if (controle.signal.aborted) return;
      registrarGasto('cacada', respostas);
      resumo(aplicar(dados.resultados, gabarito, 'ia'));
      setEtapa('inicio');
    } catch (e) {
      if (controle.signal.aborted) return;
      setErro(e instanceof ErroIA || e instanceof Error ? e.message : String(e));
      setEtapa('erro');
    }
  }

  async function prepararParaClaude() {
    const pacote = JSON.stringify({ relatos: relatos.map(({ id, titulo, passos, esperado, obtido, regra }) => ({ id, titulo, passos, esperado, obtido, ...(regra ? { regra } : {}) })) }, null, 2);
    const ok = await salvarArquivoLocal(ARQ_RELATOS, pacote);
    if (!ok) baixarArquivo('relatos.json', pacote);
    setEtapa('aguardando-claude');
  }

  function importar(texto: string | null) {
    setErro('');
    if (!texto) {
      setErro(`Ainda não encontrei meu-progresso/${ARQ_CONFIRMACOES}. Rode /cacada no Claude Code e tente de novo.`);
      return;
    }
    try {
      const v = ConfirmacaoCacadaSchema.safeParse(JSON.parse(texto));
      if (!v.success) {
        setErro(`O arquivo de resultado não está no formato esperado:\n${formatarErros(v.error).join('\n')}`);
        return;
      }
      resumo(aplicar(v.data.resultados, gabarito, 'claude-code'));
      setEtapa('inicio');
    } catch (e) {
      setErro(`Não consegui ler o arquivo: ${(e as Error).message}`);
    }
  }

  const est = comChave ? estimar(config.provedor, config.modelo || MODELOS_ANTHROPIC[0].id, promptCacada(TEMPLATES, gabarito, especificacao, relatos), SAIDA_ESPERADA, config.cotacaoDolar) : null;

  return (
    <section className="cartao grid gap-3" aria-labelledby="conferir" aria-live="polite">
      <h2 id="conferir" className="text-lg font-extrabold">
        Conferir {relatos.length} relato(s)
      </h2>
      {etapa === 'conferindo' && (
        <EstadoGerando
          status="🔎 A IA está comparando seus relatos com o gabarito…"
          aoCancelar={() => {
            abortar.current?.abort();
            setEtapa('inicio');
          }}
        />
      )}
      {etapa === 'erro' && <EstadoErro erro={erro} aoTentarDeNovo={() => setEtapa('inicio')} />}
      {etapa === 'aguardando-claude' && (
        <>
          <ol className="list-decimal space-y-1 pl-6">
            <li>
              Seus relatos foram salvos em <code>meu-progresso/{ARQ_RELATOS}</code> (se o navegador baixou o arquivo, mova-o para essa pasta).
            </li>
            <li>
              No terminal, dentro da pasta do projeto, rode <code>claude</code> e digite <code>/cacada</code>.
            </li>
            <li>
              Quando ele disser que criou <code>confirmacoes.json</code>, clique no botão abaixo.
            </li>
          </ol>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="botao-primario" onClick={() => void lerArquivoLocal(ARQ_CONFIRMACOES).then(importar)}>
              Carregar resultado do Claude Code
            </button>
            <label className="botao-secundario cursor-pointer">
              Escolher arquivo de resultado
              <input type="file" accept=".json" className="sr-only" onChange={(e) => void e.target.files?.[0]?.text().then(importar)} />
            </label>
          </div>
          {erro && (
            <pre role="alert" className="rounded-xl bg-rose-50 p-3 text-sm whitespace-pre-wrap text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
              {erro}
            </pre>
          )}
        </>
      )}
      {etapa === 'inicio' && (
        <>
          <p>A IA compara cada relato com o gabarito secreto e só revela o bug que você achou. Relatos vagos não contam: diga o que fez, o que esperava e o que aconteceu.</p>
          {est && <EstimativaCusto est={est} />}
          <div className="flex flex-wrap gap-3">
            {comChave && (
              <button type="button" className="botao-primario" onClick={() => void conferirComIA()}>
                Conferir com a IA
              </button>
            )}
            <button type="button" className={comChave ? 'botao-secundario' : 'botao-primario'} onClick={() => void prepararParaClaude()}>
              Preparar relatos para o Claude Code
            </button>
          </div>
          {!comChave && <p className="ajuda">Para conferir direto aqui, escolha “Usar minha chave de API” em Configurações.</p>}
        </>
      )}
    </section>
  );
}

function ModoHonra({ gabarito }: { gabarito: DefeitoGabarito[] }) {
  const achados = useJogo((s) => s.progresso.cacada.achados);
  const encerrar = useJogo((s) => s.encerrarCacadaHonra);
  const [fase, setFase] = useState<'fechado' | 'confirmar' | 'aberto'>('fechado');
  const [marcados, setMarcados] = useState<Set<string>>(new Set());

  return (
    <section className="cartao grid gap-3 border-amber-300" aria-labelledby="honra">
      <h2 id="honra" className="text-lg font-extrabold">
        Terminou? Confira pela honra
      </h2>
      {fase === 'fechado' && (
        <>
          <p>Se preferir não usar IA, abra o gabarito e marque os bugs que você achou. É na confiança: só você sabe o que encontrou.</p>
          <button type="button" className="botao-secundario justify-self-start" onClick={() => setFase('confirmar')}>
            Encerrar a caçada e abrir o gabarito
          </button>
        </>
      )}
      {fase === 'confirmar' && (
        <div className="grid gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100" role="alert">
          <p className="font-extrabold">Tem certeza?</p>
          <p>O gabarito mostra todos os bugs, inclusive os que você ainda não achou. Depois de salvar, a caçada termina e a IA não confere mais relatos.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="botao-perigo" onClick={() => setFase('aberto')}>
              Sim, abrir o gabarito
            </button>
            <button type="button" className="botao-secundario" onClick={() => setFase('fechado')}>
              Continuar caçando
            </button>
          </div>
        </div>
      )}
      {fase === 'aberto' && (
        <fieldset className="grid gap-2">
          <legend className="mb-1 font-bold">Marque os bugs que você achou:</legend>
          {gabarito.map((d) => {
            const ja = !!achados[d.id];
            return (
              <label key={d.id} className="opcao flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-uva-600"
                  checked={ja || marcados.has(d.id)}
                  disabled={ja}
                  onChange={() => {
                    const n = new Set(marcados);
                    if (n.has(d.id)) n.delete(d.id);
                    else n.add(d.id);
                    setMarcados(n);
                  }}
                />
                <span>
                  <strong>{d.regra}:</strong> {d.descricao}
                  {ja && <span className="ajuda"> (já confirmado)</span>}
                </span>
              </label>
            );
          })}
          <button type="button" className="botao-primario mt-2 justify-self-start" onClick={() => encerrar([...marcados])}>
            Salvar e encerrar a caçada
          </button>
        </fieldset>
      )}
    </section>
  );
}
