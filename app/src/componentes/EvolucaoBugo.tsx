import { EVOLUCOES, NIVEIS } from '../jogo/niveis';
import { Mascote } from './Mascote';

/** As fases do Bugo, uma por nível. As que faltam aparecem só como sombra. */
export function EvolucaoBugo({ nivel }: { nivel: number }) {
  const proxima = NIVEIS[nivel + 1];
  return (
    <details className="w-full">
      <summary className="cursor-pointer font-bold">
        Evolução do Bugo: fase {nivel + 1} de {NIVEIS.length}
      </summary>
      <p className="ajuda mt-1">{proxima ? `Ele evolui junto com o seu nível. Em ${proxima.titulo}, ganha ${EVOLUCOES[nivel + 1]}.` : 'Ele chegou à última fase, junto com você!'}</p>
      <ol className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {NIVEIS.map((n, i) => (
          <li key={n.titulo} className={`grid content-start justify-items-center gap-1 rounded-2xl border-2 p-2 text-center text-sm ${i === nivel ? 'border-limao-500' : 'border-slate-200 dark:border-slate-700'}`}>
            <Mascote nivel={i} tamanho={64} className={i > nivel ? 'opacity-40 brightness-0 dark:invert' : ''} />
            <strong>{n.titulo}</strong>
            <span className="ajuda">{i > nivel ? `🔒 ${n.xp.toLocaleString('pt-BR')} XP` : EVOLUCOES[i]}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
