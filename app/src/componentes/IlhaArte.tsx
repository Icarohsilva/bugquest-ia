import type { ReactNode } from 'react';

/** Cores do chão de cada temporada: [areia, relevo, relevo claro]. */
const CHAO: Record<number, [string, string, string]> = {
  1: ['#fde68a', '#4ade80', '#86efac'],
  2: ['#fcd9b0', '#2dd4bf', '#99f6e4'],
  3: ['#fef3c7', '#22c55e', '#a7f3d0'],
  4: ['#fed7aa', '#a78bfa', '#ddd6fe'],
};
const T = '#1f2937';

const Palmeira = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0 Q-3 -14 2 -26" stroke="#92400e" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path className="anima-balanco" d="M2 -26 Q-10 -34 -16 -24 M2 -26 Q14 -34 19 -23 M2 -26 Q-6 -38 -11 -37 M2 -26 Q9 -39 14 -36" stroke="#15803d" strokeWidth="5" fill="none" strokeLinecap="round" />
  </g>
);

/** Um cenário por ilha, na ordem da grade. O chão fica perto de y = 84. */
const CENARIOS: Record<number, ReactNode> = {
  // Fundamentos: o farol que orienta a trilha.
  1: (
    <>
      <path className="anima-pisca" d="M84 34 L140 18 L140 50 Z" fill="#fef08a" fillOpacity="0.7" />
      <path d="M70 84 L75 40 H89 L94 84 Z" fill="#fff" stroke={T} strokeWidth="2.5" />
      <path d="M73 62 H91 L92 72 H72 Z" fill="#ef4444" />
      <rect x="74" y="28" width="16" height="13" rx="2" fill="#fde047" stroke={T} strokeWidth="2.5" />
      <path d="M71 28 L82 17 L93 28 Z" fill="#ef4444" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <Palmeira x={46} y={84} />
    </>
  ),
  // IA generativa: um robô curioso.
  2: (
    <>
      <path d="M80 34 V24" stroke={T} strokeWidth="3" />
      <circle className="anima-pisca" cx="80" cy="21" r="5" fill="#f43f5e" />
      <rect x="60" y="34" width="40" height="28" rx="8" fill="#e2e8f0" stroke={T} strokeWidth="2.5" />
      <circle cx="71" cy="47" r="4.5" fill="#22d3ee" stroke={T} strokeWidth="1.5" />
      <circle cx="89" cy="47" r="4.5" fill="#22d3ee" stroke={T} strokeWidth="1.5" />
      <path d="M73 56 H87" stroke={T} strokeWidth="2.5" strokeLinecap="round" />
      <rect x="65" y="63" width="30" height="21" rx="5" fill="#94a3b8" stroke={T} strokeWidth="2.5" />
      <path d="M65 68 L53 76 M95 68 L107 60" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
      <Palmeira x={122} y={84} />
    </>
  ),
  // Requisitos e design: esquadro, régua e lápis.
  3: (
    <>
      <path d="M50 84 V36 L98 84 Z M61 73 V60 L74 73 Z" fill="#fbbf24" fillRule="evenodd" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <g className="anima-balanco">
        <path d="M106 80 V38 L112 26 L118 38 V80 Z" fill="#60a5fa" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M106 38 H118 L112 26 Z" fill="#fde68a" stroke={T} strokeWidth="2" strokeLinejoin="round" />
        <rect x="106" y="74" width="12" height="9" rx="2" fill="#f472b6" stroke={T} strokeWidth="2" />
      </g>
    </>
  ),
  // Testes exploratórios: acampamento de exploração.
  4: (
    <>
      <path d="M46 84 L70 44 L94 84 Z" fill="#fb923c" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M62 84 L70 60 L78 84 Z" fill="#7c2d12" />
      <path d="M100 85 L116 80 M100 80 L116 85" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
      <path className="anima-pisca" d="M108 80 Q98 70 108 58 Q118 70 108 80" fill="#facc15" stroke="#ea580c" strokeWidth="2.5" />
      <Palmeira x={36} y={82} />
      <Palmeira x={128} y={80} />
    </>
  ),
  // Defeitos: jardim de cogumelos com uma joaninha passeando.
  5: (
    <>
      <path d="M58 84 V66 H70 V84 Z M94 84 V70 H103 V84 Z" fill="#fef3c7" stroke={T} strokeWidth="2.5" />
      <path d="M44 67 Q64 34 84 67 Z" fill="#ef4444" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M85 71 Q98 50 112 71 Z" fill="#a855f7" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="58" cy="60" r="3.5" fill="#fff" />
      <circle cx="69" cy="57" r="4" fill="#fff" />
      <circle cx="98" cy="66" r="2.5" fill="#fff" />
      <g className="anima-passeio">
        <ellipse cx="78" cy="88" rx="9" ry="6.5" fill="#dc2626" stroke={T} strokeWidth="2" />
        <circle cx="69" cy="88" r="3.5" fill={T} />
        <path d="M78 82 V94" stroke={T} strokeWidth="1.5" />
        <circle cx="75" cy="87" r="1.4" fill={T} />
        <circle cx="82" cy="89" r="1.4" fill={T} />
      </g>
    </>
  ),
  // Automação e CI: a fábrica que não para.
  6: (
    <>
      <circle className="anima-fumaca" cx="104" cy="32" r="6" fill="#f1f5f9" />
      <circle className="anima-fumaca [animation-delay:-1.6s]" cx="104" cy="32" r="5" fill="#e2e8f0" />
      <rect x="98" y="38" width="12" height="46" fill="#b45309" stroke={T} strokeWidth="2.5" />
      <path d="M44 84 V58 L62 46 V58 L80 46 V58 L98 46 V84 Z" fill="#cbd5e1" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <g className="anima-gira">
        <circle cx="71" cy="71" r="8" fill="none" stroke="#0e7490" strokeWidth="5" />
        <path d="M71 58 V63 M71 79 V84 M58 71 H63 M79 71 H84 M62 62 L65 65 M77 77 L80 80 M80 62 L77 65 M65 77 L62 80" stroke="#0e7490" strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  ),
  // Unidade, integração e componentes: blocos que se encaixam.
  7: (
    <>
      <rect x="50" y="62" width="28" height="22" rx="3" fill="#f43f5e" stroke={T} strokeWidth="2.5" />
      <rect x="80" y="62" width="28" height="22" rx="3" fill="#3b82f6" stroke={T} strokeWidth="2.5" />
      <path d="M57 62 v-5 h6 v5 M66 62 v-5 h6 v5 M87 62 v-5 h6 v5 M96 62 v-5 h6 v5" fill="#fff" stroke={T} strokeWidth="2" />
      <g className="anima-boia">
        <rect x="65" y="30" width="28" height="20" rx="3" fill="#facc15" stroke={T} strokeWidth="2.5" />
        <path d="M71 30 v-5 h6 v5 M81 30 v-5 h6 v5" fill="#fff" stroke={T} strokeWidth="2" />
      </g>
    </>
  ),
  // Automação Web: um telão com navegador.
  8: (
    <>
      <path d="M62 84 V70 M98 84 V70" stroke="#78350f" strokeWidth="5" />
      <rect x="46" y="28" width="68" height="44" rx="5" fill="#fff" stroke={T} strokeWidth="2.5" />
      <path d="M46 40 V33 a5 5 0 0 1 5 -5 H109 a5 5 0 0 1 5 5 V40 Z" fill="#0e7490" stroke={T} strokeWidth="2.5" />
      <circle cx="54" cy="34" r="2" fill="#f87171" />
      <circle cx="61" cy="34" r="2" fill="#fde047" />
      <circle cx="68" cy="34" r="2" fill="#86efac" />
      <path d="M54 49 H84 M54 57 H76" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <path className="anima-passeio" d="M92 50 L92 65 L96 61 L100 67 L103 65 L99 60 L104 59 Z" fill={T} stroke="#fff" strokeWidth="1.5" />
    </>
  ),
  // API REST: duas torres trocando mensagens.
  9: (
    <>
      <path d="M52 42 Q80 62 108 42" stroke={T} strokeWidth="2.5" fill="none" strokeDasharray="5 5" className="anima-tracejo" />
      <path d="M42 84 L48 44 H56 L62 84 Z M98 84 L104 44 H112 L118 84 Z" fill="#fb7185" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M45 66 H59 M101 66 H115" stroke="#fff" strokeWidth="5" />
      <circle className="anima-pisca" cx="52" cy="38" r="6" fill="#fde047" stroke={T} strokeWidth="2" />
      <circle className="anima-pisca [animation-delay:-1s]" cx="108" cy="38" r="6" fill="#4ade80" stroke={T} strokeWidth="2" />
    </>
  ),
  // Banco de dados: silos de dados.
  10: (
    <>
      {[70, 54, 38].map((y, i) => (
        <g key={y}>
          <path d={`M54 ${y} V${y + 13} a26 7 0 0 0 52 0 V${y}`} fill={['#0f766e', '#0d9488', '#14b8a6'][i]} stroke={T} strokeWidth="2.5" />
          <ellipse cx="80" cy={y} rx="26" ry="7" fill="#99f6e4" stroke={T} strokeWidth="2.5" />
          <circle className={`anima-pisca ${['', '[animation-delay:-.7s]', '[animation-delay:-1.4s]'][i]}`} cx="96" cy={y + 12} r="2.5" fill="#fde047" />
        </g>
      ))}
      <Palmeira x={126} y={82} />
    </>
  ),
  // Mobile: o celular gigante.
  11: (
    <>
      <rect x="62" y="22" width="36" height="63" rx="7" fill={T} />
      <rect x="66" y="29" width="28" height="47" rx="2" fill="#7dd3fc" />
      <path d="M66 76 V64 L76 54 L84 62 L94 50 V76 Z" fill="#4ade80" />
      <circle cx="80" cy="80.5" r="2" fill="#fff" />
      <g className="anima-boia">
        <path d="M96 24 h28 a5 5 0 0 1 5 5 v11 a5 5 0 0 1 -5 5 h-18 l-8 7 v-7 a5 5 0 0 1 -5 -5 v-11 a5 5 0 0 1 3 -5" fill="#fff" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M104 35 l5 5 l10 -10" stroke="#16a34a" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Palmeira x={42} y={84} />
    </>
  ),
  // Acessibilidade: rampa para todo mundo chegar.
  12: (
    <>
      <path d="M36 86 L92 62 H122 V86 Z" fill="#e2e8f0" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M44 76 L92 55 H120 M60 69 V74 M76 62 V68 M92 55 V62 M118 55 V62" stroke="#2563eb" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M106 55 V44" stroke={T} strokeWidth="3" />
      <rect x="91" y="16" width="30" height="30" rx="5" fill="#2563eb" stroke={T} strokeWidth="2.5" />
      <circle cx="104" cy="22.5" r="2.8" fill="#fff" />
      <path d="M104 26 V34 H111 L114 41 M104 29.5 H110" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M101 31 a6 6 0 1 0 8 8" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle className="anima-pisca" cx="50" cy="40" r="8" fill="#fde047" stroke={T} strokeWidth="2" />
    </>
  ),
  // Servidores MCP: uma central com ferramentas plugadas.
  13: (
    <>
      <path className="anima-tracejo" d="M80 58 L48 40 M80 58 L112 40 M80 58 L44 74 M80 58 L116 74" stroke={T} strokeWidth="3" strokeDasharray="5 5" />
      <rect x="64" y="44" width="32" height="40" rx="6" fill="#15803d" stroke={T} strokeWidth="2.5" />
      <path d="M71 54 H89 M71 63 H89" stroke="#bbf7d0" strokeWidth="4" strokeLinecap="round" />
      <circle className="anima-pisca" cx="80" cy="74" r="3.5" fill="#fde047" />
      <circle cx="46" cy="38" r="9" fill="#38bdf8" stroke={T} strokeWidth="2.5" />
      <circle cx="42" cy="76" r="8" fill="#f472b6" stroke={T} strokeWidth="2.5" />
      <circle cx="118" cy="76" r="8" fill="#a78bfa" stroke={T} strokeWidth="2.5" />
      <g className="anima-balanco">
        <path d="M112 46 L122 28" stroke="#64748b" strokeWidth="7" strokeLinecap="round" />
        <path d="M118 22 a8 8 0 1 0 11 5 l-6 3 l-4 -3 Z" fill="#94a3b8" stroke={T} strokeWidth="2" strokeLinejoin="round" />
      </g>
    </>
  ),
  // Aplicações com IA: a árvore que pensa.
  14: (
    <>
      <path d="M74 84 Q79 68 76 56 H86 Q83 68 90 84 Z" fill="#92400e" stroke={T} strokeWidth="2.5" />
      <path d="M80 60 Q56 64 54 48 Q46 34 62 30 Q68 18 81 24 Q95 17 101 31 Q116 36 107 49 Q104 64 80 60 Z" fill="#f9a8d4" stroke={T} strokeWidth="2.5" />
      <path d="M81 25 V59 M66 34 Q75 36 68 44 M97 35 Q87 39 95 46 M63 51 Q70 47 74 53 M101 53 Q93 48 88 54" stroke="#db2777" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle className="anima-pisca" cx="46" cy="28" r="4" fill="#fde047" />
      <circle className="anima-pisca [animation-delay:-.8s]" cx="118" cy="24" r="4" fill="#fde047" />
      <circle className="anima-pisca [animation-delay:-1.5s]" cx="122" cy="58" r="3" fill="#fde047" />
    </>
  ),
  // Performance: foguete na plataforma.
  15: (
    <>
      <path d="M52 84 V34 M46 84 V34 M46 44 L52 52 M46 58 L52 66 M52 40 H66" stroke="#64748b" strokeWidth="3" />
      <path className="anima-pisca" d="M73 72 Q82 98 91 72 Z" fill="#fb923c" stroke="#facc15" strokeWidth="3" />
      <g className="anima-boia">
        <path d="M68 58 L58 74 H70 M96 58 L106 74 H94" fill="#ef4444" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M68 74 V40 Q70 20 82 12 Q94 20 96 40 V74 Z" fill="#fff" stroke={T} strokeWidth="2.5" />
        <circle cx="82" cy="42" r="7" fill="#38bdf8" stroke={T} strokeWidth="2.5" />
        <path d="M70 62 H94" stroke="#ef4444" strokeWidth="5" />
      </g>
    </>
  ),
  // Segurança: o castelo com escudo.
  16: (
    <>
      <path d="M44 84 V46 h7 v6 h6 v-6 h7 v14 H96 V46 h7 v6 h6 v-6 h7 V84 Z" fill="#94a3b8" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M80 60 V22" stroke={T} strokeWidth="3" />
      <path className="anima-balanco" d="M80 22 L100 29 L80 36 Z" fill="#7c3aed" stroke={T} strokeWidth="2" strokeLinejoin="round" />
      <path d="M80 54 Q88 59 95 58 Q96 76 80 84 Q64 76 65 58 Q72 59 80 54 Z" fill="#facc15" stroke={T} strokeWidth="2.5" />
      <path d="M73 69 l5 5 l10 -10" stroke={T} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // Dados de teste: o laboratório.
  17: (
    <>
      <circle className="anima-fumaca" cx="74" cy="26" r="5" fill="#c084fc" />
      <circle className="anima-fumaca [animation-delay:-1.6s]" cx="79" cy="26" r="4" fill="#e879f9" />
      <path d="M69 32 H85 M72 32 V50 L54 80 Q53 84 58 84 H96 Q101 84 100 80 L82 50 V32" fill="#fff" fillOpacity="0.85" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M63 66 H91 L99 80 Q100 83 96 83 H58 Q54 83 55 80 Z" fill="#a855f7" />
      <circle cx="72" cy="74" r="3" fill="#f5d0fe" />
      <circle cx="84" cy="77" r="2.4" fill="#f5d0fe" />
      <path d="M108 50 V78 a6 6 0 0 0 12 0 V50 M105 50 H123" fill="#fff" fillOpacity="0.85" stroke={T} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M109.500 64 V78 a4.500 4.500 0 0 0 9 0 V64 Z" fill="#4ade80" />
    </>
  ),
  // Gestão: a cidade dos indicadores com o troféu.
  18: (
    <>
      <path d="M42 84 V66 H56 V84 Z" fill="#fb923c" stroke={T} strokeWidth="2.5" />
      <path d="M58 84 V54 H72 V84 Z" fill="#f43f5e" stroke={T} strokeWidth="2.5" />
      <path d="M74 84 V42 H88 V84 Z" fill="#8b5cf6" stroke={T} strokeWidth="2.5" />
      <path d="M44 56 L62 43 L80 31 L98 22" stroke="#16a34a" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="7 6" className="anima-tracejo" />
      <path d="M103 84 H121 V78 H103 Z M110 78 V68 H114 V78 Z" fill="#b45309" stroke={T} strokeWidth="2" />
      <path d="M102 46 H122 Q122 68 112 69 Q102 68 102 46 Z M102 50 H96 Q96 60 104 61 M122 50 H128 Q128 60 120 61" fill="#facc15" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />
    </>
  ),
};

/** Desenho de uma ilha, só decorativo: o número, o título e a situação ficam sempre em texto. Arte original (CC BY-SA 4.0). */
export function IlhaArte({ ilha, temporada, liberada, concluida, chefaoVencido }: { ilha: number; temporada: number; liberada: boolean; concluida: boolean; chefaoVencido: boolean }) {
  const [areia, relevo, claro] = CHAO[temporada];
  return (
    <svg viewBox="0 0 160 130" className="w-full overflow-visible" aria-hidden="true" focusable="false">
      <ellipse className="anima-espuma" cx="80" cy="100" rx="74" ry="24" fill="#fff" fillOpacity="0.45" />
      {/* Ilha bloqueada: parada e sem cor, com névoa por cima. */}
      <g className={liberada ? '' : 'mapa-parado opacity-75 grayscale-75'}>
        <path d="M10 98 Q14 80 44 80 H116 Q146 80 150 98 Q142 118 80 119 Q18 118 10 98 Z" fill={areia} stroke={T} strokeOpacity="0.35" strokeWidth="2" />
        <path d="M24 92 Q28 74 58 77 Q84 70 108 77 Q134 75 137 92 Q124 105 80 105 Q36 105 24 92 Z" fill={relevo} />
        <path d="M36 88 Q42 79 62 81 Q86 76 104 81 Q90 85 70 86 Q50 87 36 88 Z" fill={claro} />
        {CENARIOS[ilha]}
      </g>
      {!liberada && (
        <g fill="#f8fafc" className="dark:opacity-60">
          <path className="anima-nevoa" d="M14 66 a11 11 0 0 1 20 -7 a14 14 0 0 1 26 1 a10 10 0 0 1 9 16 H18 a8 8 0 0 1 -4 -10 Z" fillOpacity="0.92" />
          <path className="anima-nevoa [animation-direction:alternate-reverse]" d="M88 46 a10 10 0 0 1 18 -6 a13 13 0 0 1 24 1 a10 10 0 0 1 9 15 H92 a8 8 0 0 1 -4 -10 Z" fillOpacity="0.92" />
        </g>
      )}
      {concluida && (
        <g>
          <path d="M17 98 V52" stroke={T} strokeWidth="3.5" strokeLinecap="round" />
          <path className="anima-balanco" d="M18 52 Q28 46 38 53 V69 Q28 62 18 68 Z" fill="#84cc16" stroke={T} strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 59 l4 4 l7 -8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {chefaoVencido && <path d="M118 106 L115 92 L124 98 L130 88 L136 98 L145 92 L142 106 Z" fill="#fbbf24" stroke={T} strokeWidth="2.5" strokeLinejoin="round" />}
    </svg>
  );
}
