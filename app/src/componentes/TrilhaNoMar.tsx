import { useEffect, useRef } from 'react';
import type { Grade } from '../schemas';
import { useJogo } from '../estado/loja';
import { conteudoDaIlha, ilhaAtual, ilhaDesbloqueada, ilhasConcluidas, licoesFeitas, useConteudoLocal } from '../estado/seletores';
import { caminho } from '../rotas';
import { IlhaArte } from './IlhaArte';
import { Mascote } from './Mascote';

const MARES: Record<number, string> = {
  1: 'from-sky-200 to-sky-400 dark:from-sky-950 dark:to-slate-900',
  2: 'from-cyan-200 to-teal-400 dark:from-cyan-950 dark:to-slate-900',
  3: 'from-emerald-200 to-cyan-400 dark:from-emerald-950 dark:to-slate-900',
  4: 'from-amber-200 via-orange-300 to-rose-300 dark:from-orange-950 dark:via-none dark:to-slate-900',
};
const naDireita = (ilha: number) => ilha % 2 === 0;
const idDaIlha = (ilha: number) => `ilha-no-mapa-${ilha}`;

/** Leva a tela e o foco até a ilha. */
export function irAteAIlha(ilha: number) {
  const el = document.getElementById(idDaIlha(ilha));
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: 'center' });
}

