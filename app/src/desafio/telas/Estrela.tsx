import { useState } from 'react';
import { Alvo } from '../Alvo';
import { Tecla } from '../pecas';
import { ESTRELA_INICIAL, jogarCasa, novoJogoEstrela, sortearCasas, type Casa } from '../sistemas/estrela';
import type { Bugs } from '../tipos';

const DESENHO: Record<Casa, string> = { azul: '🟦', estrela: '⭐', bomba: '💣', vazia: '' };
const NOME: Record<Casa, string> = { azul: 'quadrado azul', estrela: 'estrela', bomba: 'bomba', vazia: 'vazia' };

export function Estrela({ bugs }: { bugs: Bugs }) {
  const [estado, setEstado] = useState(ESTRELA_INICIAL);
  const [casas, setCasas] = useState(() => sortearCasas(Math.random));
  const placar = [
    { id: 'pontos', nome: 'Pontos', valor: estado.pontos },
    { id: 'vidas', nome: 'Vidas', valor: estado.vidas },
    { id: 'jogadas', nome: 'Jogadas', valor: estado.jogadas },
    { id: 'sequencia', nome: 'Sequência', valor: estado.sequencia },
    { id: 'recorde', nome: 'Recorde', valor: estado.recorde },
  ];
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {placar.map((p) => (
          <Alvo key={p.id} id={p.id} nome={p.nome}>
            <p className="rounded-xl bg-slate-100 p-2 text-center dark:bg-slate-800">
              <span className="block text-xs font-bold">{p.nome}</span>
              <span className="font-mono text-xl font-extrabold">{p.valor}</span>
            </p>
          </Alvo>
        ))}
      </div>
      <Alvo id="tabuleiro" nome="Tabuleiro" className="justify-self-center">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tabuleiro">
          {casas.map((casa, i) => (
            <button
              // As peças mudam de lugar a cada jogada; a casa é sempre a mesma.
              key={i}
              type="button"
              disabled={estado.acabou}
              aria-label={`Casa ${i + 1}: ${NOME[casa]}`}
              className="size-20 rounded-2xl border-2 border-b-4 border-uva-300 bg-uva-50 text-4xl hover:bg-uva-100 disabled:opacity-60 dark:bg-slate-800"
              onClick={() => {
                setEstado((e) => jogarCasa(e, casa, bugs));
                setCasas(sortearCasas(Math.random));
              }}
            >
              {DESENHO[casa]}
            </button>
          ))}
        </div>
      </Alvo>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <p role="status" className="font-extrabold">
          {estado.acabou ? 'Fim da partida!' : ''}
        </p>
        <Tecla onClick={() => setEstado((e) => novoJogoEstrela(e, bugs))}>Novo jogo</Tecla>
      </div>
    </div>
  );
}
