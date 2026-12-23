import { useEffect, useState } from 'react';
import { BugoClicavel } from '../componentes/BugoClicavel';
import { EvolucaoBugo } from '../componentes/EvolucaoBugo';
import { irAteAIlha, TrilhaNoMar } from '../componentes/TrilhaNoMar';
import { grade } from '../conteudo/repositorio';
import { useJogo, xpTotal } from '../estado/loja';
import { conteudoDaIlha, ilhaAtual, ilhasConcluidas, revisoesPendentes, useConteudoLocal } from '../estado/seletores';
import { apresentar, nomeDoDesafio } from '../desafio/apresentacao';
import { desafioDoDia, diaBrasilia, numeroDoBug } from '../jogo/agenda';
import { gradeEmojis, sequenciaBugDoDia } from '../jogo/bugDoDia';
import { CHEFOES } from '../jogo/chefao';
import { diaLocal } from '../jogo/datas';
import { diasSemEstudar } from '../jogo/mentor';
import { EVOLUCOES, nivelPorXP } from '../jogo/niveis';
import { ConviteInstalar } from '../pwa/ConviteInstalar';
import { caminho } from '../rotas';

export function Mapa() {
  const perfil = useJogo((s) => s.perfil);
  const progresso = useJogo((s) => s.progresso);
  const locais = useConteudoLocal((s) => s.ilhas);
  const locaisReforco = useConteudoLocal((s) => s.reforcos);
  const feitas = ilhasConcluidas(progresso);
  const atual = ilhaAtual(progresso);
  const conteudoAtual = conteudoDaIlha(atual, progresso, locais);
  const proximaLicao = conteudoAtual?.licoes.find((l) => !progresso.licoes[`${atual}:${l.id}`]);
  const nivel = nivelPorXP(xpTotal(progresso));
  const parar = useJogo((s) => !!s.config.mapaParado);
  const mudarConfig = useJogo((s) => s.atualizarConfig);
  const marcarMapaVisto = useJogo((s) => s.marcarMapaVisto);
  const [evoluiu] = useState(() => nivel.indice > (progresso.mapaVisto?.nivel ?? 0));
  useEffect(() => {
    marcarMapaVisto({ nivel: nivel.indice });
  }, [marcarMapaVisto, nivel.indice]);
  const parado = diasSemEstudar(progresso, diaLocal());
  const pend = revisoesPendentes(progresso, locais, locaisReforco);
  const hoje = diaBrasilia();
  const desafio = desafioDoDia(hoje);
  const bugHoje = progresso.bugDoDia?.[hoje];
  const seqBug = sequenciaBugDoDia(progresso.bugDoDia ?? {}, hoje);
  const { recorde } = progresso.relampago;
  const achadosCacada = Object.keys(progresso.cacada?.achados ?? {}).length;

  return (
    <div className={`grid grid-cols-1 gap-8 ${parar ? 'mapa-parado' : ''}`}>
      <section className="cartao flex flex-col items-center gap-4 sm:flex-row sm:flex-wrap" aria-labelledby="ola">
        <BugoClicavel />
        <div className="flex-1 text-center sm:text-left">
          <h1 id="ola" className="titulo-tela">
            Olá, {perfil?.apelido}!
          </h1>
          <p className="ajuda">
            Nível: <strong>{nivel.titulo}</strong>
            {nivel.proximo && ` · faltam ${nivel.faltam} XP para ${nivel.proximo}`}
          </p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-label="Progresso até o próximo nível" aria-valuenow={Math.round(nivel.progresso * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-amber-400" style={{ width: `${nivel.progresso * 100}%` }} />
          </div>
        </div>
        <div className="grid gap-2">
          {parado !== null && parado >= 14 ? (
            <a className="botao-sucesso" href="#/reaquecimento">
              Lição de reaquecimento
            </a>
          ) : proximaLicao ? (
            <a className="botao-sucesso" href={caminho({ tela: 'licao', ilha: atual, licao: proximaLicao.id })}>
              {Object.keys(progresso.licoes).length ? 'Continuar' : 'Começar'}: {proximaLicao.titulo}
            </a>
          ) : (
            <>
              {conteudoAtual && !progresso.chefoes[atual]?.vencidoEm && (
                <a className="botao-perigo text-center" href={caminho({ tela: 'chefao', ilha: atual })}>
                  ⚔️ Enfrentar {CHEFOES[atual].nome}
                </a>
              )}
              <a className="botao-sucesso" href={caminho({ tela: 'ilha', ilha: atual })}>
                Ir para a Ilha {atual}
              </a>
            </>
          )}
          {pend > 0 && (
            <a className="botao-secundario" href="#/revisao">
              Revisar {pend} erro(s)
            </a>
          )}
        </div>
        {evoluiu && (
          <p className="w-full rounded-2xl bg-limao-300/40 p-3 text-center font-extrabold">
            🎉 O Bugo evoluiu! Agora ele tem {EVOLUCOES[nivel.indice]}.
          </p>
        )}
        <EvolucaoBugo nivel={nivel.indice} />
      </section>

      <a
        href="#/bug-do-dia"
        className={`flex items-center gap-4 rounded-3xl border-2 border-b-8 p-4 transition hover:-translate-y-0.5 ${bugHoje ? 'border-limao-500 bg-limao-300/30' : 'border-rose-400 bg-rose-50 dark:bg-rose-950/40'}`}
      >
        <span className={`flex size-14 shrink-0 items-center justify-center rounded-full bg-rose-500 text-3xl ${bugHoje ? '' : 'animate-bounce'}`} aria-hidden="true">
          🐞
        </span>
        <span className="flex-1">
          <span className="block text-xs font-extrabold tracking-wide text-rose-700 uppercase dark:text-rose-300">Desafio diário{seqBug > 0 && ` · 🔥 ${seqBug} dia(s)`}</span>
          <span className="block text-lg font-extrabold">Bug do Dia #{numeroDoBug(hoje)}</span>
          <span className="ajuda block">{bugHoje ? `Feito hoje: ${gradeEmojis(bugHoje.respostas)} · ver e compartilhar` : `${nomeDoDesafio(desafio)} ${apresentar(desafio).emoji}`}</span>
        </span>
      </a>

      <a href="#/relampago" className="flex items-center gap-4 rounded-3xl border-2 border-b-8 border-amber-400 bg-amber-50 p-4 transition hover:-translate-y-0.5 dark:bg-amber-950/40">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-amber-400 text-3xl" aria-hidden="true">
          ⚡
        </span>
        <span className="flex-1">
          <span className="block text-xs font-extrabold tracking-wide text-amber-800 uppercase dark:text-amber-300">60 segundos</span>
          <span className="block text-lg font-extrabold">Modo relâmpago</span>
          <span className="ajuda block">{recorde > 0 ? `Seu recorde: ${recorde} · dá para passar?` : 'Verdadeiro ou falso contra o relógio, com duelo por link'}</span>
        </span>
      </a>

      <a href="#/cacada" className="flex items-center gap-4 rounded-3xl border-2 border-b-8 border-uva-300 bg-uva-50 p-4 transition hover:-translate-y-0.5 dark:bg-violet-950/40">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-uva-600 text-3xl" aria-hidden="true">
          🪲
        </span>
        <span className="flex-1">
          <span className="block text-xs font-extrabold tracking-wide text-uva-700 uppercase dark:text-uva-300">Desafio da Loja Bugada</span>
          <span className="block text-lg font-extrabold">Caçada na Loja Bugada</span>
          <span className="ajuda block">{achadosCacada > 0 ? `${achadosCacada} bug(s) achado(s) · continue caçando` : 'Ache os defeitos escondidos numa loja de verdade'}</span>
        </span>
      </a>

      <ConviteInstalar lugar="mapa" />

      <div className="flex flex-wrap justify-between gap-x-6 gap-y-2">
        <button type="button" className="link min-h-10" onClick={() => irAteAIlha(atual)}>
          📍 Ver onde estou no mapa
        </button>
        <button type="button" className="link min-h-10" onClick={() => mudarConfig({ mapaParado: !parar })}>
          {parar ? '▶️ Ligar as animações' : '⏸️ Pausar as animações'}
        </button>
      </div>

      <TrilhaNoMar grade={grade} />

      <section className="cartao text-center" aria-labelledby="final">
        <h2 id="final" className="text-lg font-extrabold">
          🏆 Projeto de conclusão: {grade.projetoFinal.titulo}
        </h2>
        <p className="ajuda">{grade.projetoFinal.descricao}</p>
        <p className="ajuda mt-2">{feitas.length === 18 ? 'Liberado! Veja os entregáveis no README.' : `Libera depois das 18 ilhas (${feitas.length}/18).`}</p>
      </section>
    </div>
  );
}
