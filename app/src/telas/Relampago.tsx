import { useEffect, useState } from 'react';
import { BotaoComFoco } from '../componentes/BotaoComFoco';
import { CompartilharTexto } from '../componentes/CompartilharTexto';
import { Confete } from '../componentes/Confete';
import { Mascote } from '../componentes/Mascote';
import { TituloComFoco } from '../componentes/TituloComFoco';
import { URL_RELAMPAGO } from '../config';
import { ilhasBase } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { afirmacoesDisponiveis, DURACAO_MS, iniciarRelampago, PARTIDAS_COM_XP, PENALIDADE_RELAMPAGO_MS, responderRelampago, SEQUENCIA_DOBRO, sortearAfirmacoes, textoRelampago, type Afirmacao, type Relampago } from '../jogo/relampago';
import { somAcerto, somErro, somVitoria } from '../jogo/sons';

interface Fim {
  jogo: Relampago;
  afirmacoes: Afirmacao[];
  xp: number;
  /** Recorde antes desta partida. */
  recordeAnterior: number;
}

export function TelaRelampago() {
  const recorde = useJogo((s) => s.progresso.relampago.recorde);
  const terminar = useJogo((s) => s.terminarRelampago);
  const sons = useJogo((s) => s.config.sons);
  const [partida, setPartida] = useState<{ afirmacoes: Afirmacao[]; inicioMs: number } | null>(null);
  const [fim, setFim] = useState<Fim | null>(null);

  function comecar() {
    const inicioMs = Date.now();
    // No celular, um aviso de conquista ficaria por cima dos botões de resposta.
    const { notificacoes, dispensarNotificacao } = useJogo.getState();
    for (const n of notificacoes) dispensarNotificacao(n.id);
    setFim(null);
    setPartida({ inicioMs, afirmacoes: sortearAfirmacoes(afirmacoesDisponiveis(ilhasBase, useJogo.getState().progresso.licoes), inicioMs) });
    window.scrollTo({ top: 0 });
  }

  if (partida) {
    return (
      <Partida
        key={partida.inicioMs}
        {...partida}
        aoTerminar={(jogo) => {
          const recordeAnterior = recorde;
          const xp = terminar({ pontos: jogo.pontos, acertos: jogo.respostas.filter(Boolean).length });
          if (sons && jogo.pontos > recordeAnterior) somVitoria();
          setFim({ jogo, afirmacoes: partida.afirmacoes, xp, recordeAnterior });
          setPartida(null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  if (fim) return <Resultado {...fim} aoRepetir={comecar} />;

  return (
    <div className="grid gap-4">
      <a href="#/" className="link justify-self-start">
        ← Voltar para o início
      </a>
      <section className="cartao grid justify-items-center gap-4 text-center" aria-labelledby="titulo-relampago">
        <span className="text-7xl" aria-hidden="true">
          ⚡
        </span>
        <h1 id="titulo-relampago" className="titulo-tela">
          Modo relâmpago
        </h1>
        <p className="text-lg">{DURACAO_MS / 1000} segundos de verdadeiro ou falso. Quantos pontos você faz?</p>
        <ul className="grid max-w-md gap-2 text-left">
          <li>
            <span aria-hidden="true">✅</span> Cada acerto vale 1 ponto. Do {SEQUENCIA_DOBRO}º seguido em diante, vale 2.
          </li>
          <li>
            <span aria-hidden="true">❌</span> Cada erro tira 1 ponto e {PENALIDADE_RELAMPAGO_MS / 1000} segundos.
          </li>
          <li>
            <span aria-hidden="true">⌨️</span> No teclado: seta para a esquerda é verdadeiro, seta para a direita é falso.
          </li>
        </ul>
        {recorde > 0 && <p className="font-extrabold">🏆 Seu recorde: {recorde}</p>}
        <BotaoComFoco className="botao-sucesso" onClick={comecar}>
          Começar
        </BotaoComFoco>
        <p className="ajuda">Não gasta vidas. As {PARTIDAS_COM_XP} primeiras partidas do dia dão XP. O recorde fica só no seu navegador.</p>
      </section>
    </div>
  );
}

function Partida({ afirmacoes, inicioMs, aoTerminar }: { afirmacoes: Afirmacao[]; inicioMs: number; aoTerminar: (j: Relampago) => void }) {
  const sons = useJogo((s) => s.config.sons);
  const [jogo, setJogo] = useState(() => iniciarRelampago(inicioMs));
  const [agora, setAgora] = useState(inicioMs);
  const indice = jogo.respostas.length;
  const atual = afirmacoes[indice % afirmacoes.length].exercicio;
  const anterior = indice ? { acertou: jogo.respostas[indice - 1], era: afirmacoes[(indice - 1) % afirmacoes.length].exercicio.resposta } : null;

  useEffect(() => {
    const conferir = () => {
      const t = Date.now();
      if (t >= jogo.fimMs) {
        clearInterval(relogio);
        aoTerminar(jogo);
      } else setAgora(t);
    };
    const relogio = setInterval(conferir, 100);
    return () => clearInterval(relogio);
  }, [jogo, aoTerminar]);

  function responder(valor: boolean) {
    const t = Date.now();
    const depois = responderRelampago(jogo, valor === atual.resposta, t);
    if (depois === jogo) return;
    setJogo(depois);
    setAgora(t);
    if (sons) (depois.respostas.at(-1) ? somAcerto : somErro)();
  }

  // Setas no teclado, sem precisar levar o foco até os botões.
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      responder(e.key === 'ArrowLeft');
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  });

  const falta = Math.max(0, jogo.fimMs - agora);
  const segundos = Math.ceil(falta / 1000);
  const acabando = segundos <= 10;
  return (
    <div className="grid grid-cols-1 gap-5 pb-36">
      <div className="flex items-center gap-3">
        <a className="rounded-xl px-2 py-1 text-2xl font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800" href="#/" aria-label="Sair do modo relâmpago">
          ×
        </a>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true">
          <div className={`h-full rounded-full ${acabando ? 'bg-rose-500' : 'bg-amber-400'}`} style={{ width: `${(falta / DURACAO_MS) * 100}%` }} />
        </div>
        <span role="timer" aria-live="off" aria-label="Segundos restantes" className={`w-14 text-right font-mono text-2xl font-extrabold ${acabando ? 'text-rose-700 dark:text-rose-300' : ''}`}>
          {segundos}s
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3 font-extrabold">
        <p className="text-2xl">
          {jogo.pontos} {jogo.pontos === 1 ? 'ponto' : 'pontos'}
        </p>
        {jogo.sequencia >= 2 && (
          <p className={jogo.sequencia >= SEQUENCIA_DOBRO - 1 ? 'text-amber-700 dark:text-amber-300' : ''}>
            🔥 {jogo.sequencia} seguidos{jogo.sequencia >= SEQUENCIA_DOBRO - 1 && ' · vale 2'}
          </p>
        )}
      </div>
      <div role="status" aria-live="assertive" className="grid grid-cols-1 gap-3">
        <p className={`min-h-6 font-extrabold ${anterior?.acertou ? 'text-limao-700 dark:text-limao-300' : 'text-rose-700 dark:text-rose-300'}`}>
          {anterior && (anterior.acertou ? '✅ Certo!' : `❌ Era ${anterior.era ? 'verdadeiro' : 'falso'}: −1 ponto e −${PENALIDADE_RELAMPAGO_MS / 1000} s`)}
        </p>
        <h1 className="cartao min-h-40 border-l-8 border-l-uva-500 text-xl font-bold wrap-anywhere">{atual.afirmacao}</h1>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3">
          <BotaoComFoco className="botao-sucesso justify-center px-2 py-5" onClick={() => responder(true)}>
            <span aria-hidden="true">✓</span> Verdadeiro
          </BotaoComFoco>
          <button type="button" className="botao-perigo justify-center px-2 py-5" onClick={() => responder(false)}>
            <span aria-hidden="true">✗</span> Falso
          </button>
        </div>
      </div>
    </div>
  );
}

function Resultado({ jogo, afirmacoes, xp, recordeAnterior, aoRepetir }: Fim & { aoRepetir: () => void }) {
  const temPerfil = useJogo((s) => !!s.perfil);
  const { pontos, respostas, melhorSequencia } = jogo;
  const acertos = respostas.filter(Boolean).length;
  const erradas = afirmacoes.filter((_, i) => respostas[i] === false);
  const bateu = pontos > recordeAnterior;
  return (
    <div className="grid grid-cols-1 gap-6 pb-32">
      {bateu && <Confete />}
      <section className="cartao grid grid-cols-1 justify-items-center gap-4 text-center">
        <Mascote humor={bateu ? 'festa' : pontos ? 'feliz' : 'pensando'} tamanho={110} />
        <TituloComFoco className="titulo-tela">
          {pontos} {pontos === 1 ? 'ponto' : 'pontos'} em {DURACAO_MS / 1000} segundos
        </TituloComFoco>
        <p className="font-extrabold">{bateu ? (recordeAnterior ? `🏆 Novo recorde! O anterior era ${recordeAnterior}.` : '🏆 Seu primeiro recorde!') : `🏆 Seu recorde: ${recordeAnterior}`}</p>
        <p>
          {acertos} {acertos === 1 ? 'acerto' : 'acertos'} · {respostas.length - acertos} {respostas.length - acertos === 1 ? 'erro' : 'erros'} · melhor sequência: {melhorSequencia}
          {xp > 0 && ` · +${xp} XP`}
        </p>
        <button type="button" className="botao-sucesso" onClick={aoRepetir}>
          Jogar de novo
        </button>
        <CompartilharTexto texto={textoRelampago({ pontos, acertos, erros: respostas.length - acertos }, URL_RELAMPAGO)} url={URL_RELAMPAGO} />
      </section>

      {erradas.length > 0 && (
        <section className="cartao grid grid-cols-1 gap-3" aria-labelledby="erradas">
          <h2 id="erradas" className="text-xl font-extrabold">
            Para acertar na próxima
          </h2>
          <ul className="grid gap-3">
            {erradas.map(({ ilha, licao, exercicio }) => (
              <li key={`${ilha}:${licao}:${exercicio.id}`} className="rounded-2xl border-2 border-slate-200 p-3 wrap-anywhere dark:border-slate-700">
                <p className="font-bold">{exercicio.afirmacao}</p>
                <p className="text-sm">
                  <strong>{exercicio.resposta ? 'Verdadeiro.' : 'Falso.'}</strong> {exercicio.explicacao}
                </p>
                <p className="ajuda text-xs">Da Ilha {ilha}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {temPerfil ? (
        <a className="botao-secundario justify-self-center" href="#/">
          Voltar para a trilha
        </a>
      ) : (
        <section className="cartao grid justify-items-center gap-3 border-limao-400 text-center" aria-labelledby="cta-relampago">
          <h2 id="cta-relampago" className="text-xl font-extrabold">
            Quer aprender o que está por trás?
          </h2>
          <p className="max-w-md">São 18 ilhas gratuitas, do básico de testes até agentes de IA. Seu recorde e seu XP já vêm junto.</p>
          <a className="botao-sucesso" href="#/">
            Começar a trilha (leva 2 minutos)
          </a>
          <a className="link" href="#/bug-do-dia">
            Ou jogue o Bug do Dia, sem cadastro
          </a>
        </section>
      )}
    </div>
  );
}
