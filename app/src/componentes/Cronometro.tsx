import { useEffect, useState } from 'react';
import { formatarTempo, tempoDaPartida } from '../jogo/bugDoDia';

/** Tempo correndo, já com as penalidades. Não é anunciado a cada segundo para leitores de tela. */
export function Cronometro({ inicioMs, erros }: { inicioMs: number; erros: number }) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  return (
    <span role="timer" aria-live="off" aria-label="Tempo" className="font-mono text-lg font-extrabold whitespace-nowrap">
      ⏱ {formatarTempo(tempoDaPartida({ inicioMs, erros }, Math.max(agora, inicioMs)))}
    </span>
  );
}
