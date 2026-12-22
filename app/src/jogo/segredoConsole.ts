import { useEffect } from 'react';
import { useJogo } from '../estado/loja';

declare global {
  interface Window {
    bugquest?: { achei: () => string };
  }
}

/** Recado escondido no console do navegador (DevTools). Quem chama bugquest.achei() acha um segredo. */
export function useSegredoConsole(ativo: boolean) {
  useEffect(() => {
    if (!ativo) return;
    window.bugquest = {
      achei: () => {
        useJogo.getState().acharSegredo('segredo-console');
        return '🖥️ Achou! Conquista secreta desbloqueada. Olhar o console faz parte de testar.';
      },
    };
    console.info('%c🐞 Psst, testador(a)! Quem olha o console acha coisas. Digite bugquest.achei() e aperte Enter.', 'color:#7c3aed;font-weight:bold;font-size:14px');
    return () => {
      delete window.bugquest;
    };
  }, [ativo]);
}
