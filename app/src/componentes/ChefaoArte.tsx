import type { Chefao } from '../jogo/chefao';

export type HumorChefao = 'bravo' | 'ferido' | 'derrotado';

/** Patas e antenas usam currentColor (a cor do chefão), para aparecer também no tema escuro. */
const TOPOS: Record<Chefao['topo'], React.ReactNode> = {
  chifres: <path d="M34 36 Q18 26 20 8 Q32 16 46 28 Z M86 36 Q102 26 100 8 Q88 16 74 28 Z" fill="#f8fafc" stroke="#1f2937" strokeWidth="3" strokeLinejoin="round" />,
  antenas: (
    <g stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round">
      <path d="M46 28 Q38 14 26 12 M74 28 Q82 14 94 12" />
      <circle cx="26" cy="12" r="5" fill="#fbbf24" strokeWidth="3" />
      <circle cx="94" cy="12" r="5" fill="#fbbf24" strokeWidth="3" />
    </g>
  ),
  coroa: <path d="M38 30 L34 8 L48 18 L60 4 L72 18 L86 8 L82 30 Z" fill="#fbbf24" stroke="#1f2937" strokeWidth="3" strokeLinejoin="round" />,
  espinhos: <path d="M26 42 L22 22 L40 30 L44 10 L60 24 L76 10 L80 30 L98 22 L94 42 Z" fill="#cbd5e1" stroke="#1f2937" strokeWidth="3" strokeLinejoin="round" />,
};
const OLHOS: Record<Chefao['olhos'], [x: number, y: number, r: number][]> = {
  1: [[60, 54, 15]],
  2: [[44, 54, 11], [76, 54, 11]],
  3: [[38, 58, 9], [60, 48, 10], [82, 58, 9]],
};

/** Desenho do chefão, só decorativo. O nome e a situação ficam sempre em texto. Arte original (CC BY-SA 4.0). */
export function ChefaoArte({ chefao, humor = 'bravo', tamanho = 160, className = '' }: { chefao: Chefao; humor?: HumorChefao; tamanho?: number; className?: string }) {
  const derrotado = humor === 'derrotado';
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 120 120" className={className} style={{ color: chefao.cor }} aria-hidden="true" focusable="false">
      {/* patas */}
      <path d="M22 70 L6 60 M20 82 L4 84 M26 94 L12 106 M98 70 L114 60 M100 82 L116 84 M94 94 L108 106" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      {TOPOS[chefao.topo]}
      <ellipse cx="60" cy="70" rx="42" ry="40" fill={chefao.cor} stroke="#1f2937" strokeWidth="3" />
      <ellipse cx="60" cy="96" rx="24" ry="11" fill="#fff" fillOpacity="0.18" />
      {OLHOS[chefao.olhos].map(([x, y, r]) =>
        derrotado ? (
          <path key={x} d={`M${x - r / 2} ${y - r / 2} l${r} ${r} m0 ${-r} l${-r} ${r}`} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        ) : (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="#fff" stroke="#1f2937" strokeWidth="2" />
            <circle cx={x} cy={y + 2} r={r * 0.42} fill="#111827" />
            {/* pálpebra inclinada para o centro: cara de bravo */}
            <path d={x === 60 ? `M${x - r} ${y - r * 0.5} L${x} ${y - r * 0.1} L${x + r} ${y - r * 0.5}` : `M${x - r} ${y - r * (x < 60 ? 0.9 : 0.1)} L${x + r} ${y - r * (x < 60 ? 0.1 : 0.9)}`} stroke="#1f2937" strokeWidth="4" strokeLinecap="round" fill="none" />
          </g>
        ),
      )}
      {derrotado ? (
        <path d="M46 88 Q60 78 74 88" stroke="#111827" strokeWidth="4" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M42 78 Q60 86 78 78 Q74 94 60 94 Q46 94 42 78 Z M50 81 l3 6 l4 -5 M63 82 l4 5 l3 -6" fill="#111827" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      )}
      {humor !== 'bravo' && (
        <g>
          <rect x="82" y="78" width="20" height="8" rx="4" transform="rotate(35 92 82)" fill="#fde68a" stroke="#92400e" strokeWidth="1.5" />
          <path d="M26 66 l6 6 l-4 5 l7 6" stroke="#111827" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}
