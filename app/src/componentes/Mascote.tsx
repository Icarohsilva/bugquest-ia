/**
 * Bugo, o mascote do BugQuest.IA: um bug simpático que virou detetive de bugs.
 * Personagem original da comunidade (CC BY-SA 4.0).
 */
export type Humor = 'feliz' | 'pensando' | 'triste' | 'festa' | 'tonto';

export function Mascote({ humor = 'feliz', tamanho = 96, className = '' }: { humor?: Humor; tamanho?: number; className?: string }) {
  const boca =
    humor === 'triste' ? 'M42 70 Q50 63 58 70' : humor === 'pensando' || humor === 'tonto' ? 'M43 68 Q47 64 50 68 Q53 72 57 68' : 'M41 65 Q50 75 59 65';
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      {/* antenas */}
      <path d="M40 28 Q34 12 24 10" stroke="#1f2937" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M60 28 Q66 12 76 10" stroke="#1f2937" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="10" r="5" fill="#a3e635" />
      <circle cx="76" cy="10" r="5" fill="#a3e635" />
      {/* chapéu de detetive */}
      <path d="M26 34 Q50 14 74 34 Z" fill="#4c1d95" />
      <rect x="22" y="32" width="56" height="6" rx="3" fill="#2e1065" />
      {/* corpo */}
      <ellipse cx="50" cy="62" rx="34" ry="30" fill="#7c3aed" />
      <path d="M50 34 L50 92" stroke="#5b21b6" strokeWidth="3" />
      <circle cx="30" cy="76" r="6" fill="#a3e635" />
      <circle cx="70" cy="78" r="5" fill="#a3e635" />
      <circle cx="64" cy="88" r="3" fill="#a3e635" />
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
      <circle cx="94" cy="78" r="14" fill="#e0f2fe" fillOpacity="0.6" stroke="#1f2937" strokeWidth="5" />
      <path d="M104 88 L114 100" stroke="#1f2937" strokeWidth="7" strokeLinecap="round" />
      <path d="M80 74 Q76 70 82 66" stroke="#7c3aed" strokeWidth="6" strokeLinecap="round" fill="none" />
      {humor === 'festa' && (
        <g>
          <path d="M8 40 l6 4 M10 56 l7 -1 M100 30 l6 -5 M108 46 l7 1" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
