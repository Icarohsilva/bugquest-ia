import type { ReactNode } from 'react';
import type { PartidaDoDia } from '../jogo/bugDoDia';
import { BotaoComFoco } from './BotaoComFoco';
import { Cronometro } from './Cronometro';

/** Barra de cima da partida: sair, tempo e quantos já achou. O `painel` abre embaixo dela e acompanha a rolagem. */
export function BarraDeCima({ partida, comTempo, total, oQue, emoji, painel, children }: { partida: PartidaDoDia; comTempo: boolean; total: number; oQue: string; emoji: string; painel?: ReactNode; children?: ReactNode }) {
  const n = partida.achados.length;
  return (
    <div className="sticky top-0 z-20 rounded-b-2xl border-2 border-t-0 border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2 p-3 sm:gap-3">
        <a className="rounded-xl px-2 text-2xl font-bold text-slate-600 dark:text-slate-300" href="#/" aria-label="Sair do Bug do Dia">
          ×
        </a>
        {comTempo && <Cronometro inicioMs={partida.inicioMs} erros={partida.erros} />}
        {children}
        <span className="font-extrabold" aria-label={`${n} de ${total} ${oQue} achados`}>
          {emoji} {n}/{total}
        </span>
      </div>
      {painel}
    </div>
  );
}

export interface Aviso {
  bom: boolean;
  texto: string;
}

/** Barra de baixo: o último aviso e os botões do momento. */
export function BarraDeBaixo({ aviso, children }: { aviso: Aviso | null; children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 max-h-[70vh] overflow-y-auto border-t-2 border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
      <div className="mx-auto grid max-w-2xl gap-2">
        <p role="status" aria-live="assertive" className={`font-extrabold ${aviso?.bom ? 'text-limao-700 dark:text-limao-300' : 'text-rose-700 dark:text-rose-300'}`}>
          {aviso ? `${aviso.bom ? '✅' : '❌'} ${aviso.texto}` : ''}
        </p>
        {children}
      </div>
    </div>
  );
}

export function ConfirmarDesistencia({ pergunta, aoTerminar, aoContinuar }: { pergunta: string; aoTerminar: () => void; aoContinuar: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="flex-1 font-extrabold">{pergunta}</p>
      <button type="button" className="botao-perigo" onClick={aoTerminar}>
        Terminar
      </button>
      <BotaoComFoco className="botao-secundario" onClick={aoContinuar}>
        Continuar
      </BotaoComFoco>
    </div>
  );
}
