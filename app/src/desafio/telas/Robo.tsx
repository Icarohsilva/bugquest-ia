import { useState } from 'react';
import { Alvo } from '../Alvo';
import { Tecla } from '../pecas';
import { LADO_ROBO, moverRobo, pecaEm, portaAberta, recomecarRobo, ROBO_INICIAL, type Direcao } from '../sistemas/robo';
import type { Bugs } from '../tipos';

const DESENHO: Record<string, string> = { '#': '🧱', b: '🔋', d: '💎', P: '🚪', '.': '' };
const NOME: Record<string, string> = { '#': 'parede', b: 'bateria', d: 'diamante', P: 'porta', '.': 'livre' };
const SETAS: { d: Direcao; seta: string; nome: string; lugar: string }[] = [
  { d: 'cima', seta: '↑', nome: 'Para cima', lugar: 'col-start-2' },
  { d: 'esquerda', seta: '←', nome: 'Para a esquerda', lugar: 'col-start-1 row-start-2' },
  { d: 'baixo', seta: '↓', nome: 'Para baixo', lugar: 'col-start-2 row-start-2' },
  { d: 'direita', seta: '→', nome: 'Para a direita', lugar: 'col-start-3 row-start-2' },
];

export function Robo({ bugs }: { bugs: Bugs }) {
  const [estado, setEstado] = useState(ROBO_INICIAL);
  const aberta = portaAberta(estado, bugs);
  const venceu = aberta && pecaEm(estado, estado.linha, estado.coluna) === 'P';
  const placar = [
    { id: 'energia', nome: 'Energia', valor: `⚡ ${estado.energia}` },
    { id: 'passos', nome: 'Passos', valor: `👣 ${estado.passos}` },
    { id: 'diamantes', nome: 'Diamantes', valor: `💎 ${estado.diamantes}/3` },
    { id: 'porta', nome: 'Porta', valor: aberta ? '🔓 aberta' : '🔒 fechada' },
  ];
  return (
    <div className="grid justify-items-center gap-4">
      <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
        {placar.map((p) => (
          <Alvo key={p.id} id={p.id} nome={p.nome}>
            <p className="rounded-xl bg-slate-100 p-2 text-center dark:bg-slate-800">
              <span className="block text-xs font-bold">{p.nome}</span>
              <span className="font-extrabold">{p.valor}</span>
            </p>
          </Alvo>
        ))}
      </div>
      <Alvo id="tabuleiro" nome="Tabuleiro">
        <div className="grid grid-cols-5 gap-1 rounded-2xl bg-slate-300 p-1 dark:bg-slate-700">
          {Array.from({ length: LADO_ROBO * LADO_ROBO }, (_, i) => {
            const linha = Math.floor(i / LADO_ROBO);
            const coluna = i % LADO_ROBO;
            const peca = pecaEm(estado, linha, coluna);
            const robo = estado.linha === linha && estado.coluna === coluna;
            return (
              <span key={i} role="img" aria-label={`Linha ${linha + 1}, coluna ${coluna + 1}: ${robo ? 'robô' : NOME[peca]}${robo && peca !== '.' ? ` sobre ${NOME[peca]}` : ''}`} className="relative grid size-13 place-items-center rounded-lg bg-white text-2xl dark:bg-slate-900">
                {robo ? '🤖' : DESENHO[peca]}
                {robo && peca !== '.' && <span className="absolute right-0 bottom-0 text-sm">{DESENHO[peca]}</span>}
              </span>
            );
          })}
        </div>
      </Alvo>
      <div className="flex items-center gap-6">
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="Mover o robô">
          {SETAS.map((s) => (
            <Tecla key={s.d} aria-label={s.nome} className={`size-12 text-xl ${s.lugar}`} onClick={() => setEstado((e) => moverRobo(e, s.d, bugs))}>
              {s.seta}
            </Tecla>
          ))}
        </div>
        <Tecla onClick={() => setEstado((e) => recomecarRobo(e, bugs))}>Recomeçar</Tecla>
      </div>
      <p role="status" className="min-h-6 font-extrabold">
        {venceu ? '🎉 O robô saiu pela porta!' : estado.energia <= 0 ? 'Sem energia.' : ''}
      </p>
    </div>
  );
}
