import { useRef, useState } from 'react';
import { useJogo } from '../estado/loja';
import { Mascote } from './Mascote';

const CLIQUES = 10;
const JANELA_MS = 4000;

/** O Bugo do mapa. Clicar muitas vezes seguidas é um teste de estresse (e um segredo). */
export function BugoClicavel() {
  const acharSegredo = useJogo((s) => s.acharSegredo);
  const cliques = useRef<number[]>([]);
  const [tonto, setTonto] = useState(false);

  function clicar() {
    const agora = Date.now();
    cliques.current = [...cliques.current.filter((t) => agora - t < JANELA_MS), agora];
    if (cliques.current.length >= CLIQUES) {
      cliques.current = [];
      setTonto(true);
      acharSegredo('segredo-estresse');
      window.setTimeout(() => setTonto(false), 3000);
    }
  }

  return (
    <button type="button" onClick={clicar} aria-label="Bugo, o mascote" className="rounded-full transition active:scale-95">
      <Mascote humor={tonto ? 'tonto' : 'feliz'} tamanho={96} className={tonto ? 'animate-spin [animation-duration:1.5s]' : ''} />
      {tonto && (
        <span role="status" className="sr-only">
          O Bugo ficou tonto!
        </span>
      )}
    </button>
  );
}
