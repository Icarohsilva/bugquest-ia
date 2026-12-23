import { useState } from 'react';
import { Alvo } from '../Alvo';
import { Linha, reais, Tecla } from '../pecas';
import { calcularConta, cupomValido, ITENS_INICIAIS, mudarQuantidade } from '../sistemas/cafeteria';
import type { Bugs } from '../tipos';

export function Cafeteria({ bugs }: { bugs: Bugs }) {
  const [itens, setItens] = useState(ITENS_INICIAIS);
  const [texto, setTexto] = useState('');
  const [cupom, setCupom] = useState<'nenhum' | 'aceito' | 'recusado'>('nenhum');
  const conta = calcularConta(itens, cupom === 'aceito', bugs);
  return (
    <div className="grid gap-3">
      <Alvo id="carrinho" nome="Carrinho" className="justify-self-end">
        <p className="rounded-full bg-uva-600 px-4 py-1 font-extrabold text-white" data-testid="carrinho" aria-label={`Carrinho: ${conta.unidades}`}>
          🛒 {conta.unidades}
        </p>
      </Alvo>
      <Alvo id="itens" nome="Itens e quantidades">
        <ul className="grid gap-2">
          {itens.map((i, n) => (
            <li key={i.id} className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 dark:border-slate-700">
              <span className="min-w-28 flex-1">
                <strong className="block">{i.nome}</strong>
                <span className="ajuda">{reais(i.preco)}</span>
              </span>
              <Tecla aria-label={`Menos ${i.nome}`} onClick={() => setItens((a) => mudarQuantidade(a, i.id, -1, bugs))}>
                −
              </Tecla>
              <span className="w-7 text-center font-mono font-bold" data-testid={`quantidade-${i.id}`} aria-label={`Quantidade de ${i.nome}: ${i.quantidade}`}>
                {i.quantidade}
              </span>
              <Tecla aria-label={`Mais ${i.nome}`} onClick={() => setItens((a) => mudarQuantidade(a, i.id, 1, bugs))}>
                +
              </Tecla>
              <span className="w-full text-right font-mono font-bold sm:w-24" data-testid={`linha-${i.id}`}>{reais(conta.linhas[n])}</span>
            </li>
          ))}
        </ul>
      </Alvo>
      <Alvo id="cupom" nome="Cupom">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setCupom(cupomValido(texto, bugs) ? 'aceito' : 'recusado');
          }}
        >
          <label className="flex-1">
            <span className="rotulo">Cupom</span>
            <input className="campo" data-testid="cupom" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
          </label>
          <Tecla type="submit">Aplicar</Tecla>
          {cupom === 'aceito' && <Tecla onClick={() => setCupom('nenhum')}>Tirar</Tecla>}
        </form>
        <p role="status" data-testid="aviso-cupom" className="min-h-6 text-sm font-bold">
          {cupom === 'aceito' ? '✅ Cupom aplicado.' : cupom === 'recusado' ? '❌ Cupom inválido.' : ''}
        </p>
      </Alvo>
      <div className="grid gap-2 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
        <Alvo id="subtotal" nome="Subtotal">
          <Linha nome="Subtotal" teste="subtotal" valor={reais(conta.subtotal)} />
        </Alvo>
        <Alvo id="desconto" nome="Desconto">
          <Linha nome="Desconto" teste="desconto" valor={`− ${reais(conta.desconto)}`} />
        </Alvo>
        <Alvo id="entrega" nome="Entrega">
          <Linha nome="Entrega" teste="entrega" valor={conta.entrega ? reais(conta.entrega) : 'grátis'} />
        </Alvo>
        <Alvo id="total" nome="Total">
          <Linha nome="Total" teste="total" valor={reais(conta.total)} forte />
        </Alvo>
      </div>
    </div>
  );
}
