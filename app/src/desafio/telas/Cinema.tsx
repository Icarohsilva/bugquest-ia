import { useState } from 'react';
import { Alvo } from '../Alvo';
import { Linha, Tecla } from '../pecas';
import { CINEMA_INICIAL, clicarLugar, FILAS_CINEMA, limparCinema, mudarMeias, OCUPADOS_CINEMA, resumoCinema, TODOS_LUGARES } from '../sistemas/cinema';
import type { Bugs } from '../tipos';

const preco = (v: number) => `R$ ${v},00`;

export function Cinema({ bugs }: { bugs: Bugs }) {
  const [estado, setEstado] = useState(CINEMA_INICIAL);
  const r = resumoCinema(estado, bugs);
  return (
    <div className="grid gap-3">
      <Alvo id="livres" nome="Livres" className="justify-self-end">
        <p className="font-extrabold" data-testid="livres">Livres: {r.livres}</p>
      </Alvo>
      <Alvo id="sala" nome="Sala">
        <p className="mb-2 rounded bg-slate-300 text-center text-xs font-bold text-slate-900">TELA</p>
        {FILAS_CINEMA.map((fila) => (
          <div key={fila} className="mb-1 grid grid-cols-7 items-center gap-1" role="group" aria-label={`Fila ${fila}${fila === 'D' ? ' (VIP)' : ''}`}>
            <span className="text-center text-sm font-extrabold">
              {fila}
              {fila === 'D' && ' 👑'}
            </span>
            {TODOS_LUGARES.filter((l) => l.startsWith(fila)).map((lugar) => {
              const escolhido = estado.escolhidos.includes(lugar);
              const ocupado = OCUPADOS_CINEMA.includes(lugar);
              return (
                <button
                  key={lugar}
                  type="button"
                  aria-pressed={escolhido}
                  aria-label={`${lugar}${ocupado ? ', ocupado' : ''}`}
                  onClick={() => setEstado((e) => clicarLugar(e, lugar, bugs))}
                  className={`min-h-10 rounded-lg border-2 text-sm font-bold ${escolhido ? 'border-uva-700 bg-uva-600 text-white' : ocupado ? 'border-slate-400 bg-slate-300 text-slate-900' : 'border-limao-500 bg-limao-100 text-slate-900'}`}
                >
                  {ocupado && !escolhido ? '✖' : lugar}
                </button>
              );
            })}
          </div>
        ))}
      </Alvo>
      <p role="status" className="min-h-6 text-sm font-bold" data-testid="mensagem">
        {estado.mensagem}
      </p>
      <Alvo id="escolhidos" nome="Seus lugares">
        <Linha nome="Seus lugares" teste="lugares" valor={r.lista.join(', ') || '–'} />
      </Alvo>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Alvo id="meias" nome="Quantidade de meias">
          <div className="flex items-center gap-2">
            <span className="font-bold">Meias</span>
            <Tecla aria-label="Menos meia" onClick={() => setEstado((e) => mudarMeias(e, -1, bugs))}>
              −
            </Tecla>
            <span className="w-6 text-center font-mono font-bold" data-testid="quantidade-meias">{estado.meias}</span>
            <Tecla aria-label="Mais meia" onClick={() => setEstado((e) => mudarMeias(e, 1, bugs))}>
              +
            </Tecla>
          </div>
        </Alvo>
        <Tecla onClick={() => setEstado((e) => limparCinema(e, bugs))}>Limpar</Tecla>
      </div>
      <div className="grid gap-2 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
        <Alvo id="ingressos" nome="Preço dos ingressos">
          <Linha nome={`Inteiras (${r.inteiras})`} teste="valor-inteiras" valor={preco(r.valorInteiras)} />
          <Linha nome={`Meias (${estado.meias})`} teste="valor-meias" valor={preco(r.valorMeias)} />
        </Alvo>
        <Alvo id="vip" nome="Adicional VIP">
          <Linha nome="Adicional VIP" teste="vip" valor={preco(r.vip)} />
        </Alvo>
        <Alvo id="taxa" nome="Taxa">
          <Linha nome="Taxa" teste="taxa" valor={preco(r.taxa)} />
        </Alvo>
        <Alvo id="total" nome="Total">
          <Linha nome="Total" teste="total" valor={preco(r.total)} forte />
        </Alvo>
      </div>
    </div>
  );
}
