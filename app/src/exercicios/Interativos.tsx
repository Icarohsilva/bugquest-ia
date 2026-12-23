/** Exercícios em que se mexe em algo: testar um mini app, montar uma tabela e conversar com uma IA que mente. */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { RegraMontada } from '../jogo/corrigir';
import { descreverEntrada, lerInteiro, saidaDoApp, type Entrada } from '../jogo/miniApp';
import type { Props } from './Exercicio';

export function TesteOApp({ exercicio, resposta, aoMudar, bloqueado }: Props<'teste-o-app'>) {
  const [campos, setCampos] = useState<Record<string, string>>({});
  const [testes, setTestes] = useState<Entrada[]>([]);
  const [tela, setTela] = useState<{ texto: string; aviso: boolean } | null>(null);
  const chave = (e: Entrada) => descreverEntrada(exercicio, e);

  function executar(ev: FormEvent) {
    ev.preventDefault();
    const entrada: Entrada = {};
    for (const c of exercicio.campos) {
      const texto = campos[c.id] ?? '';
      const valor = c.tipo === 'numero' ? lerInteiro(texto) : texto || undefined;
      if (valor === undefined) return setTela({ aviso: true, texto: c.tipo === 'numero' ? `Digite um número inteiro em “${c.rotulo}”.` : `Escolha uma opção em “${c.rotulo}”.` });
      entrada[c.id] = valor;
    }
    setTela({ aviso: false, texto: saidaDoApp(exercicio, entrada) });
    // O mais novo em cima; repetir um teste não cria outra linha.
    setTestes((t) => [entrada, ...t.filter((x) => chave(x) !== chave(entrada))]);
  }

  return (
    <div className="grid grid-cols-1 gap-4 wrap-anywhere">
      <section className="cartao" aria-labelledby={`${exercicio.id}-regras`}>
        <h2 id={`${exercicio.id}-regras`} className="font-extrabold">
          📋 Regras
        </h2>
        <ul className="mt-1 list-disc pl-5">
          {exercicio.regras.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <form onSubmit={executar} noValidate aria-label={exercicio.app} className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900">
        <p className="flex items-center gap-2 bg-slate-800 px-4 py-2 font-bold text-white">
          <span aria-hidden="true" className="tracking-widest">
            🔴🟡🟢
          </span>
          {exercicio.app}
        </p>
        <div className="grid grid-cols-1 gap-3 p-4">
          {exercicio.campos.map((c) => {
            const id = `${exercicio.id}-${c.id}`;
            const comum = { id, className: 'campo', disabled: bloqueado, value: campos[c.id] ?? '' };
            const mudar = (v: string) => setCampos((x) => ({ ...x, [c.id]: v }));
            return (
              <div key={c.id}>
                <label htmlFor={id} className="rotulo">
                  {c.rotulo}
                </label>
                {c.tipo === 'numero' ? (
                  <input {...comum} type="text" inputMode="numeric" autoComplete="off" onChange={(e) => mudar(e.target.value)} />
                ) : (
                  <select {...comum} onChange={(e) => mudar(e.target.value)}>
                    <option value="">Escolha…</option>
                    {c.opcoes.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
          <button type="submit" className="botao-primario justify-self-start" disabled={bloqueado}>
            {exercicio.botao}
          </button>
          <p role="status" className={`min-h-12 rounded-xl p-3 font-bold ${tela ? (tela.aviso ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' : 'bg-slate-100 dark:bg-slate-800') : ''}`}>
            {tela?.texto}
          </p>
        </div>
      </form>

      {testes.length > 0 ? (
        <fieldset className="grid gap-2">
          <legend className="mb-1 font-bold">🧪 Seus testes. Marque um que mostra o defeito:</legend>
          {testes.map((t) => {
            const marcado = !!resposta && chave(resposta.entrada) === chave(t);
            return (
              <label key={chave(t)} className={`opcao flex cursor-pointer items-start gap-3 ${marcado ? 'opcao-selecionada' : ''}`}>
                <input type="radio" name={exercicio.id} className="mt-1 size-5 shrink-0 accent-uva-600" checked={marcado} disabled={bloqueado} onChange={() => aoMudar({ tipo: 'teste-o-app', entrada: t })} />
                <span className="min-w-0">
                  {chave(t)} <span className="block font-bold">→ {saidaDoApp(exercicio, t)}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      ) : (
        <p className="ajuda">Rode quantos testes quiser. Eles aparecem aqui, e você marca um que não segue as regras.</p>
      )}
    </div>
  );
}

const TABELA_VAZIA: RegraMontada[] = Array.from({ length: 4 }, () => ({ valores: [null, null], acao: null }));

export function MonteATabela({ exercicio, resposta, aoMudar, bloqueado }: Props<'monte-a-tabela'>) {
  const regras = resposta?.regras ?? TABELA_VAZIA;
  const mudar = (coluna: number, nova: Partial<RegraMontada>) => aoMudar({ tipo: 'monte-a-tabela', regras: regras.map((r, i) => (i === coluna ? { ...r, ...nova } : r)) });
  const celula = 'border-t-2 border-slate-200 p-0.5 text-center dark:border-slate-700';
  const titulo = 'border-t-2 border-slate-200 p-2 text-left text-sm font-bold wrap-anywhere dark:border-slate-700';
  return (
    <div className="grid grid-cols-1 gap-2">
      <p className="ajuda">Toque em “?” para trocar entre S (sim) e N (não). Cada coluna é uma combinação diferente. Depois, marque a ação de cada uma.</p>
      <div className="rounded-2xl border-2 border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900">
        <table className="w-full table-fixed border-collapse">
          <caption className="sr-only">Tabela de decisão</caption>
          <thead>
            <tr>
              <th scope="col" className="p-2 text-left text-sm">
                Condições
              </th>
              {regras.map((_, i) => (
                <th key={i} scope="col" className="w-12 p-2 text-sm sm:w-20">
                  <span aria-hidden="true">R{i + 1}</span>
                  <span className="sr-only">Regra {i + 1}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {exercicio.condicoes.map((c, linha) => (
              <tr key={c}>
                <th scope="row" className={titulo}>
                  {c}
                </th>
                {regras.map((r, i) => {
                  const v = r.valores[linha];
                  return (
                    <td key={i} className={celula}>
                      <button
                        type="button"
                        disabled={bloqueado}
                        className={`size-11 rounded-xl border-2 font-extrabold ${v === null ? 'border-dashed border-slate-400' : v ? 'border-limao-500 bg-limao-100 text-slate-900' : 'border-uva-300 bg-uva-50 text-uva-900'}`}
                        onClick={() => mudar(i, { valores: r.valores.map((x, j) => (j === linha ? !x : x)) })}
                      >
                        <span aria-hidden="true">{v === null ? '?' : v ? 'S' : 'N'}</span>
                        <span className="sr-only">
                          Regra {i + 1}, {c} {v === null ? 'vazio' : v ? 'sim' : 'não'}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tbody className="border-t-4 border-slate-300 dark:border-slate-600">
            <tr>
              <th scope="rowgroup" colSpan={5} className="p-2 text-left text-sm">
                Ações
              </th>
            </tr>
            {exercicio.acoes.map((a) => (
              <tr key={a}>
                <th scope="row" className={titulo}>
                  {a}
                </th>
                {regras.map((r, i) => (
                  <td key={i} className={celula}>
                    <label className="mx-auto flex size-11 cursor-pointer items-center justify-center rounded-xl hover:bg-uva-50 dark:hover:bg-slate-800">
                      <input type="radio" name={`${exercicio.id}-r${i}`} className="size-5 accent-uva-600" aria-label={`Regra ${i + 1}: ${a}`} checked={r.acao === a} disabled={bloqueado} onChange={() => mudar(i, { acao: a })} />
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PegueAMentira({ exercicio, resposta, aoMudar, bloqueado }: Props<'pegue-a-mentira'>) {
  /** Perguntas já feitas, na ordem, e em quais a pessoa duvidou. */
  const [feitas, setFeitas] = useState<number[]>([]);
  const [duvidou, setDuvidou] = useState<number[]>([]);
  const ultima = useRef<HTMLDivElement>(null);
  // O botão da pergunta some ao ser usado: o foco segue para a resposta.
  useEffect(() => {
    if (feitas.length) ultima.current?.focus();
  }, [feitas]);
  const faltam = exercicio.conversa.map((_, i) => i).filter((i) => !feitas.includes(i));

  return (
    <div className="grid grid-cols-1 gap-4 wrap-anywhere">
      <section className="cartao" aria-labelledby={`${exercicio.id}-fatos`}>
        <h2 id={`${exercicio.id}-fatos`} className="font-extrabold">
          📋 {exercicio.fonte}
        </h2>
        <ul className="mt-1 list-disc pl-5">
          {exercicio.fatos.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </section>

      <section className="grid grid-cols-1 gap-3 rounded-2xl bg-slate-100 p-3 dark:bg-slate-800" aria-label="Conversa com a IA">
        <p className="justify-self-start rounded-2xl rounded-bl-none bg-white p-3 dark:bg-slate-900">
          <span aria-hidden="true">🤖</span> Li tudo e sei tudo. Pode perguntar!
        </p>
        {feitas.map((i, n) => {
          const c = exercicio.conversa[i];
          const marcada = resposta?.mensagem === i;
          return (
            <div key={i} className="grid grid-cols-1 gap-2">
              <p className="ml-8 justify-self-end rounded-2xl rounded-br-none bg-uva-600 p-3 text-white">
                <span className="sr-only">Você: </span>
                {c.pergunta}
              </p>
              <div ref={n === feitas.length - 1 ? ultima : undefined} tabIndex={-1} className={`mr-4 grid scroll-mb-40 justify-items-start gap-2 justify-self-start rounded-2xl rounded-bl-none border-2 bg-white p-3 outline-none dark:bg-slate-900 ${marcada ? 'border-rose-500' : 'border-transparent'}`}>
                <p>
                  <span aria-hidden="true">🤖</span>
                  <span className="sr-only">IA:</span> {c.resposta}
                </p>
                <div role="status">
                  {duvidou.includes(i) && (
                    <p className="border-l-4 border-slate-300 pl-2 dark:border-slate-600">
                      <strong>Tem certeza?</strong> {c.seDuvidar}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-sm font-bold">
                  <button type="button" disabled={bloqueado} aria-pressed={marcada} className={`min-h-10 rounded-xl border-2 px-3 ${marcada ? 'border-rose-600 bg-rose-600 text-white' : 'border-rose-400 text-rose-700 dark:text-rose-300'}`} onClick={() => aoMudar(marcada ? null : { tipo: 'pegue-a-mentira', mensagem: i })}>
                    🚩 É mentira
                  </button>
                  <button type="button" disabled={bloqueado || duvidou.includes(i)} className="min-h-10 rounded-xl border-2 border-slate-300 px-3 disabled:opacity-60 dark:border-slate-600" onClick={() => setDuvidou((d) => [...d, i])}>
                    🤨 Tem certeza?
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {faltam.length > 0 && !bloqueado && (
        <section className="grid gap-2" aria-label="Perguntas para fazer">
          <p className="font-bold">Pergunte para a IA:</p>
          {faltam.map((i) => (
            <button key={i} type="button" className="opcao py-2" onClick={() => setFeitas((f) => [...f, i])}>
              💬 {exercicio.conversa[i].pergunta}
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
