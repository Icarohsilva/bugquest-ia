import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { BotaoComFoco } from '../componentes/BotaoComFoco';
import { ChefaoArte } from '../componentes/ChefaoArte';
import { Confete } from '../componentes/Confete';
import { useJogo } from '../estado/loja';
import { conteudoDaIlha, ilhasConcluidas, licoesFeitas, useConteudoLocal } from '../estado/seletores';
import { ExercicioView, NOME_TIPO, respostaCorretaTexto, respostaPronta } from '../exercicios/Exercicio';
import { batalhaInicial, CHEFOES, ESCUDOS, golpear, perguntasDoChefao, SEQUENCIA_CRITICA, situacao, VIDA_CHEFAO, type Batalha, type Chefao } from '../jogo/chefao';
import { corrigir, type Correcao, type Resposta } from '../jogo/corrigir';
import { somErro, somGolpe, somVitoria } from '../jogo/sons';
import { caminho } from '../rotas';
import type { ConteudoIlha } from '../schemas';

export function TelaChefao({ ilha }: { ilha: number }) {
  const progresso = useJogo((s) => s.progresso);
  const locais = useConteudoLocal((s) => s.ilhas);
  const [lutando, setLutando] = useState(false);
  const [rodada, setRodada] = useState(0);
  const chefao = CHEFOES[ilha];
  const conteudo = conteudoDaIlha(ilha, progresso, locais);
  const voltar = caminho({ tela: 'ilha', ilha });

  if (!conteudo || licoesFeitas(progresso, conteudo) < conteudo.licoes.length) {
    return (
      <div className="cartao grid justify-items-center gap-4 text-center">
        <ChefaoArte chefao={chefao} tamanho={140} className="opacity-60 grayscale" />
        <h1 className="titulo-tela">{chefao.nome} ainda não quer lutar</h1>
        <p>Conclua todas as lições da Ilha {ilha} para enfrentar o chefão.</p>
        <a className="botao-primario" href={voltar}>
          Voltar para a ilha
        </a>
      </div>
    );
  }

  if (lutando) {
    return (
      <Luta
        key={rodada}
        ilha={ilha}
        chefao={chefao}
        conteudo={conteudo}
        aoRepetir={() => {
          setRodada((r) => r + 1);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  return (
    <div className="grid gap-4">
      <a href={voltar} className="link justify-self-start">
        ← Voltar para a ilha
      </a>
      <section className="cartao grid justify-items-center gap-4 text-center" aria-labelledby="titulo-chefao">
        <p className="text-sm font-extrabold tracking-wide text-rose-700 uppercase dark:text-rose-300">Chefão da Ilha {ilha}</p>
        <ChefaoArte chefao={chefao} tamanho={180} />
        <h1 id="titulo-chefao" className="titulo-tela">
          {chefao.nome}
        </h1>
        <p className="max-w-md text-lg italic">“{chefao.fala}”</p>
        <ul className="grid max-w-md gap-2 text-left">
          <li>
            <span aria-hidden="true">⚔️</span> Cada acerto tira 1 de vida. O chefão tem {VIDA_CHEFAO}.
          </li>
          <li>
            <span aria-hidden="true">💥</span> Do {SEQUENCIA_CRITICA}º acerto seguido em diante, o golpe vale 2.
          </li>
          <li>
            <span aria-hidden="true">🛡️</span> Você tem {ESCUDOS} escudos, e cada erro quebra um. Suas vidas do dia não mudam.
          </li>
        </ul>
        <BotaoComFoco
          className="botao-perigo"
          onClick={() => {
            setLutando(true);
            window.scrollTo({ top: 0 });
          }}
        >
          Lutar!
        </BotaoComFoco>
      </section>
    </div>
  );
}

function Arena({ chefao, batalha, golpe }: { chefao: Chefao; batalha: Batalha; golpe: { dano: number } | null }) {
  const reduzir = useReducedMotion();
  const animacao = !golpe || reduzir ? {} : golpe.dano ? { x: [0, -8, 8, -6, 6, 0], rotate: [0, -6, 6, 0] } : { scale: [1, 1.2, 1] };
  return (
    <div className="sticky top-0 z-10 -mx-4 flex items-center gap-3 border-b-2 border-slate-200 bg-white px-4 py-2 dark:border-slate-800 dark:bg-slate-950">
      <div className="relative shrink-0">
        <motion.div animate={animacao} transition={{ duration: 0.45 }}>
          <ChefaoArte chefao={chefao} humor={batalha.vida === 0 ? 'derrotado' : batalha.vida <= VIDA_CHEFAO / 2 ? 'ferido' : 'bravo'} tamanho={72} />
        </motion.div>
        {golpe && golpe.dano > 0 && (
          <motion.span
            className="absolute -top-1 -right-2 rounded-full bg-rose-700 px-2 font-extrabold text-white"
            initial={reduzir ? false : { scale: 0.4, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            aria-hidden="true"
          >
            −{golpe.dano}
          </motion.span>
        )}
      </div>
      <div className="grid min-w-0 flex-1 gap-1">
        <p className="flex items-baseline justify-between gap-2 font-extrabold">
          <span className="truncate">{chefao.nome}</span>
          <span className="shrink-0 text-sm" aria-hidden="true">
            {batalha.vida}/{VIDA_CHEFAO}
          </span>
        </p>
        <div className="h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-label={`Vida: ${chefao.nome}`} aria-valuenow={batalha.vida} aria-valuemin={0} aria-valuemax={VIDA_CHEFAO} aria-valuetext={`${batalha.vida} de ${VIDA_CHEFAO}`}>
          <motion.div className="h-full rounded-full bg-rose-500" initial={false} animate={{ width: `${(batalha.vida / VIDA_CHEFAO) * 100}%` }} transition={reduzir ? { duration: 0 } : undefined} />
        </div>
        <p className="flex items-center justify-between gap-2 text-sm font-bold">
          <span>
            <span className="sr-only">
              Seus escudos: {batalha.escudos} de {ESCUDOS}
            </span>
            <span aria-hidden="true">
              {Array.from({ length: ESCUDOS }, (_, i) => (
                <span key={i} className={i < batalha.escudos ? '' : 'opacity-25 grayscale'}>
                  🛡️
                </span>
              ))}
            </span>
          </span>
          {batalha.sequencia >= 2 && <span>🔥 {batalha.sequencia} seguidos</span>}
        </p>
      </div>
    </div>
  );
}

function Luta({ ilha, chefao, conteudo, aoRepetir }: { ilha: number; chefao: Chefao; conteudo: ConteudoIlha; aoRepetir: () => void }) {
  const sons = useJogo((s) => s.config.sons);
  const responder = useJogo((s) => s.responderChefao);
  const terminar = useJogo((s) => s.terminarChefao);
  const aprovado = useJogo((s) => ilhasConcluidas(s.progresso).includes(ilha));
  // O sorteio é feito uma vez, no começo da batalha. Cada tentativa traz outras perguntas.
  const [perguntas] = useState(() => {
    const { perfil, progresso } = useJogo.getState();
    return perguntasDoChefao(conteudo, progresso.revisao, `${perfil?.id}:${ilha}:${progresso.chefoes[ilha]?.tentativas ?? 0}`);
  });
  const [inicio] = useState(() => Date.now());
  const [batalha, setBatalha] = useState(batalhaInicial);
  const [indice, setIndice] = useState(0);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [correcao, setCorrecao] = useState<Correcao | null>(null);
  const [golpe, setGolpe] = useState<{ dano: number } | null>(null);
  const [xp, setXp] = useState<number | null>(null);

  const estado = situacao(batalha);
  const atual = perguntas[indice];

  function verificar() {
    if (!resposta) return;
    const c = corrigir(atual.exercicio, resposta);
    const depois = golpear(batalha, c.correto);
    setCorrecao(c);
    setBatalha(depois);
    setGolpe({ dano: batalha.vida - depois.vida });
    responder({ ilha, licao: atual.licao, exercicio: atual.exercicio, acertou: c.correto });
    if (sons) (c.correto ? somGolpe : somErro)();
  }

  function continuar() {
    window.scrollTo({ top: 0 });
    if (estado !== 'lutando') {
      setXp(terminar({ ilha, venceu: estado === 'venceu', erros: batalha.erros, minutos: (Date.now() - inicio) / 60000 }));
      if (sons && estado === 'venceu') somVitoria();
      return;
    }
    setIndice((i) => i + 1);
    setResposta(null);
    setCorrecao(null);
    setGolpe(null);
  }

  if (xp !== null) {
    const venceu = estado === 'venceu';
    return (
      <div className="cartao grid justify-items-center gap-4 text-center">
        {venceu && <Confete />}
        <ChefaoArte chefao={chefao} humor={venceu ? 'derrotado' : 'bravo'} tamanho={160} />
        <TituloComFoco className="titulo-tela">{venceu ? `Você derrotou ${chefao.nome}!` : `${chefao.nome} venceu desta vez`}</TituloComFoco>
        <p className="max-w-md text-lg italic">“{venceu ? chefao.derrota : chefao.fala}”</p>
        {venceu && batalha.erros === 0 && <p className="rounded-full bg-limao-300 px-4 py-1 font-extrabold text-slate-900">🥷 Sem um arranhão!</p>}
        <dl className="grid w-full max-w-sm grid-cols-3 gap-2">
          <Numero nome="XP" valor={`+${xp}`} />
          <Numero nome="Acertos" valor={batalha.acertos} />
          {venceu ? <Numero nome="Escudos" valor={`${batalha.escudos}/${ESCUDOS}`} /> : <Numero nome="Vida restante" valor={`${batalha.vida}/${VIDA_CHEFAO}`} />}
        </dl>
        {batalha.erros > 0 && <p className="ajuda">O que você errou foi para a revisão. Na próxima batalha, essas perguntas têm prioridade.</p>}
        <div className="flex flex-wrap justify-center gap-3">
          {venceu ? (
            aprovado ? (
              <a className="botao-sucesso" href={caminho({ tela: 'ilha', ilha })}>
                Voltar para a ilha
              </a>
            ) : (
              <>
                <a className="botao-sucesso" href={caminho({ tela: 'avaliacao', ilha })}>
                  Ir para a avaliação prática
                </a>
                <a className="botao-secundario" href={caminho({ tela: 'ilha', ilha })}>
                  Voltar para a ilha
                </a>
              </>
            )
          ) : (
            <>
              <button type="button" className="botao-perigo" onClick={aoRepetir}>
                Tentar de novo
              </button>
              <a className="botao-secundario" href="#/revisao">
                Revisar meus erros
              </a>
              <a className="botao-secundario" href={caminho({ tela: 'ilha', ilha })}>
                Voltar para a ilha
              </a>
            </>
          )}
        </div>
      </div>
    );
  }

  const dano = golpe?.dano ?? 0;
  return (
    <div className="grid grid-cols-1 gap-5 pb-56">
      <div className="flex items-center gap-2">
        <a className="rounded-xl px-2 py-1 text-2xl font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800" href={caminho({ tela: 'ilha', ilha })} aria-label="Sair da batalha">
          ×
        </a>
        <p className="text-sm font-extrabold tracking-wide text-rose-700 uppercase dark:text-rose-300">Chefão da Ilha {ilha}</p>
      </div>
      <Arena chefao={chefao} batalha={batalha} golpe={golpe} />

      <AnimatePresence mode="wait">
        <motion.section key={atual.exercicio.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="grid grid-cols-1 gap-4 wrap-anywhere" aria-labelledby="enunciado">
          <p className="text-sm font-extrabold tracking-wide text-uva-600 uppercase dark:text-uva-300">
            Pergunta {indice + 1} · {NOME_TIPO[atual.exercicio.tipo]}
          </p>
          <TituloComFoco id="enunciado" className="text-xl font-extrabold sm:text-2xl">
            {atual.exercicio.enunciado}
          </TituloComFoco>
          <ExercicioView exercicio={atual.exercicio} resposta={resposta} aoMudar={setResposta} bloqueado={!!correcao} />
        </motion.section>
      </AnimatePresence>

      <div
        className={`fixed inset-x-0 bottom-0 z-20 border-t-2 p-4 ${correcao ? (correcao.correto ? 'border-limao-400 bg-limao-100 dark:bg-lime-950' : 'border-rose-300 bg-rose-100 dark:bg-rose-950') : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'}`}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1" role="status" aria-live="assertive">
            {correcao && (
              <>
                <p className={`text-lg font-extrabold ${correcao.correto ? 'text-limao-700 dark:text-limao-300' : 'text-rose-700 dark:text-rose-300'}`}>
                  {estado === 'venceu' ? 'Golpe final! 🏆' : correcao.correto ? (dano > 1 ? `Golpe crítico! −${dano} de vida 💥` : `Acertou o golpe! −${dano} de vida`) : estado === 'perdeu' ? 'Seu último escudo quebrou.' : 'O golpe pegou em você: −1 escudo'}
                </p>
                {!correcao.correto && (
                  <p className="text-sm wrap-anywhere">
                    <strong>Resposta esperada:</strong> {respostaCorretaTexto(atual.exercicio)}
                  </p>
                )}
                <p className="mt-1 text-sm">{atual.exercicio.explicacao}</p>
              </>
            )}
          </div>
          {correcao ? (
            <BotaoComFoco className={correcao.correto ? 'botao-sucesso' : 'botao-perigo'} onClick={continuar}>
              {estado === 'lutando' ? 'Continuar' : 'Ver o fim da batalha'}
            </BotaoComFoco>
          ) : (
            <button type="button" className="botao-sucesso" disabled={!respostaPronta(atual.exercicio, resposta)} onClick={verificar}>
              Atacar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Recebe o foco ao aparecer: quem usa teclado ou leitor de tela segue dali. */
function TituloComFoco({ id, className, children }: { id?: string; className: string; children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1 id={id} ref={ref} tabIndex={-1} className={`${className} outline-none`}>
      {children}
    </h1>
  );
}

function Numero({ nome, valor }: { nome: string; valor: string | number }) {
  return (
    <div className="rounded-2xl border-2 border-slate-300 p-3 dark:border-slate-600">
      <dt className="text-sm font-bold">{nome}</dt>
      <dd className="text-xl font-extrabold">{valor}</dd>
    </div>
  );
}