/** Trecho do caminho que sai desta ilha: até a próxima ou, na última da temporada, até a borda. */
function Trecho({ de, para, feito, className }: { de: number; para: number; feito: boolean; className: string }) {
  return (
    <svg className={`pointer-events-none absolute inset-x-[calc(var(--arte)/2)] w-[calc(100%-var(--arte))] overflow-visible ${className}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path
        d={`M${de} 0 C${de} 70 ${para} 30 ${para} 100`}
        fill="none"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        strokeWidth={feito ? 7 : 5}
        strokeDasharray={feito ? '14 12' : '1 13'}
        className={feito ? 'anima-tracejo-longo stroke-uva-700 dark:stroke-limao-400' : 'stroke-white dark:stroke-slate-500'}
      />
    </svg>
  );
}

/** Bugo no barco, ao lado da ilha atual. Quando uma ilha nova abre, ele navega da anterior até ela. */
function Barco({ ilha }: { ilha: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const vista = useJogo((s) => s.progresso.mapaVisto?.ilha);
  const marcar = useJogo((s) => s.marcarMapaVisto);

  useEffect(() => {
    const barco = ref.current;
    const anterior = document.getElementById(idDaIlha(ilha - 1))?.parentElement?.querySelector('[data-porto]');
    const parado = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || useJogo.getState().config.mapaParado;
    if (vista === ilha) return;
    if (vista === undefined || vista > ilha || !barco?.animate || !anterior || parado) {
      marcar({ ilha });
      return;
    }
    const a = anterior.getBoundingClientRect();
    const b = barco.getBoundingClientRect();
    const [dx, dy] = [a.left - b.left, a.top - b.top];
    // Os mesmos pontos da curva do caminho (Trecho).
    const quadros = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      const x = 3 * t * t * (1 - t) + t ** 3;
      const y = 3 * 0.7 * t * (1 - t) ** 2 + 3 * 0.3 * t * t * (1 - t) + t ** 3;
      return { transform: `translate(${dx * (1 - x)}px, ${dy * (1 - y)}px)` };
    });
    barco.style.transform = quadros[0].transform;
    let viagem: Animation | undefined;
    const olho = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        olho.disconnect();
        barco.style.transform = '';
        viagem = barco.animate(quadros, { duration: 3200, easing: 'ease-in-out' });
        viagem.onfinish = () => marcar({ ilha });
      },
      { threshold: 1 },
    );
    olho.observe(barco);
    return () => {
      olho.disconnect();
      viagem?.cancel();
      barco.style.transform = '';
    };
  }, [ilha, vista, marcar]);

  return (
    <span ref={ref} data-barco className="block" aria-hidden="true">
      <span className="anima-boia block">
        <Mascote tamanho={42} className="relative mx-auto -mb-3" />
        <svg viewBox="0 0 60 22" className="relative block w-full">
          <path d="M3 4 H57 Q52 19 42 19 H18 Q8 19 3 4 Z" fill="#b45309" stroke="#1f2937" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M8 10 H52" stroke="#fcd34d" strokeWidth="2.5" />
        </svg>
      </span>
    </span>
  );
}

export function TrilhaNoMar({ grade }: { grade: Grade }) {
  const progresso = useJogo((s) => s.progresso);
  const locais = useConteudoLocal((s) => s.ilhas);
  const feitas = ilhasConcluidas(progresso);
  const atual = ilhaAtual(progresso);
  return grade.temporadas.map((t) => {
    const ilhas = grade.ilhas.filter((i) => i.temporada === t.numero);
    return (
      <section key={t.numero} aria-labelledby={`temp-${t.numero}`}>
        <h2 id={`temp-${t.numero}`} className="rounded-t-3xl px-4 py-3 text-lg font-extrabold text-white" style={{ backgroundColor: t.cor }}>
          Temporada {t.numero}: {t.titulo} <span className="font-semibold">· meses {t.meses}</span>
        </h2>
        <div className={`relative rounded-b-3xl bg-linear-to-b px-3 py-10 sm:px-8 ${MARES[t.numero]}`}>
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-b-3xl" aria-hidden="true">
            <div className="ondas anima-ondas absolute inset-y-0 -right-32 left-0 opacity-50 dark:opacity-15" />
          </div>
          <ol className="relative mx-auto grid max-w-xl auto-rows-fr grid-cols-1 gap-y-10 [--arte:6.5rem] sm:[--arte:10rem]">
            {ilhas.map((ilha, i) => {
              const n = ilha.numero;
              const concluida = feitas.includes(n);
              const liberada = ilhaDesbloqueada(n, progresso);
              const conteudo = conteudoDaIlha(n, progresso, locais);
              const licoes = licoesFeitas(progresso, conteudo);
              const vencido = !!progresso.chefoes[n]?.vencidoEm;
              const estado = concluida ? 'Concluída' : !liberada ? 'Bloqueada' : !conteudo ? 'Pronta para gerar' : n === atual ? 'Em andamento' : 'Liberada';
              const x = naDireita(n) ? 100 : 0;
              return (
                <li key={n} className="relative flex items-center">
                  {i === 0 && n > 1 && <Trecho de={50} para={x} feito={feitas.includes(n - 1)} className="-top-10 h-[calc(50%+2.5rem+var(--arte)*0.13)]" />}
                  {i < ilhas.length - 1 ? <Trecho de={x} para={100 - x} feito={concluida} className="top-[calc(50%+var(--arte)*0.13)] h-[calc(100%+2.5rem)]" /> : n < grade.ilhas.length && <Trecho de={x} para={50} feito={concluida} className="top-[calc(50%+var(--arte)*0.13)] h-[calc(50%+2.5rem-var(--arte)*0.13)]" />}
                  <a
                    id={idDaIlha(n)}
                    href={caminho({ tela: 'ilha', ilha: n })}
                    aria-current={n === atual ? 'step' : undefined}
                    className={`group relative flex w-full min-w-0 items-center gap-2 rounded-3xl focus-visible:outline-4! focus-visible:outline-uva-800! sm:gap-4 dark:focus-visible:outline-limao-400! ${naDireita(n) ? 'flex-row-reverse' : ''}`}
                  >
                    <span className="w-(--arte) shrink-0 transition group-hover:-translate-y-1">
                      <IlhaArte ilha={n} temporada={t.numero} liberada={liberada} concluida={concluida} chefaoVencido={vencido} />
                    </span>
                    <span
                      className={`min-w-0 flex-1 rounded-2xl border-2 border-b-4 p-3 transition group-hover:-translate-y-1 ${
                        concluida ? 'border-limao-500 bg-limao-100 dark:bg-slate-900' : liberada ? 'border-uva-500 bg-white dark:bg-slate-900' : 'border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-900'
                      } ${n === atual ? 'ring-4 ring-limao-400' : ''}`}
                    >
                      <span className="block text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                        <span aria-hidden="true">{concluida ? '✅ ' : liberada ? '' : '🔒 '}</span>
                        Ilha {n} · mês {ilha.mesSugerido} · {estado}
                      </span>
                      <span className="block leading-snug font-extrabold wrap-break-word">{ilha.titulo}</span>
                      {conteudo && liberada && (
                        <span className="ajuda block">
                          {licoes}/{conteudo.licoes.length} lições
                          {vencido ? ' · 👑 chefão derrotado' : licoes === conteudo.licoes.length ? ' · ⚔️ chefão esperando' : ''}
                        </span>
                      )}
                    </span>
                  </a>
                  <span data-porto className={`pointer-events-none absolute -bottom-5 z-10 w-12 ${naDireita(n) ? '-right-1 sm:right-2' : '-left-1 sm:left-2'}`}>
                    {n === atual && <Barco ilha={n} />}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    );
  });
}
