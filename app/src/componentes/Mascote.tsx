import { useJogo, xpTotal } from '../estado/loja';
import { nivelPorXP } from '../jogo/niveis';

/**
 * Bugo, o mascote do BugQuest.IA: um bug simpático que virou detetive de bugs.
 * Personagem original da comunidade (CC BY-SA 4.0).
 */
export type Humor = 'feliz' | 'pensando' | 'triste' | 'festa' | 'tonto';

export function Mascote({ humor = 'feliz', tamanho = 96, className = '', nivel }: { humor?: Humor; tamanho?: number; className?: string; nivel?: number }) {
  const doAluno = useJogo((s) => nivelPorXP(xpTotal(s.progresso)).indice);
  /** Fase da evolução: um acessório a mais por nível (veja EVOLUCOES). */
  const fase = nivel ?? doAluno;
  const boca =
    humor === 'triste' ? 'M42 70 Q50 63 58 70' : humor === 'pensando' || humor === 'tonto' ? 'M43 68 Q47 64 50 68 Q53 72 57 68' : 'M41 65 Q50 75 59 65';
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      {fase >= 3 && <path d="M26 44 Q4 78 12 106 Q31 98 50 106 Q69 98 88 106 Q94 78 74 44 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" strokeLinejoin="round" />}
      {fase >= 2 && <path d="M24 56 Q-6 26 1 52 Q4 66 24 68 Z M76 56 Q106 26 99 52 Q96 66 76 68 Z" fill="#bae6fd" stroke="#0369a1" strokeWidth="2" strokeLinejoin="round" />}
      {/* antenas */}
      <path d="M40 28 Q34 12 24 10" stroke="#1f2937" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M60 28 Q66 12 76 10" stroke="#1f2937" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="10" r="5" fill="#a3e635" />
      <circle cx="76" cy="10" r="5" fill="#a3e635" />
      {/* chapéu de detetive */}
      <path d="M26 34 Q50 14 74 34 Z" fill="#4c1d95" />
      <rect x="22" y="32" width="56" height="6" rx="3" fill="#2e1065" />
      {fase >= 5 && <path d="M33 26 L30 7 L41 15 L50 2 L59 15 L70 7 L67 26 Z" fill="#fbbf24" stroke="#92400e" strokeWidth="2" strokeLinejoin="round" />}
      {/* corpo */}
      <ellipse cx="50" cy="62" rx="34" ry="30" fill="#7c3aed" />
      <path d="M50 34 L50 92" stroke="#5b21b6" strokeWidth="3" />
      <circle cx="30" cy="76" r="6" fill="#a3e635" />
      <circle cx="70" cy="78" r="5" fill="#a3e635" />
      <circle cx="64" cy="88" r="3" fill="#a3e635" />
      {fase >= 1 && (
        <g>
          <rect x="41" y="77" width="18" height="12" rx="2" fill="#fff" stroke="#1f2937" strokeWidth="1.5" />
          <path d="M41 80 V79 a2 2 0 0 1 2 -2 H57 a2 2 0 0 1 2 2 V80 Z" fill="#84cc16" />
          <path d="M45 84.500 H55" stroke="#1f2937" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {fase >= 4 && (
        <g>
          <path d="M25 66 L29 75 L33 66 Z" fill="#2563eb" />
          <circle cx="29" cy="78" r="6.5" fill="#fbbf24" stroke="#92400e" strokeWidth="2" />
        </g>
      )}
      {/* rosto */}
      <circle cx="40" cy="52" r="9" fill="#fff" />
      <circle cx="60" cy="52" r="9" fill="#fff" />
      {humor === 'tonto' ? (
        <g stroke="#111827" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M40 52 m0 0 a2 2 0 1 1 2 2 a4 4 0 1 1 -4 -4 a6 6 0 1 1 6 6" />
          <path d="M60 52 m0 0 a2 2 0 1 1 2 2 a4 4 0 1 1 -4 -4 a6 6 0 1 1 6 6" />
        </g>
      ) : (
        <>
          <circle cx={humor === 'pensando' ? 43 : 41} cy={humor === 'pensando' ? 49 : 53} r="4" fill="#111827" />
          <circle cx={humor === 'pensando' ? 63 : 61} cy={humor === 'pensando' ? 49 : 53} r="4" fill="#111827" />
        </>
      )}
      <path d={boca} stroke="#111827" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {humor === 'triste' && <path d="M66 60 q3 6 0 8 q-3 -2 0 -8" fill="#38bdf8" />}
      {/* lupa */}
      <circle cx="94" cy="78" r="14" fill="#e0f2fe" fillOpacity="0.6" stroke={fase >= 5 ? '#d97706' : '#1f2937'} strokeWidth="5" />
      <path d="M104 88 L114 100" stroke={fase >= 5 ? '#d97706' : '#1f2937'} strokeWidth="7" strokeLinecap="round" />
      <path d="M80 74 Q76 70 82 66" stroke="#7c3aed" strokeWidth="6" strokeLinecap="round" fill="none" />
      {humor === 'festa' && (
        <g>
          <path d="M8 40 l6 4 M10 56 l7 -1 M100 30 l6 -5 M108 46 l7 1" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
