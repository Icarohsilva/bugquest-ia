import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { Confete } from '../componentes/Confete';
import { Mascote } from '../componentes/Mascote';
import { useJogo } from '../estado/loja';
import { acharLicao, itensRevisao, reforcoDaIlha, useConteudoLocal } from '../estado/seletores';
import type { ItemRevisao } from '../estado/tipos';
import { ExercicioView, NOME_TIPO, respostaCorretaTexto, respostaPronta } from '../exercicios/Exercicio';
import { corrigir, type Correcao, type Resposta } from '../jogo/corrigir';
import { diaLocal } from '../jogo/datas';
import { dominioTopico } from '../jogo/dominio';
import { XP } from '../jogo/niveis';
import { pendentes } from '../jogo/revisao';
import { somAcerto, somErro, somVitoria } from '../jogo/sons';
import { criarProvedor } from '../ia/provedores';
import { notaDoPrompt } from '../ia/servicos';
import { TEMPLATES } from '../ia/templates';
import { custoUSD } from '../ia/custo';
import { ir } from '../rotas';
import type { Exercicio, Licao as TLicao } from '../schemas';
import { Giscus } from '../componentes/Giscus';
import { ilhasBase } from '../conteudo/repositorio';

const TOTAL_LICOES = Object.values(ilhasBase).reduce((n, i) => n + i.licoes.length, 0);

interface ItemFila {
  ilha: number;
  licao: string;
  exercicio: Exercicio;
  tentativa: number;
  revisao?: ItemRevisao;
}

type Modo = { tipo: 'licao'; ilha: number; licao: string } | { tipo: 'revisao' } | { tipo: 'reaquecimento' };

function useFilaInicial(modo: Modo) {
  const progresso = useJogo((s) => s.progresso);
  const locais = useConteudoLocal((s) => s.ilhas);
  const locaisReforco = useConteudoLocal((s) => s.reforcos);
  // A fila é montada uma vez, no início da sessão.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => montarFila(modo, progresso, locais, locaisReforco), []);
}

function montarFila(modo: Modo, progresso: ReturnType<typeof useJogo.getState>['progresso'], locais: ReturnType<typeof useConteudoLocal.getState>['ilhas'], locaisReforco: ReturnType<typeof useConteudoLocal.getState>['reforcos']) {
  const achar = (ilha: number, licaoId: string) => acharLicao(ilha, licaoId, progresso, locais, locaisReforco);
  if (modo.tipo === 'licao') {
    const licao = achar(modo.ilha, modo.licao);
    const desde = licao?.id.startsWith('reforco-') ? reforcoDaIlha(modo.ilha, progresso, locaisReforco)?.geradoEm : undefined;
    return { licao, desde, fila: licao ? licao.exercicios.map((e) => ({ ilha: modo.ilha, licao: licao.id, exercicio: e, tentativa: 1 })) : [] };
  }
  if (modo.tipo === 'revisao') {
    const fila: ItemFila[] = [];
    for (const item of pendentes(itensRevisao(progresso, locais, locaisReforco), diaLocal(), 10)) {
      const e = achar(item.ilha, item.licao)?.exercicios.find((x) => x.id === item.exercicio);
      if (e) fila.push({ ilha: item.ilha, licao: item.licao, exercicio: e, tentativa: 1, revisao: item });
    }
    return { licao: undefined, fila };
  }
  // Reaquecimento: 8 exercícios das lições já feitas, priorizando tópicos mais fracos.
  const candidatos: ItemFila[] = [];
  for (const chave of Object.keys(progresso.licoes)) {
    const [ilha, licaoId] = chave.split(':');
    const l = achar(Number(ilha), licaoId);
    l?.exercicios.forEach((e) => candidatos.push({ ilha: Number(ilha), licao: licaoId, exercicio: e, tentativa: 1 }));
  }
  candidatos.sort((a, b) => (dominioTopico(progresso, a.exercicio.topico) ?? 50) - (dominioTopico(progresso, b.exercicio.topico) ?? 50));
  const porTopico = new Map<string, ItemFila>();
  for (const c of candidatos) if (!porTopico.has(c.exercicio.topico)) porTopico.set(c.exercicio.topico, c);
  return { licao: undefined, fila: [...porTopico.values(), ...candidatos].filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 8) };
}

