import { useEffect, useState } from 'react';
import { useJogo, xpTotal } from '../estado/loja';
import { revisoesPendentes, useConteudoLocal } from '../estado/seletores';
import { nivelPorXP } from '../jogo/niveis';
import { MAX_VIDAS, msParaProximaVida } from '../jogo/vidas';
import { caminho, type Rota } from '../rotas';
import { SeloSemInternet } from '../pwa/AvisosPwa';
import { AvisoWeb } from './AvisoWeb';
import { Mascote } from './Mascote';

const ITENS: { rota: Rota; rotulo: string; emoji: string }[] = [
  { rota: { tela: 'mapa' }, rotulo: 'Trilha', emoji: '🗺️' },
  { rota: { tela: 'bug-do-dia' }, rotulo: 'Bug do Dia', emoji: '🐞' },
  { rota: { tela: 'revisao' }, rotulo: 'Revisar', emoji: '🔁' },
  { rota: { tela: 'mentor' }, rotulo: 'Mentor', emoji: '🧭' },
  { rota: { tela: 'praca' }, rotulo: 'Praça', emoji: '🏛️' },
  { rota: { tela: 'certificados' }, rotulo: 'Certificados', emoji: '📜' },
  { rota: { tela: 'config' }, rotulo: 'Configurações', emoji: '⚙️' },
];

export function Topo({ rota }: { rota: Rota }) {
  const progresso = useJogo((s) => s.progresso);
  const xp = xpTotal(progresso);
  const nivel = nivelPorXP(xp);
  const locais = useConteudoLocal((s) => s.ilhas);
  const locaisReforco = useConteudoLocal((s) => s.reforcos);
  const pend = revisoesPendentes(progresso, locais, locaisReforco);
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const proxima = msParaProximaVida(progresso.vidas, agora);
  const tituloVidas = proxima === null ? 'Vidas cheias' : `Próxima vida em ${Math.ceil(proxima / 60000)} min`;
  return (
    <header className="sticky top-0 z-30 border-b-2 border-uva-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <a href="#conteudo" className="sr-only-focusable absolute top-2 left-2 z-50 rounded-lg bg-limao-400 px-3 py-2 font-bold text-slate-900">
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-2">
        <a href="#/" className="flex items-center gap-2 font-extrabold text-uva-700 dark:text-uva-300" aria-label="BugQuest.IA, voltar para a trilha">
          <Mascote tamanho={40} />
          <span className="text-xl">BugQuest.IA</span>
        </a>
        <AvisoWeb tipo="topo" />
        <SeloSemInternet />
        <ul className="ml-auto flex items-center gap-3 text-sm font-extrabold sm:text-base" aria-label="Seu status">
          <li title={`Ofensiva: ${progresso.ofensiva.atual} dia(s). Congelamentos: ${progresso.ofensiva.congelamentos}`}>
            <span aria-hidden="true">🔥</span> {progresso.ofensiva.atual}
            <span className="sr-only"> dias de ofensiva</span>
            {progresso.ofensiva.congelamentos > 0 && (
              <span className="ml-1 text-sky-500" aria-label={`${progresso.ofensiva.congelamentos} congelamentos`}>
                🧊{progresso.ofensiva.congelamentos}
              </span>
            )}
          </li>
          <li title={`${nivel.titulo}${nivel.proximo ? `. Faltam ${nivel.faltam} XP para ${nivel.proximo}` : ''}`}>
            <span aria-hidden="true">⭐</span> {xp}
            <span className="sr-only"> pontos de experiência, nível {nivel.titulo}</span>
          </li>
          <li title={tituloVidas} className="text-rose-600 dark:text-rose-400">
            <span aria-hidden="true">❤️</span> {progresso.vidas.quantidade}
            <span className="sr-only">
              {' '}
              de {MAX_VIDAS} vidas. {tituloVidas}
            </span>
          </li>
        </ul>
      </div>
      <nav aria-label="Navegação principal" className="mx-auto max-w-5xl overflow-x-auto px-2">
        <ul className="flex gap-1 pb-2">
          {ITENS.map((i) => {
            const ativo = i.rota.tela === rota.tela || (i.rota.tela === 'mapa' && ['ilha', 'licao', 'avaliacao'].includes(rota.tela));
            return (
              <li key={i.rotulo}>
                <a
                  href={caminho(i.rota)}
                  aria-current={ativo ? 'page' : undefined}
                  className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-sm font-bold whitespace-nowrap ${ativo ? 'bg-uva-100 text-uva-800 dark:bg-uva-900/60 dark:text-uva-100' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
                >
                  <span aria-hidden="true">{i.emoji}</span> {i.rotulo}
                  {i.rota.tela === 'revisao' && pend > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 text-xs text-white">
                      {pend}
                      <span className="sr-only"> pendentes</span>
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
