import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useJogo } from '../estado/loja';
import { ExercicioView, NOME_TIPO, respostaCorretaTexto, respostaPronta } from '../exercicios/Exercicio';
import { gradeEmojis, type DesafioDoDia, type PartidaDoDia } from '../jogo/bugDoDia';
import { corrigir, type Correcao, type Resposta } from '../jogo/corrigir';
import { somAcerto, somErro } from '../jogo/sons';
import { BotaoComFoco } from './BotaoComFoco';
import { Cronometro } from './Cronometro';

/** Dia de perguntas: 5 desafios das lições, sendo o último o bug do dia. */
export function PerguntasDoDia({ desafios, partida, comTempo, aoTerminar }: { desafios: DesafioDoDia[]; partida: PartidaDoDia; comTempo: boolean; aoTerminar: (respostas: boolean[]) => void }) {
  const sons = useJogo((s) => s.config.sons);
  const atualizar = useJogo((s) => s.atualizarPartidaDoDia);
  const { respostas } = partida;
  const [indice, setIndice] = useState(respostas.length);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [correcao, setCorrecao] = useState<Correcao | null>(null);

  // Recarregou a página depois da última resposta: só falta ver o resultado.
  if (indice >= desafios.length) {
    return (
      <div className="cartao grid justify-items-center gap-4 text-center">
        <h1 className="titulo-tela">Você respondeu tudo!</h1>
        <BotaoComFoco className="botao-sucesso" onClick={() => aoTerminar(respostas)}>
          Ver meu resultado
        </BotaoComFoco>
      </div>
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
    atualizar({ respostas: [...respostas, c.correto] });
    if (sons) (c.correto ? somAcerto : somErro)();
  }

  function continuar() {
    if (ehChefao) {
      aoTerminar(respostas);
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
        {comTempo && <Cronometro inicioMs={partida.inicioMs} erros={partida.erros} />}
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
