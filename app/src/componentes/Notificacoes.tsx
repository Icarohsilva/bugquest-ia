import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { useJogo } from '../estado/loja';

export function Notificacoes() {
  const notificacoes = useJogo((s) => s.notificacoes);
  const dispensar = useJogo((s) => s.dispensarNotificacao);
  useEffect(() => {
    if (!notificacoes.length) return;
    const t = setTimeout(() => dispensar(notificacoes[0].id), 6000);
    return () => clearTimeout(t);
  }, [notificacoes, dispensar]);
  return (
    <div className="fixed right-4 bottom-4 z-40 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" role="status" aria-live="polite">
      <AnimatePresence>
        {notificacoes.slice(0, 3).map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 40 }}
            className={`cartao flex items-start gap-3 shadow-lg ${n.tipo === 'erro' ? 'border-rose-400' : 'border-limao-400'}`}
          >
            <span className="text-3xl" aria-hidden="true">
              {n.emoji ?? (n.tipo === 'erro' ? '⚠️' : '✨')}
            </span>
            <div className="flex-1">
              <p className="font-extrabold">{n.titulo}</p>
              {n.texto && <p className="ajuda">{n.texto}</p>}
            </div>
            <button type="button" className="rounded-lg px-2 font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => dispensar(n.id)} aria-label="Fechar aviso">
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
