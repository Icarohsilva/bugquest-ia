import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';

const CORES = ['#7c3aed', '#a3e635', '#f59e0b', '#38bdf8', '#f43f5e', '#22c55e'];

export function Confete({ quantidade = 60 }: { quantidade?: number }) {
  const reduzir = useReducedMotion();
  const pecas = useMemo(
    () =>
      Array.from({ length: quantidade }, (_, i) => ({
        id: i,
        x: (i * 37) % 100,
        atraso: ((i * 13) % 20) / 40,
        duracao: 1.6 + ((i * 7) % 10) / 10,
        cor: CORES[i % CORES.length],
        giro: (i * 47) % 360,
      })),
    [quantidade],
  );
  if (reduzir) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {pecas.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-0 block h-3 w-2 rounded-sm"
          style={{ left: `${p.x}%`, backgroundColor: p.cor }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{ y: '105vh', rotate: p.giro + 360, opacity: [1, 1, 0] }}
          transition={{ duration: p.duracao, delay: p.atraso, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
}
