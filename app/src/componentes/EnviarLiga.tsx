import { useEffect } from 'react';
import { useJogo } from '../estado/loja';
import { enviarXpDaSemana } from '../jogo/ligasOnline';

/** Mantém a liga em dia enquanto a pessoa joga. Sem participar, não faz nada; se falhar, tenta no próximo XP. */
export function EnviarLiga() {
  const liga = useJogo((s) => s.progresso.liga);
  const xp = useJogo((s) => s.progresso.xp);
  useEffect(() => {
    if (!liga) return;
    const enviar = () => void enviarXpDaSemana().catch(() => {});
    // Junta os XP seguidos de uma lição num pedido só.
    const t = setTimeout(enviar, 4000);
    window.addEventListener('online', enviar);
    return () => {
      clearTimeout(t);
      window.removeEventListener('online', enviar);
    };
  }, [liga, xp]);
  return null;
}