export function TelaLicao({ modo }: { modo: Modo }) {
  const { licao, desde, fila: filaInicial } = useFilaInicial(modo);
  const vidas = useJogo((s) => s.progresso.vidas.quantidade);
  const config = useJogo((s) => s.config);
  const segredos = useJogo((s) => s.segredos);
  const responder = useJogo((s) => s.responderExercicio);
  const concluirLicao = useJogo((s) => s.concluirLicao);
  const concluirRevisao = useJogo((s) => s.concluirRevisao);
  const registrarGasto = useJogo((s) => s.registrarGastoTokens);
  const ehLicao = modo.tipo === 'licao';
  // Sem perfil, só a primeira lição abre (degustação antes do cadastro).
  const visitante = useJogo((s) => !s.perfil);

  const [fase, setFase] = useState<'teoria' | 'exercicios' | 'fim' | 'sem-vidas'>(ehLicao && licao ? 'teoria' : 'exercicios');
  const [fila, setFila] = useState<ItemFila[]>(filaInicial);
  const [indice, setIndice] = useState(0);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [correcao, setCorrecao] = useState<Correcao | null>(null);
  const [verificando, setVerificando] = useState(false);
  const [acertosPrimeira, setAcertosPrimeira] = useState(0);
  const [erros, setErros] = useState(0);
  const [xpSessao, setXpSessao] = useState(0);
  const [inicio] = useState(() => Date.now());
  const [minutosGastos, setMinutosGastos] = useState(0);
  const totalOriginal = filaInicial.length;

  if (ehLicao && !licao) {
    return (
      <div className="cartao text-center">
        <p className="text-lg font-bold">Não encontrei esta lição.</p>
        <a className="link" href="#/">
          Voltar para a trilha
        </a>
      </div>
    );
  }
  if (!filaInicial.length) {
    return (
      <div className="cartao grid justify-items-center gap-3 text-center">
        <Mascote humor="feliz" tamanho={120} />
        <h1 className="titulo-tela">{modo.tipo === 'revisao' ? 'Nenhuma revisão pendente!' : 'Faça algumas lições primeiro'}</h1>
        <p className="ajuda">{modo.tipo === 'revisao' ? 'Seus erros antigos aparecem aqui no dia certo para revisar. Volte amanhã!' : 'O reaquecimento usa exercícios das lições que você já fez.'}</p>
        <a className="botao-primario" href="#/">
          Ir para a trilha
        </a>
      </div>
    );
  }

  const atual = fila[indice];
  const ultima = indice >= fila.length - 1;

  async function verificar() {
    if (!resposta || !atual) return;
    let r: Resposta = resposta;
    if (r.tipo === 'melhore-o-prompt' && atual.exercicio.tipo === 'melhore-o-prompt' && config.modoIA === 'chave-propria') {
      setVerificando(true);
      try {
        const provedor = criarProvedor({ provedor: config.provedor, modelo: config.modelo, chave: segredos.chaves[config.provedor], urlOllama: config.urlOllama });
        const { dados, respostas } = await notaDoPrompt({ provedor, templates: TEMPLATES, exercicio: atual.exercicio, texto: r.texto });
        for (const x of respostas) registrarGasto({ data: new Date().toISOString(), operacao: 'nota-prompt', provedor: config.provedor, modelo: x.modelo, tokensEntrada: x.tokensEntrada, tokensSaida: x.tokensSaida, custoUSD: custoUSD(config.provedor, x.modelo, x.tokensEntrada, x.tokensSaida) ?? 0 });
        r = { ...r, notaIA: dados.nota };
        const c = corrigir(atual.exercicio, r);
        finalizarCorrecao({ ...c, detalhe: `Nota da IA: ${dados.nota.toFixed(1)}. ${dados.comentario}` });
      } catch {
        finalizarCorrecao({ ...corrigir(atual.exercicio, { tipo: 'melhore-o-prompt', texto: r.texto }), detalhe: 'Não consegui falar com a IA, então usei a correção offline.' });
      } finally {
        setVerificando(false);
      }
      return;
    }
    finalizarCorrecao(corrigir(atual.exercicio, r));
  }

  function finalizarCorrecao(c: Correcao) {
    setCorrecao(c);
    if (config.sons) (c.correto ? somAcerto : somErro)();
    responder({ ilha: atual.ilha, licao: atual.licao, exercicio: atual.exercicio, acertou: c.correto, tentativa: atual.tentativa, revisao: atual.revisao });
    if (c.correto) {
      if (atual.tentativa === 1) setAcertosPrimeira((n) => n + 1);
      setXpSessao((x) => x + (atual.revisao ? XP.revisaoAcerto : atual.tentativa === 1 ? XP.acerto : XP.acertoNaSegunda));
    } else {
      setErros((n) => n + 1);
      // Na lição, o exercício errado volta no fim (uma vez), como no Duolingo.
      if (ehLicao && atual.tentativa === 1) setFila((f) => [...f, { ...atual, tentativa: 2 }]);
    }
  }

  function continuar() {
    const vidasAgora = useJogo.getState().progresso.vidas.quantidade;
    if (ehLicao && vidasAgora === 0 && !correcao?.correto) {
      setFase('sem-vidas');
      return;
    }
    if (ultima) {
      const minutos = (Date.now() - inicio) / 60000;
      setMinutosGastos(minutos);
      if (ehLicao && licao) {
        const perfeita = erros === 0;
        concluirLicao({ ilha: modo.ilha, licao: licao.id, pontuacao: acertosPrimeira / totalOriginal, perfeita, minutos, desde });
        setXpSessao((x) => x + XP.licaoConcluida + (perfeita ? XP.licaoPerfeita : 0));
      } else {
        concluirRevisao(minutos);
      }
      if (config.sons) somVitoria();
      setFase('fim');
      return;
    }
    setIndice((i) => i + 1);
    setResposta(null);
    setCorrecao(null);
  }

  const sair = () => ir(ehLicao && !visitante ? { tela: 'ilha', ilha: modo.ilha } : { tela: 'mapa' });

  if (fase === 'sem-vidas' || (ehLicao && fase === 'teoria' && vidas === 0)) {
    return (
      <div className="cartao grid justify-items-center gap-4 text-center">
        <Mascote humor="triste" tamanho={120} />
        <h1 className="titulo-tela">Suas vidas acabaram por agora</h1>
        <p className="max-w-md">Sem problema! Errar faz parte de testar. Cada acerto na revisão devolve 1 vida, e elas também voltam com o tempo (1 a cada 2 horas, e 5 novas amanhã).</p>
        <div className="flex flex-wrap justify-center gap-3">
          {visitante ? (
            <a className="botao-sucesso" href="#/">
              Fazer o cadastro e continuar
            </a>
          ) : (
            <a className="botao-sucesso" href="#/revisao">
              Revisar e ganhar vidas
            </a>
          )}
          <button type="button" className="botao-secundario" onClick={sair}>
            Voltar
          </button>
        </div>
      </div>
    );
  }

  if (fase === 'teoria' && licao) return <Teoria licao={licao} aoComecar={() => setFase('exercicios')} aoSair={sair} />;

  if (fase === 'fim') {
    const precisao = Math.round((acertosPrimeira / Math.max(1, totalOriginal)) * 100);
    return (
      <div className="grid gap-6">
        <Confete />
        <div className="cartao grid justify-items-center gap-3 text-center">
          <Mascote humor="festa" tamanho={140} />
          <h1 className="titulo-tela">{ehLicao ? 'Lição concluída!' : 'Revisão concluída!'}</h1>
          {erros === 0 && ehLicao && <p className="rounded-full bg-limao-300 px-4 py-1 font-extrabold text-slate-900">💎 Lição perfeita! +{XP.licaoPerfeita} XP de bônus</p>}
          <dl className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-amber-300 p-3">
              <dt className="text-sm font-bold text-amber-700 dark:text-amber-300">XP</dt>
              <dd className="text-2xl font-extrabold">+{xpSessao}</dd>
            </div>
            <div className="rounded-2xl border-2 border-limao-400 p-3">
              <dt className="text-sm font-bold text-limao-700 dark:text-limao-300">Precisão</dt>
              <dd className="text-2xl font-extrabold">{precisao}%</dd>
            </div>
            <div className="rounded-2xl border-2 border-uva-300 p-3">
              <dt className="text-sm font-bold text-uva-700 dark:text-uva-300">Tempo</dt>
              <dd className="text-2xl font-extrabold">{Math.max(1, Math.round(minutosGastos))} min</dd>
            </div>
          </dl>
          {erros > 0 && <p className="ajuda">Os exercícios que você errou foram para a revisão espaçada. Eles voltam no momento certo para fixar.</p>}
          {!visitante && (
            <BotaoComFoco className="botao-primario mt-2" onClick={sair}>
              Continuar
            </BotaoComFoco>
          )}
        </div>
        {visitante && (
          <section className="cartao grid justify-items-center gap-3 border-limao-400 text-center" aria-labelledby="cta-cadastro">
            <h2 id="cta-cadastro" className="text-xl font-extrabold">
              Gostou? Guarde esse progresso.
            </h2>
            <p className="max-w-md">Esta foi a lição 1 de {TOTAL_LICOES}. Com um cadastro rápido você continua a trilha, e o XP e a lição de hoje já vêm junto. Tudo fica só no seu navegador.</p>
            <BotaoComFoco className="botao-sucesso" onClick={sair}>
              Fazer o cadastro (leva 2 minutos)
            </BotaoComFoco>
          </section>
        )}
        {ehLicao && licao && !visitante && <Giscus termo={`Ilha ${modo.ilha} · ${licao.titulo}`} />}
      </div>
    );
  }

  const progressoPct = Math.round((indice / fila.length) * 100);
  const pronta = atual ? respostaPronta(atual.exercicio, resposta) : false;

  return (
    <div className="grid gap-5 pb-48">
      <div className="flex items-center gap-3">
        <button type="button" className="rounded-xl px-2 py-1 text-2xl font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800" onClick={sair} aria-label="Sair da lição">
          ×
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-label="Progresso da lição" aria-valuenow={progressoPct} aria-valuemin={0} aria-valuemax={100}>
          <motion.div className="h-full rounded-full bg-limao-500" animate={{ width: `${progressoPct}%` }} />
        </div>
        {ehLicao && (
          <span className="font-extrabold text-rose-600 dark:text-rose-400" aria-label={`${vidas} vidas`}>
            ❤️ {vidas}
          </span>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={`${atual.exercicio.id}-${indice}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="grid gap-4" aria-labelledby="enunciado">
          <p className="text-sm font-extrabold tracking-wide text-uva-600 uppercase dark:text-uva-300">
            {NOME_TIPO[atual.exercicio.tipo]}
            {atual.tentativa > 1 && ' · tentando de novo'}
            {atual.revisao && ' · revisão'}
          </p>
          <h1 id="enunciado" className="text-xl font-extrabold sm:text-2xl">
            {atual.exercicio.enunciado}
          </h1>
          <ExercicioView exercicio={atual.exercicio} resposta={resposta} aoMudar={setResposta} bloqueado={!!correcao || verificando} />
        </motion.section>
      </AnimatePresence>

      <div
        className={`fixed inset-x-0 bottom-0 z-20 border-t-2 p-4 ${correcao ? (correcao.correto ? 'border-limao-400 bg-limao-100 dark:bg-lime-950' : 'border-rose-300 bg-rose-100 dark:bg-rose-950') : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'}`}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1" role="status" aria-live="assertive">
            {correcao && (
              <div className="flex gap-3">
                <Mascote humor={correcao.correto ? 'feliz' : 'pensando'} tamanho={56} className="hidden shrink-0 sm:block" />
                <div>
                  <p className={`text-lg font-extrabold ${correcao.correto ? 'text-limao-700 dark:text-limao-300' : 'text-rose-700 dark:text-rose-300'}`}>
                    {correcao.correto ? 'Mandou bem!' : correcao.pontuacao > 0 ? 'Quase lá!' : 'Não foi dessa vez.'}
                  </p>
                  {correcao.detalhe && <p className="text-sm font-semibold">{correcao.detalhe}</p>}
                  {!correcao.correto && (
                    <p className="text-sm">
                      <strong>Resposta esperada:</strong> {respostaCorretaTexto(atual.exercicio)}
                    </p>
                  )}
                  <p className="mt-1 text-sm">{atual.exercicio.explicacao}</p>
                </div>
              </div>
            )}
          </div>
          {correcao ? (
            <BotaoComFoco className={correcao.correto ? 'botao-sucesso' : 'botao-perigo'} onClick={continuar}>
              Continuar
            </BotaoComFoco>
          ) : (
            <button type="button" className="botao-sucesso" disabled={!pronta || verificando} onClick={verificar}>
              {verificando ? 'Corrigindo com IA…' : 'Verificar'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Teoria({ licao, aoComecar, aoSair }: { licao: TLicao; aoComecar: () => void; aoSair: () => void }) {
  return (
    <article className="grid gap-5">
      <div className="flex items-center gap-4">
        <Mascote humor="pensando" tamanho={88} />
        <div>
          <p className="text-sm font-extrabold tracking-wide text-uva-600 uppercase dark:text-uva-300">
            Lição {licao.numero} · {licao.duracaoMin} min
          </p>
          <h1 className="titulo-tela">{licao.titulo}</h1>
          <p className="ajuda">{licao.resumo}</p>
        </div>
      </div>
      {licao.teoria.map((t) => (
        <section key={t.titulo} className="cartao">
          <h2 className="mb-2 text-lg font-extrabold">{t.titulo}</h2>
          <p className="leading-relaxed">{t.texto}</p>
          {t.exemplo && (
            <p className="mt-3 rounded-2xl bg-limao-300/30 p-3 text-sm">
              <strong>Exemplo:</strong> {t.exemplo}
            </p>
          )}
        </section>
      ))}
      <div className="flex flex-wrap gap-3">
        <BotaoComFoco className="botao-primario" onClick={aoComecar}>
          Começar exercícios ({licao.exercicios.length})
        </BotaoComFoco>
        <button type="button" className="botao-secundario" onClick={aoSair}>
          Voltar
        </button>
      </div>
    </article>
  );
}

/** Botão que recebe o foco ao aparecer (para quem navega pelo teclado), sem usar autoFocus. */
function BotaoComFoco(props: ComponentProps<'button'>) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return <button type="button" ref={ref} {...props} />;
}
