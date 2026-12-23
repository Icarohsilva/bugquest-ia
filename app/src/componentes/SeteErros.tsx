import { useEffect, useMemo, useRef, useState } from 'react';
import { alvosDe, descrever, telaComErros } from '../desafio/sete-erros/motor';
import { DesenhoDaParte, larguraDaParte } from '../desafio/sete-erros/ParteDaTela';
import { TELAS_DOS_ERROS } from '../desafio/sete-erros/telas';
import type { Parte } from '../desafio/sete-erros/tipos';
import { useJogo } from '../estado/loja';
import { PENALIDADE_MS, type DesafioSorteado } from '../jogo/agenda';
import type { PartidaDoDia } from '../jogo/bugDoDia';
import { somAcerto, somErro } from '../jogo/sons';
import { BarraDeBaixo, BarraDeCima, ConfirmarDesistencia, type Aviso } from './BarrasDaPartida';

type Desafio = Extract<DesafioSorteado, { formato: 'sete-erros' }>;

/** Duas versões da mesma tela: o combinado e como ficou. A pessoa toca no que está diferente. */
export function SeteErros({ desafio, partida, comTempo, aoTerminar }: { desafio: Desafio; partida: PartidaDoDia; comTempo: boolean; aoTerminar: (achados: number[], erros: number) => void }) {
  const tela = TELAS_DOS_ERROS[desafio.tela];
  const ficou = useMemo(() => telaComErros(tela, desafio.bugs), [tela, desafio.bugs]);
  const sons = useJogo((s) => s.config.sons);
  const atualizar = useJogo((s) => s.atualizarPartidaDoDia);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [desistindo, setDesistindo] = useState(false);
  const terminou = useRef(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const marcados = new Set(partida.achados.flatMap((n) => alvosDe(tela.diferencas[n])));

  function terminar(numeros: number[]) {
    if (terminou.current) return;
    terminou.current = true;
    aoTerminar(numeros, partida.erros);
  }

  // Quem usa teclado ou leitor de tela começa pelo que fazer.
  useEffect(() => titulo.current?.focus({ preventScroll: true }), []);

  // Recarregou a página logo depois de achar o último erro.
  useEffect(() => {
    if (partida.achados.length === desafio.total) terminar(partida.achados);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function tocar(parte: Parte) {
    setDesistindo(false);
    if (marcados.has(parte.id)) return setAviso({ bom: true, texto: 'Este você já achou.' });
    const numero = desafio.bugs.find((n) => alvosDe(tela.diferencas[n]).includes(parte.id));
    if (numero === undefined) {
      atualizar({ erros: Math.min(100, partida.erros + 1) });
      if (sons) somErro();
      return setAviso({ bom: false, texto: `"${parte.nome}" está igual ao combinado.${comTempo ? ` +${PENALIDADE_MS / 1000} s` : ''}` });
    }
    const numeros = [...partida.achados, numero];
    atualizar({ achados: numeros });
    if (sons) somAcerto();
    setAviso({ bom: true, texto: `Achou: ${parte.nome}! ${numeros.length} de ${desafio.total}.` });
    if (numeros.length === desafio.total) terminar(numeros);
  }

  return (
    <div className="grid grid-cols-1 gap-3 pb-40">
      <BarraDeCima partida={partida} comTempo={comTempo} total={desafio.total} oQue="erros" emoji="🔍" />
      <h1 ref={titulo} tabIndex={-1} className="text-center text-lg font-extrabold outline-none">
        {tela.emoji} Toque no que ficou diferente
      </h1>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <section className="min-w-0 rounded-3xl border-2 border-limao-400 bg-white px-3 py-2 dark:bg-slate-900" aria-labelledby="combinado">
          <h2 id="combinado" className="text-sm font-extrabold">
            📐 O combinado
          </h2>
          <Fileiras fileiras={tela.fileiras}>
            {(p) => (
              <span className="flex min-h-7 w-full items-center p-0.5">
                <span className="sr-only">
                  {p.nome}: {descrever(p)}.
                </span>
                <span aria-hidden="true" className="flex w-full min-w-0">
                  <DesenhoDaParte parte={p} />
                </span>
              </span>
            )}
          </Fileiras>
        </section>
        <section className="min-w-0 rounded-3xl border-2 border-rose-400 bg-white px-3 py-2 dark:bg-slate-900" aria-labelledby="ficou">
          <h2 id="ficou" className="text-sm font-extrabold">
            📱 Como ficou <span className="font-normal">(toque aqui)</span>
          </h2>
          <Fileiras fileiras={ficou}>
            {(p) => {
              const achado = marcados.has(p.id);
              return (
                <button
                  type="button"
                  data-parte={p.id}
                  className={`relative flex min-h-7 w-full cursor-pointer items-center rounded-lg p-0.5 text-left ${achado ? 'bg-limao-100 text-slate-900 outline-3 outline-limao-700' : 'hover:bg-uva-50 dark:hover:bg-slate-800'}`}
                  onClick={() => tocar(p)}
                >
                  <span className="sr-only">
                    {p.nome}: {descrever(p)}
                    {achado && ' (erro achado)'}
                  </span>
                  <span aria-hidden="true" className="flex w-full min-w-0">
                    <DesenhoDaParte parte={p} />
                  </span>
                  {achado && (
                    <span aria-hidden="true" className="absolute -top-2 -right-1 text-xs">
                      ✅
                    </span>
                  )}
                </button>
              );
            }}
          </Fileiras>
        </section>
      </div>

      <BarraDeBaixo aviso={desistindo ? null : aviso}>
        {desistindo ? (
          <ConfirmarDesistencia pergunta={`Terminar com ${partida.achados.length} de ${desafio.total}? Os outros erros serão revelados.`} aoTerminar={() => terminar(partida.achados)} aoContinuar={() => setDesistindo(false)} />
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="ajuda">
              {desafio.total} diferenças.{comTempo && ` Cada erro: +${PENALIDADE_MS / 1000} s.`}
            </p>
            <button type="button" className="link min-h-10 px-2" onClick={() => setDesistindo(true)}>
              Desistir
            </button>
          </div>
        )}
      </BarraDeBaixo>
    </div>
  );
}

function Fileiras({ fileiras, children }: { fileiras: Parte[][]; children: (p: Parte) => React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 text-sm">
      {fileiras.map((f) => (
        <div key={f[0].id} className="flex items-center gap-1.5">
          {f.map((p) => (
            <div key={p.id} className={larguraDaParte(p)}>
              {children(p)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
