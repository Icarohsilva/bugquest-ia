import { useState } from 'react';
import { dadosDoCartao, svgCartaoConquista, textoPostConquista } from '../jogo/cartao';
import { CONQUISTAS } from '../jogo/conquistas';
import type { Progresso } from '../estado/tipos';
import { CartaoParaPostar } from './CartaoParaPostar';

/** Todas as conquistas. As secretas ainda não achadas aparecem como ??? com uma dica. */
export function GaleriaConquistas({ progresso, nome }: { progresso: Progresso; nome: string }) {
  const [aberta, setAberta] = useState<string | null>(null);
  const conquistaAberta = CONQUISTAS.find((c) => c.id === aberta && progresso.conquistas[c.id]);
  const dados = conquistaAberta && dadosDoCartao(conquistaAberta, nome, progresso);
  const ganhas = CONQUISTAS.filter((c) => progresso.conquistas[c.id]).length;
  const secretas = CONQUISTAS.filter((c) => c.secreta);
  const secretasAchadas = secretas.filter((c) => progresso.conquistas[c.id]).length;
  return (
    <section className="cartao grid gap-3" aria-labelledby="conquistas">
      <h2 id="conquistas" className="text-xl font-extrabold">
        🏅 Conquistas ({ganhas} de {CONQUISTAS.length})
      </h2>
      <p className="ajuda">
        Há {secretas.length} bugs escondidos no próprio BugQuest. Cada um vira uma conquista secreta ({secretasAchadas} de {secretas.length} achadas).
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {CONQUISTAS.map((c) => {
          const ganha = !!progresso.conquistas[c.id];
          if (c.secreta && !ganha) {
            return (
              <li key={c.id} className="rounded-2xl border-2 border-dashed border-slate-300 p-3 dark:border-slate-600">
                <span className="block font-extrabold">🔒 Conquista secreta</span>
                <span className="ajuda block">Dica: {c.dica}</span>
              </li>
            );
          }
          return (
            <li key={c.id} className={`rounded-2xl border-2 p-3 ${ganha ? 'border-limao-400 bg-limao-100 text-slate-900' : 'border-slate-200 dark:border-slate-700'}`}>
              <span className="block font-extrabold">
                <span aria-hidden="true">{ganha ? c.emoji : '⬜'}</span> {c.titulo}
                {c.secreta && ' · secreta'}
              </span>
              <span className={`block text-sm ${ganha ? '' : 'text-slate-600 dark:text-slate-400'}`}>{c.descricao}</span>
              {ganha && (
                <button type="button" className="link mt-1 text-sm font-bold" onClick={() => setAberta(c.id)} aria-label={`Criar cartão para postar: ${c.titulo}`}>
                  📸 Cartão para postar
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {conquistaAberta && dados && (
        <CartaoParaPostar key={conquistaAberta.id} nome={dados.titulo} svg={svgCartaoConquista(dados)} texto={textoPostConquista(dados)} arquivo={`conquista-bugquest-${conquistaAberta.id}.png`} aoFechar={() => setAberta(null)} />
      )}
    </section>
  );
}
