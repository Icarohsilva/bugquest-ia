import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { Confete } from '../componentes/Confete';
import { Mascote } from '../componentes/Mascote';
import { URL_JOGO } from '../config';
import { ilhasBase } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { ExercicioView, NOME_TIPO, respostaCorretaTexto, respostaPronta } from '../exercicios/Exercicio';
import { desafiosDoDia, formatarContagem, gradeEmojis, msAteOProximo, numeroDoBug, sequenciaBugDoDia, textoParaCompartilhar, type DesafioDoDia } from '../jogo/bugDoDia';
import { corrigir, type Correcao, type Resposta } from '../jogo/corrigir';
import { diaLocal } from '../jogo/datas';
import { XP } from '../jogo/niveis';
import { somAcerto, somErro, somVitoria } from '../jogo/sons';

const URL_COMPARTILHAR = `${URL_JOGO}#/bug-do-dia`;
const primeiraLicao = ilhasBase[1]?.licoes[0];

export function TelaBugDoDia() {
  const [dia] = useState(() => diaLocal());
  const numero = numeroDoBug(dia);
  const desafios = useMemo(() => desafiosDoDia(dia, ilhasBase), [dia]);
  const jaJogado = useJogo((s) => s.progresso.bugDoDia?.[dia]);
  const registro = useJogo((s) => s.progresso.bugDoDia);
  const temPerfil = useJogo((s) => !!s.perfil);
  const sons = useJogo((s) => s.config.sons);
  const registrar = useJogo((s) => s.registrarBugDoDia);
  const [fase, setFase] = useState<'inicio' | 'jogando'>('inicio');
  const [indice, setIndice] = useState(0);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [correcao, setCorrecao] = useState<Correcao | null>(null);
  const [respostas, setRespostas] = useState<boolean[]>([]);
  const [inicio, setInicio] = useState(0);
  const sequencia = sequenciaBugDoDia(registro ?? {}, dia);

  if (jaJogado) return <Resultado numero={jaJogado.numero} respostas={jaJogado.respostas} desafios={desafios} sequencia={sequencia} temPerfil={temPerfil} />;

  if (fase === 'inicio') {
    return (
      <section className="cartao grid justify-items-center gap-4 text-center" aria-labelledby="bdd">
        <Mascote humor="pensando" tamanho={120} />
        <p className="rounded-full bg-uva-600 px-4 py-1 text-sm font-extrabold tracking-wide text-white uppercase">Desafio diário</p>
        <h1 id="bdd" className="titulo-tela">
          🐞 Bug do Dia #{numero}
        </h1>
        <p className="max-w-md">
          {desafios.length} desafios rápidos de testes de software, os mesmos para todo mundo hoje. O último é o bug do dia: será que você acha?
        </p>
        <ul className="ajuda grid gap-1">
          <li>⏱️ Uns 2 minutos</li>
          <li>❤️ Não gasta vidas{!temPerfil && ' e não precisa de cadastro'}</li>
          <li>🔒 Tudo fica no seu navegador</li>
        </ul>
        {sequencia > 0 && <p className="font-extrabold text-amber-700 dark:text-amber-300">🔥 {sequencia} dia(s) seguidos no Bug do Dia</p>}
        <BotaoComFoco
          className="botao-sucesso"
          onClick={() => {
            setInicio(Date.now());
            setFase('jogando');
          }}
        >
          Começar o Bug do Dia
        </BotaoComFoco>
        {!temPerfil && (
          <a className="link" href="#/">
            Prefiro começar a trilha completa
          </a>
        )}
      </section>
    );
  }

  const atual = desafios[indice];
  const ehChefao = indice === desafios.length - 1;
  const pronta = respostaPronta(atual.exercicio, resposta);
  const progressoPct = Math.round((indice / desafios.length) * 100);

  function verificar() {
    if (!resposta) return;
    const c = corrigir(atual.exercicio, resposta);
    setCorrecao(c);
    setRespostas((r) => [...r, c.correto]);
    if (sons) (c.correto ? somAcerto : somErro)();
  }

  function continuar() {
    if (ehChefao) {
      registrar({ dia, numero, respostas, minutos: (Date.now() - inicio) / 60000 });
      if (sons) somVitoria();
      return;
    }
    setIndice((i) => i + 1);
    setResposta(null);
    setCorrecao(null);
  }

  return (
    <div className="grid gap-5 pb-48">
      <div className="flex items-center gap-3">
        <a className="rounded-xl px-2 py-1 text-2xl font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800" href="#/" aria-label="Sair do Bug do Dia">
          ×
        </a>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-label="Progresso do Bug do Dia" aria-valuenow={progressoPct} aria-valuemin={0} aria-valuemax={100}>
          <motion.div className="h-full rounded-full bg-limao-500" animate={{ width: `${progressoPct}%` }} />
        </div>
        <span className="font-extrabold whitespace-nowrap" aria-label={`${respostas.filter(Boolean).length} acertos em ${respostas.length} respondidos`}>
          {gradeEmojis(respostas)}
          {'⬜'.repeat(desafios.length - respostas.length)}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={atual.exercicio.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="grid gap-4" aria-labelledby="enunciado">
          <p className={`text-sm font-extrabold tracking-wide uppercase ${ehChefao ? 'text-rose-600 dark:text-rose-300' : 'text-uva-600 dark:text-uva-300'}`}>
            {ehChefao ? `🐞 O Bug do Dia · ${NOME_TIPO[atual.exercicio.tipo]}` : `Desafio ${indice + 1} de ${desafios.length} · ${NOME_TIPO[atual.exercicio.tipo]}`}
          </p>
          <h1 id="enunciado" className="text-xl font-extrabold sm:text-2xl">
            {atual.exercicio.enunciado}
          </h1>
          <ExercicioView exercicio={atual.exercicio} resposta={resposta} aoMudar={setResposta} bloqueado={!!correcao} />
        </motion.section>
      </AnimatePresence>

      <div
        className={`fixed inset-x-0 bottom-0 z-20 border-t-2 p-4 ${correcao ? (correcao.correto ? 'border-limao-400 bg-limao-100 dark:bg-lime-950' : 'border-rose-300 bg-rose-100 dark:bg-rose-950') : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'}`}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1" role="status" aria-live="assertive">
            {correcao && (
              <div>
                <p className={`text-lg font-extrabold ${correcao.correto ? 'text-limao-700 dark:text-limao-300' : 'text-rose-700 dark:text-rose-300'}`}>
                  {correcao.correto ? (ehChefao ? 'Achou o bug! 🎯' : 'Mandou bem!') : ehChefao ? 'O bug escapou…' : 'Não foi dessa vez.'}
                </p>
                {!correcao.correto && (
                  <p className="text-sm">
                    <strong>Resposta esperada:</strong> {respostaCorretaTexto(atual.exercicio)}
                  </p>
                )}
                <p className="mt-1 text-sm">{atual.exercicio.explicacao}</p>
              </div>
            )}
          </div>
          {correcao ? (
            <BotaoComFoco className={correcao.correto ? 'botao-sucesso' : 'botao-perigo'} onClick={continuar}>
              {ehChefao ? 'Ver meu resultado' : 'Continuar'}
            </BotaoComFoco>
          ) : (
            <button type="button" className="botao-sucesso" disabled={!pronta} onClick={verificar}>
              Verificar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Resultado({ numero, respostas, desafios, sequencia, temPerfil }: { numero: number; respostas: boolean[]; desafios: DesafioDoDia[]; sequencia: number; temPerfil: boolean }) {
  const acertos = respostas.filter(Boolean).length;
  const achou = !!respostas.at(-1);
  const texto = textoParaCompartilhar({ numero, respostas }, URL_COMPARTILHAR);
  const [aviso, setAviso] = useState('');
  const [falta, setFalta] = useState(() => msAteOProximo());
  useEffect(() => {
    const t = setInterval(() => setFalta(msAteOProximo()), 1000);
    return () => clearInterval(t);
  }, []);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso('Resultado copiado! Cole no LinkedIn, no WhatsApp ou onde quiser.');
    } catch {
      setAviso('Não consegui copiar sozinho. Selecione o texto abaixo e copie com Ctrl+C.');
    }
  }

  async function compartilhar() {
    if (navigator.share) {
      try {
        await navigator.share({ text: texto });
        return;
      } catch {
        // A pessoa cancelou ou o navegador recusou: cai para copiar.
      }
    }
    await copiar();
  }

  return (
    <div className="grid gap-6">
      {achou && <Confete />}
      <section className="cartao grid justify-items-center gap-4 text-center" aria-labelledby="res">
        <Mascote humor={achou ? 'festa' : 'pensando'} tamanho={120} />
        <h1 id="res" className="titulo-tela">
          {achou ? 'Você achou o Bug do Dia!' : 'O bug escapou hoje'}
        </h1>
        <p className="text-4xl tracking-widest" aria-label={`Bug do Dia número ${numero}: ${acertos} de ${respostas.length} acertos`}>
          {gradeEmojis(respostas)}
        </p>
        <p className="font-bold">
          Bug do Dia #{numero} · {acertos}/{respostas.length} acertos · +{acertos * XP.acerto + XP.bugDoDia} XP
        </p>
        {sequencia > 1 && <p className="font-extrabold text-amber-700 dark:text-amber-300">🔥 {sequencia} dias seguidos</p>}
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="botao-primario" onClick={compartilhar}>
            Compartilhar resultado
          </button>
          <button type="button" className="botao-secundario" onClick={copiar}>
            Copiar texto
          </button>
          <a className="botao-secundario" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(URL_COMPARTILHAR)}`} target="_blank" rel="noopener noreferrer">
            Postar no LinkedIn
          </a>
        </div>
        <p role="status" className="ajuda min-h-5">
          {aviso}
        </p>
        <pre className="w-full max-w-md rounded-2xl break-words bg-slate-100 p-3 text-left text-sm whitespace-pre-wrap dark:bg-slate-800" aria-label="Texto para compartilhar">
          {texto}
        </pre>
        <p className="ajuda">
          Próximo bug em <strong className="font-mono text-base">{formatarContagem(falta)}</strong>
        </p>
      </section>

      {!temPerfil ? (
        <section className="cartao grid justify-items-center gap-3 border-limao-400 text-center" aria-labelledby="cta">
          <h2 id="cta" className="text-xl font-extrabold">
            Curtiu? Isso é só a Temporada 1.
          </h2>
          <p className="max-w-md">São 18 ilhas, do básico de testes até agentes de IA, com revisão espaçada, avaliação prática numa loja cheia de bugs e certificado de conclusão de trilha comunitária. Seu XP de hoje já vem junto.</p>
          <a className="botao-sucesso" href="#/">
            Começar a trilha (leva 2 minutos)
          </a>
          {primeiraLicao && (
            <a className="link" href={`#/licao/1/${primeiraLicao.id}`}>
              Ou experimente antes a primeira lição, sem cadastro
            </a>
          )}
        </section>
      ) : (
        <div className="text-center">
          <a className="botao-sucesso" href="#/">
            Voltar para a trilha
          </a>
        </div>
      )}

      <details className="cartao">
        <summary className="cursor-pointer font-extrabold">Ver as respostas de hoje</summary>
        <ol className="mt-3 grid gap-3">
          {desafios.map((d, i) => (
            <li key={d.exercicio.id} className="rounded-2xl border-2 border-slate-200 p-3 dark:border-slate-700">
              <p className="font-bold">
                {respostas[i] ? '🟩' : '🟥'} {d.exercicio.enunciado}
              </p>
              <p className="text-sm">
                <strong>Resposta:</strong> {respostaCorretaTexto(d.exercicio)}
              </p>
              <p className="ajuda text-sm">{d.exercicio.explicacao}</p>
              <p className="ajuda text-xs">Da Ilha {d.ilha}</p>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}

/** Botão que recebe o foco ao aparecer (para quem navega pelo teclado), sem usar autoFocus. */
function BotaoComFoco(props: ComponentProps<'button'>) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return <button type="button" ref={ref} {...props} />;
}
