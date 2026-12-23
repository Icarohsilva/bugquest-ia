import { useEffect, useMemo, useRef, useState } from 'react';
import { ContextoApontar } from '../desafio/Alvo';
import { apontar } from '../desafio/apontar';
import { bugsDoSorteio, conjunto, SISTEMAS } from '../desafio/sistemas';
import { TELAS } from '../desafio/telas';
import type { BugDoSistema } from '../desafio/tipos';
import { useJogo } from '../estado/loja';
import { PENALIDADE_MS, type DesafioSorteado } from '../jogo/agenda';
import type { PartidaDoDia } from '../jogo/bugDoDia';
import { somAcerto, somErro } from '../jogo/sons';
import { BarraDeBaixo, BarraDeCima, ConfirmarDesistencia, type Aviso } from './BarrasDaPartida';
import { BotaoComFoco } from './BotaoComFoco';

type Desafio = Extract<DesafioSorteado, { formato: 'ache-os-bugs' }>;
type Passo = { tipo: 'mexendo' } | { tipo: 'apontando' } | { tipo: 'escolhendo'; nome: string; opcoes: BugDoSistema[] } | { tipo: 'desistindo' };

const PENALIDADE = `+${PENALIDADE_MS / 1000} s`;

export function AcheOsBugs({ desafio, partida, comTempo, aoTerminar }: { desafio: Desafio; partida: PartidaDoDia; comTempo: boolean; aoTerminar: (achados: number[], erros: number) => void }) {
  const sistema = SISTEMAS[desafio.sistema];
  const Tela = TELAS[desafio.sistema];
  const doDia = useMemo(() => bugsDoSorteio(sistema, desafio.bugs), [sistema, desafio.bugs]);
  const ligados = useMemo(() => conjunto(doDia), [doDia]);
  const sons = useJogo((s) => s.config.sons);
  const atualizar = useJogo((s) => s.atualizarPartidaDoDia);
  const [passo, setPasso] = useState<Passo>({ tipo: 'mexendo' });
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const terminou = useRef(false);
  const regras = useRef<HTMLElement>(null);
  const achados = new Set(partida.achados.map((n) => sistema.bugs[n].id));

  function terminar(numeros: number[]) {
    if (terminou.current) return;
    terminou.current = true;
    aoTerminar(numeros, partida.erros);
  }

  // Recarregou a página logo depois de achar o último bug.
  useEffect(() => {
    if (partida.achados.length === desafio.total) terminar(partida.achados);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (passo.tipo === 'mexendo') return;
    const cancelar = (e: KeyboardEvent) => e.key === 'Escape' && setPasso({ tipo: 'mexendo' });
    window.addEventListener('keydown', cancelar);
    return () => window.removeEventListener('keydown', cancelar);
  }, [passo.tipo]);

  function errar(texto: string) {
    atualizar({ erros: Math.min(100, partida.erros + 1) });
    setAviso({ bom: false, texto: comTempo ? `${texto} ${PENALIDADE}` : texto });
    if (sons) somErro();
    setPasso({ tipo: 'mexendo' });
  }

  function aoApontar(alvo: string, nome: string) {
    const r = apontar(sistema, doDia, achados, alvo, partida.dia);
    if (r.tipo === 'escolher') return setPasso({ tipo: 'escolhendo', nome, opcoes: r.opcoes });
    if (r.tipo === 'sem-bug') return errar(`"${nome}" segue as regras.`);
    setAviso({ bom: true, texto: `Você já achou o que havia em "${nome}".` });
    setPasso({ tipo: 'mexendo' });
  }

  function escolher(bug: BugDoSistema) {
    if (!ligados.has(bug.id)) return errar('Não é isso que acontece.');
    const numeros = [...partida.achados, sistema.bugs.indexOf(bug)];
    atualizar({ achados: numeros });
    if (sons) somAcerto();
    setAviso({ bom: true, texto: `Achou! ${bug.frase}.` });
    setPasso({ tipo: 'mexendo' });
    if (numeros.length === desafio.total) terminar(numeros);
  }

  return (
    <div className="grid gap-4 pb-64 sm:pb-52">
      <BarraDeCima partida={partida} comTempo={comTempo} total={desafio.total} oQue="bugs" emoji="🐞">
        <button type="button" className="link min-h-10" onClick={() => regras.current?.scrollIntoView()}>
          📋 Regras
        </button>
      </BarraDeCima>

      <section className="cartao grid gap-4" aria-labelledby="sistema">
        <h1 id="sistema" className="text-xl font-extrabold">
          {sistema.emoji} {sistema.titulo}
        </h1>
        <ContextoApontar.Provider value={{ ativo: passo.tipo === 'apontando', aoApontar }}>
          <Tela bugs={ligados} />
        </ContextoApontar.Provider>
      </section>

      <section ref={regras} className="cartao scroll-mt-20" aria-labelledby="regras">
        <h2 id="regras" className="font-extrabold">
          📋 Como deveria funcionar
        </h2>
        <ol className="mt-2 grid list-decimal gap-1 pl-6">
          {sistema.regras.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </section>

      <BarraDeBaixo aviso={passo.tipo === 'mexendo' ? aviso : null}>
        {passo.tipo === 'mexendo' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BotaoComFoco className="botao-perigo flex-1" onClick={() => setPasso({ tipo: 'apontando' })}>
              🐞 Achei um bug
            </BotaoComFoco>
            <button type="button" className="link min-h-10 px-2" onClick={() => setPasso({ tipo: 'desistindo' })}>
              Desistir
            </button>
          </div>
        )}
        {passo.tipo === 'apontando' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex-1 font-extrabold">👆 Toque na parte que está errada</p>
            <BotaoComFoco className="botao-secundario" onClick={() => setPasso({ tipo: 'mexendo' })}>
              Cancelar
            </BotaoComFoco>
          </div>
        )}
        {passo.tipo === 'escolhendo' && (
          <div className="grid gap-2" role="group" aria-labelledby="pergunta">
            <p id="pergunta" className="font-extrabold">
              Tem coisa aí! O que acontece em "{passo.nome}"?
            </p>
            {passo.opcoes.map((b) => (
              <button key={b.id} type="button" className="opcao" onClick={() => escolher(b)}>
                {b.frase}
              </button>
            ))}
            <BotaoComFoco className="link min-h-10" onClick={() => setPasso({ tipo: 'mexendo' })}>
              Ainda não sei
            </BotaoComFoco>
          </div>
        )}
        {passo.tipo === 'desistindo' && <ConfirmarDesistencia pergunta={`Terminar com ${achados.size} de ${desafio.total}? Os outros bugs serão revelados.`} aoTerminar={() => terminar(partida.achados)} aoContinuar={() => setPasso({ tipo: 'mexendo' })} />}
      </BarraDeBaixo>
    </div>
  );
}
