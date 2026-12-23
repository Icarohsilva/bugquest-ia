import { useState } from 'react';
import { Alvo } from '../Alvo';
import { Linha, Tecla } from '../pecas';
import { CAIXA_INICIAL, depositar, sacar, verExtrato, verSaldo } from '../sistemas/caixa';
import type { Bugs } from '../tipos';

const numero = (t: string) => (t.trim() === '' ? NaN : Number(t.replace(',', '.')));

export function Caixa({ bugs }: { bugs: Bugs }) {
  const [estado, setEstado] = useState(CAIXA_INICIAL);
  const [saque, setSaque] = useState('');
  const [deposito, setDeposito] = useState('');
  const extrato = verExtrato(estado, bugs);
  return (
    <div className="grid gap-4">
      <Alvo id="saldo" nome="Saldo">
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-4 text-white">
          <p>
            <span className="block text-sm">Saldo</span>
            <strong className="font-mono text-2xl" data-testid="saldo">{verSaldo(estado, bugs)}</strong>
          </p>
          <Tecla aria-label={estado.escondido ? 'Mostrar saldo' : 'Esconder saldo'} aria-pressed={estado.escondido} onClick={() => setEstado((e) => ({ ...e, escondido: !e.escondido }))}>
            {estado.escondido ? '🙈' : '👁'}
          </Tecla>
        </div>
      </Alvo>
      <p role="status" className="min-h-6 font-bold" data-testid="mensagem">
        {estado.mensagem}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Alvo id="saque" nome="Saque">
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setEstado((s) => sacar(s, numero(saque), bugs));
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="rotulo">Valor do saque</span>
              <input className="campo" inputMode="numeric" data-testid="valor-saque" value={saque} onChange={(e) => setSaque(e.target.value)} autoComplete="off" />
            </label>
            <Tecla type="submit">Sacar</Tecla>
          </form>
        </Alvo>
        <Alvo id="deposito" nome="Depósito">
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setEstado((s) => depositar(s, numero(deposito), bugs));
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="rotulo">Valor do depósito</span>
              <input className="campo" inputMode="numeric" data-testid="valor-deposito" value={deposito} onChange={(e) => setDeposito(e.target.value)} autoComplete="off" />
            </label>
            <Tecla type="submit">Depositar</Tecla>
          </form>
        </Alvo>
      </div>
      <Alvo id="notas" nome="Notas entregues">
        <Linha nome="Notas entregues" teste="notas" valor={estado.notas.length ? estado.notas.map((n) => `${n.quantidade}× R$ ${n.nota}`).join(' + ') : '–'} />
      </Alvo>
      <Alvo id="tarifa" nome="Tarifas">
        <Linha nome={`Tarifas (${estado.saques} saque${estado.saques === 1 ? '' : 's'})`} teste="tarifas" valor={`R$ ${estado.tarifas},00`} />
      </Alvo>
      <Alvo id="extrato" nome="Extrato">
        <p className="font-bold">Extrato</p>
        {extrato.length ? (
          <ol className="font-mono text-sm" data-testid="extrato">
            {extrato.map((l, i) => (
              <li key={i} className="border-b border-slate-200 py-1 dark:border-slate-700">
                {l}
              </li>
            ))}
          </ol>
        ) : (
          <p className="ajuda">Nenhum lançamento ainda.</p>
        )}
      </Alvo>
    </div>
  );
}
