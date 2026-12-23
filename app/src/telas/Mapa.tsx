import { motion } from 'framer-motion';
import { BugoClicavel } from '../componentes/BugoClicavel';
import { grade } from '../conteudo/repositorio';
import { useJogo, xpTotal } from '../estado/loja';
import { conteudoDaIlha, ilhaAtual, ilhaDesbloqueada, ilhasConcluidas, licoesFeitas, revisoesPendentes, useConteudoLocal } from '../estado/seletores';
import { apresentar, nomeDoDesafio } from '../desafio/apresentacao';
import { desafioDoDia, diaBrasilia, numeroDoBug } from '../jogo/agenda';
import { gradeEmojis, sequenciaBugDoDia } from '../jogo/bugDoDia';
import { CHEFOES } from '../jogo/chefao';
import { diaLocal } from '../jogo/datas';
import { diasSemEstudar } from '../jogo/mentor';
import { nivelPorXP } from '../jogo/niveis';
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
  const parado = diasSemEstudar(progresso, diaLocal());
  const pend = revisoesPendentes(progresso, locais, locaisReforco);
  const hoje = diaBrasilia();
  const desafio = desafioDoDia(hoje);
  const bugHoje = progresso.bugDoDia?.[hoje];
  const seqBug = sequenciaBugDoDia(progresso.bugDoDia ?? {}, hoje);
  const { recorde } = progresso.relampago;
  const achadosCacada = Object.keys(progresso.cacada?.achados ?? {}).length;

  return (
    <div className="grid gap-8">
      <section className="cartao flex flex-col items-center gap-4 sm:flex-row" aria-labelledby="ola">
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

      {grade.temporadas.map((t) => (
        <section key={t.numero} aria-labelledby={`temp-${t.numero}`}>
          <h2 id={`temp-${t.numero}`} className="mb-4 rounded-2xl px-4 py-3 text-lg font-extrabold text-white" style={{ backgroundColor: t.cor }}>
            Temporada {t.numero}: {t.titulo} <span className="font-semibold">· meses {t.meses}</span>
          </h2>
          <ol className="relative grid gap-6">
            {grade.ilhas
              .filter((i) => i.temporada === t.numero)
              .map((ilha, idx) => {
                const concluida = feitas.includes(ilha.numero);
                const liberada = ilhaDesbloqueada(ilha.numero, progresso);
                const conteudo = conteudoDaIlha(ilha.numero, progresso, locais);
                const licoes = licoesFeitas(progresso, conteudo);
                const deslocamento = [0, 3.5, 5, 3.5, 0, -3.5, -5, -3.5][(ilha.numero - 1) % 8];
                const estado = concluida ? 'Concluída' : !liberada ? 'Bloqueada' : !conteudo ? 'Pronta para gerar' : ilha.numero === atual ? 'Em andamento' : 'Liberada';
                return (
                  <motion.li key={ilha.numero} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }} style={{ transform: `translateX(${deslocamento}rem)` }} className="flex justify-center">
                    <a
                      href={caminho({ tela: 'ilha', ilha: ilha.numero })}
                      className={`group flex w-full max-w-md items-center gap-4 rounded-3xl border-2 border-b-8 p-4 transition hover:-translate-y-0.5 ${
                        concluida
                          ? 'border-limao-500 bg-limao-300/30'
                          : liberada
                            ? 'border-uva-400 bg-white dark:bg-slate-900'
                            : 'border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-900/50'
                      }`}
                    >
                      <span className={`flex size-16 shrink-0 items-center justify-center rounded-full text-3xl ${ilha.numero === atual && !concluida ? 'animate-pulse ring-4 ring-limao-400' : ''}`} style={{ backgroundColor: liberada ? t.cor : '#94a3b8' }} aria-hidden="true">
                        {concluida ? '✅' : liberada ? ilha.emoji : '🔒'}
                      </span>
                      <span className="flex-1">
                        <span className="block text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                          Ilha {ilha.numero} · mês {ilha.mesSugerido} · {estado}
                        </span>
                        <span className="block font-extrabold">{ilha.titulo}</span>
                        {conteudo && liberada && (
                          <span className="ajuda block">
                            {licoes}/{conteudo.licoes.length} lições
                            {progresso.chefoes[ilha.numero]?.vencidoEm ? ' · 👑 chefão derrotado' : licoes === conteudo.licoes.length ? ' · ⚔️ chefão esperando' : ''}
                          </span>
                        )}
                      </span>
                    </a>
                  </motion.li>
                );
              })}
          </ol>
        </section>
      ))}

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
