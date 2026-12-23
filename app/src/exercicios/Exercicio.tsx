/**
 * Componentes dos tipos de exercício (os três interativos ficam em Interativos.tsx). Todos são controlados: recebem a
 * resposta atual e avisam mudanças; a lição decide quando corrigir.
 * Todos funcionam só com teclado e leitores de tela.
 */
import { useMemo } from 'react';
import type { Exercicio } from '../schemas';
import { embaralhar } from '../jogo/aleatorio';
import { chavePasso, type Resposta } from '../jogo/corrigir';
import { acharFalha, descreverEntrada, saidaDoApp, saidaEsperada } from '../jogo/miniApp';
import { MonteATabela, PegueAMentira, TesteOApp } from './Interativos';

export interface Props<T extends Exercicio['tipo']> {
  exercicio: Extract<Exercicio, { tipo: T }>;
  resposta: Extract<Resposta, { tipo: T }> | null;
  aoMudar: (r: Extract<Resposta, { tipo: T }> | null) => void;
  bloqueado: boolean;
}

function Opcoes({ nome, opcoes, selecionada, aoEscolher, bloqueado }: { nome: string; opcoes: string[]; selecionada: number | null; aoEscolher: (i: number) => void; bloqueado: boolean }) {
  return (
    <fieldset className="grid gap-3">
      <legend className="sr-only">{nome}</legend>
      {opcoes.map((o, i) => (
        <label key={i} className={`opcao flex cursor-pointer items-center gap-3 ${selecionada === i ? 'opcao-selecionada' : ''} ${bloqueado ? 'cursor-default' : ''}`}>
          <input type="radio" name={nome} className="size-5 accent-uva-600" checked={selecionada === i} disabled={bloqueado} onChange={() => aoEscolher(i)} />
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-slate-300 text-sm dark:border-slate-600" aria-hidden="true">
            {i + 1}
          </span>
          <span>{o}</span>
        </label>
      ))}
    </fieldset>
  );
}

function MultiplaEscolha({ exercicio, resposta, aoMudar, bloqueado }: Props<'multipla-escolha'>) {
  return <Opcoes nome={exercicio.id} opcoes={exercicio.opcoes} selecionada={resposta?.opcao ?? null} bloqueado={bloqueado} aoEscolher={(i) => aoMudar({ tipo: 'multipla-escolha', opcao: i })} />;
}

function VerdadeiroFalso({ exercicio, resposta, aoMudar, bloqueado }: Props<'verdadeiro-falso'>) {
  const sel = resposta ? (resposta.valor ? 0 : 1) : null;
  return (
    <div className="grid gap-4">
      <blockquote className="cartao border-l-8 border-l-uva-500 text-lg font-semibold">{exercicio.afirmacao}</blockquote>
      <Opcoes nome={exercicio.id} opcoes={['Verdadeiro', 'Falso']} selecionada={sel} bloqueado={bloqueado} aoEscolher={(i) => aoMudar({ tipo: 'verdadeiro-falso', valor: i === 0 })} />
    </div>
  );
}

function AcheOBug({ exercicio, resposta, aoMudar, bloqueado }: Props<'ache-o-bug'>) {
  const codigo = exercicio.formato === 'codigo';
  return (
    <fieldset className={`overflow-x-auto rounded-2xl border-2 border-slate-300 dark:border-slate-600 ${codigo ? 'bg-slate-900 text-slate-100' : 'bg-white dark:bg-slate-900'}`}>
      <legend className="sr-only">Escolha a linha com o defeito</legend>
      {exercicio.linhas.map((linha, i) => (
        <label
          key={i}
          className={`flex cursor-pointer items-start gap-3 px-3 py-1.5 ${codigo ? 'font-mono text-sm' : ''} ${resposta?.linha === i ? 'bg-amber-300/40 ring-2 ring-amber-400 ring-inset' : codigo ? 'hover:bg-slate-800' : 'hover:bg-uva-50 dark:hover:bg-slate-800'}`}
        >
          <input type="radio" name={exercicio.id} className="mt-1 accent-amber-500" checked={resposta?.linha === i} disabled={bloqueado} onChange={() => aoMudar({ tipo: 'ache-o-bug', linha: i })} />
          <span className="w-6 shrink-0 text-right opacity-60 select-none" aria-hidden="true">
            {i + 1}
          </span>
          <span className="whitespace-pre-wrap">
            <span className="sr-only">Linha {i + 1}: </span>
            {linha || ' '}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function CompleteGherkin({ exercicio, resposta, aoMudar, bloqueado }: Props<'complete-gherkin'>) {
  const pecas = useMemo(() => embaralhar([...exercicio.passos, ...exercicio.distratores].map(chavePasso), exercicio.id), [exercicio]);
  const escolhidos = resposta?.passos ?? [];
  const atualizar = (lista: string[]) => aoMudar(lista.length ? { tipo: 'complete-gherkin', passos: lista } : null);
  return (
    <div className="grid gap-4">
      <div className="rounded-2xl bg-slate-900 p-4 font-mono text-sm text-slate-100">
        <p>
          <span className="text-limao-400">Funcionalidade:</span> {exercicio.funcionalidade}
        </p>
        <p className="mt-1">
          <span className="text-limao-400">Cenário:</span> {exercicio.cenario}
        </p>
        <ol className="mt-2 min-h-24 space-y-1 pl-4" aria-label="Passos montados">
          {escolhidos.length === 0 && <li className="list-none text-slate-400">Toque nas peças abaixo na ordem certa…</li>}
          {escolhidos.map((p, i) => (
            <li key={p} className="list-none">
              <button type="button" disabled={bloqueado} className="rounded-lg px-1 text-left hover:bg-slate-700" onClick={() => atualizar(escolhidos.filter((x) => x !== p))} aria-label={`Remover passo ${i + 1}: ${p}`}>
                <span className="text-uva-300">{p.split(' ')[0]}</span> {p.split(' ').slice(1).join(' ')}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <p className="ajuda mb-2">Peças disponíveis (uma delas pode ser um distrator):</p>
        <ul className="flex flex-wrap gap-2">
          {pecas
            .filter((p) => !escolhidos.includes(p))
            .map((p) => (
              <li key={p}>
                <button type="button" className="opcao w-auto py-2" disabled={bloqueado} onClick={() => atualizar([...escolhidos, p])}>
                  <strong className="text-uva-700 dark:text-uva-300">{p.split(' ')[0]}</strong> {p.split(' ').slice(1).join(' ')}
                </button>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}

function Ordene({ exercicio, resposta, aoMudar, bloqueado }: Props<'ordene'>) {
  const inicial = useMemo(() => embaralhar(exercicio.itens, exercicio.id), [exercicio]);
  const itens = resposta?.itens ?? inicial;
  const mover = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= itens.length) return;
    const nova = [...itens];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    aoMudar({ tipo: 'ordene', itens: nova });
  };
  return (
    <div className="grid gap-2">
      <ol className="grid gap-2" aria-label="Itens para ordenar">
        {itens.map((item, i) => (
          <li key={item} className="opcao flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-uva-600 font-extrabold text-white" aria-hidden="true">
              {i + 1}
            </span>
            <span className="flex-1">{item}</span>
            <span className="flex gap-1">
              <button type="button" className="rounded-lg border-2 px-2 py-1 font-bold disabled:opacity-30" disabled={bloqueado || i === 0} onClick={() => mover(i, -1)} aria-label={`Subir: ${item}`}>
                ↑
              </button>
              <button type="button" className="rounded-lg border-2 px-2 py-1 font-bold disabled:opacity-30" disabled={bloqueado || i === itens.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer: ${item}`}>
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      {!resposta && !bloqueado && (
        <button type="button" className="ajuda link justify-self-start" onClick={() => aoMudar({ tipo: 'ordene', itens })}>
          Essa ordem já está certa? Confirmar ordem atual
        </button>
      )}
    </div>
  );
}

function Classifique({ exercicio, resposta, aoMudar, bloqueado }: Props<'classifique'>) {
  const itens = useMemo(() => embaralhar(exercicio.itens, exercicio.id), [exercicio]);
  const escolhas = resposta?.escolhas ?? {};
  return (
    <ul className="grid gap-3">
      {itens.map((item, idx) => {
        const id = `${exercicio.id}-${idx}`;
        return (
          <li key={item.texto} className="opcao grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
            <label htmlFor={id}>{item.texto}</label>
            <select
              id={id}
              className="campo sm:w-56"
              disabled={bloqueado}
              value={escolhas[item.texto] ?? ''}
              onChange={(e) => {
                const novo = { ...escolhas, [item.texto]: e.target.value };
                aoMudar(Object.values(novo).filter(Boolean).length === exercicio.itens.length ? { tipo: 'classifique', escolhas: novo } : { tipo: 'classifique', escolhas: novo });
              }}
            >
              <option value="">Escolha…</option>
              {exercicio.categorias.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </li>
        );
      })}
    </ul>
  );
}

function JulgueAIA({ exercicio, resposta, aoMudar, bloqueado }: Props<'julgue-a-ia'>) {
  const marcados = new Set(resposta?.marcados ?? []);
  return (
    <div className="grid gap-3">
      <p className="ajuda">
        <strong>Contexto:</strong> {exercicio.contexto}
      </p>
      <div className="rounded-2xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
        <span className="font-bold">Prompt usado:</span> <code>{exercicio.prompt}</code>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 font-bold">🤖 Resposta da IA (marque o que está errado):</legend>
        {exercicio.saidaIA.map((s, i) => (
          <label key={i} className={`opcao flex cursor-pointer items-start gap-3 ${marcados.has(i) ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/40' : ''}`}>
            <input
              type="checkbox"
              className="mt-1 size-5 accent-rose-600"
              checked={marcados.has(i)}
              disabled={bloqueado}
              onChange={() => {
                const n = new Set(marcados);
                if (n.has(i)) n.delete(i);
                else n.add(i);
                aoMudar({ tipo: 'julgue-a-ia', marcados: [...n].sort() });
              }}
            />
            <span>{s.texto}</span>
          </label>
        ))}
      </fieldset>
      {!resposta && !bloqueado && (
        <button type="button" className="ajuda link justify-self-start" onClick={() => aoMudar({ tipo: 'julgue-a-ia', marcados: [] })}>
          Acho que a IA não errou nada
        </button>
      )}
    </div>
  );
}

function MelhoreOPrompt({ exercicio, resposta, aoMudar, bloqueado }: Props<'melhore-o-prompt'>) {
  return (
    <div className="grid gap-3">
      <div className="rounded-2xl bg-slate-100 p-3 dark:bg-slate-800">
        <p className="font-bold">Prompt original:</p>
        <code className="text-rose-700 dark:text-rose-300">“{exercicio.promptOriginal}”</code>
      </div>
      <label htmlFor={`${exercicio.id}-texto`} className="rotulo">
        Seu prompt melhorado
      </label>
      <textarea
        id={`${exercicio.id}-texto`}
        className="campo min-h-40"
        disabled={bloqueado}
        value={resposta?.texto ?? ''}
        placeholder="Dê um papel, contexto, o que você quer, o formato da resposta…"
        onChange={(e) => aoMudar(e.target.value.trim() ? { tipo: 'melhore-o-prompt', texto: e.target.value } : null)}
      />
      <details className="ajuda">
        <summary className="cursor-pointer font-bold">O que um bom prompt aqui precisa ter?</summary>
        <ul className="mt-2 list-disc pl-6">
          {exercicio.criterios.map((c) => (
            <li key={c.id}>{c.descricao}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function ExercicioView(props: { exercicio: Exercicio; resposta: Resposta | null; aoMudar: (r: Resposta | null) => void; bloqueado: boolean }) {
  const { exercicio } = props;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = props as any;
  switch (exercicio.tipo) {
    case 'multipla-escolha':
      return <MultiplaEscolha {...p} />;
    case 'verdadeiro-falso':
      return <VerdadeiroFalso {...p} />;
    case 'ache-o-bug':
      return <AcheOBug {...p} />;
    case 'complete-gherkin':
      return <CompleteGherkin {...p} />;
    case 'ordene':
      return <Ordene {...p} />;
    case 'classifique':
      return <Classifique {...p} />;
    case 'julgue-a-ia':
      return <JulgueAIA {...p} />;
    case 'melhore-o-prompt':
      return <MelhoreOPrompt {...p} />;
    case 'teste-o-app':
      return <TesteOApp {...p} />;
    case 'monte-a-tabela':
      return <MonteATabela {...p} />;
    case 'pegue-a-mentira':
      return <PegueAMentira {...p} />;
  }
}

export const NOME_TIPO: Record<Exercicio['tipo'], string> = {
  'multipla-escolha': 'Múltipla escolha',
  'verdadeiro-falso': 'Verdadeiro ou falso',
  'ache-o-bug': 'Ache o bug',
  'complete-gherkin': 'Complete o Gherkin',
  ordene: 'Ordene',
  classifique: 'Classifique',
  'julgue-a-ia': 'Julgue a IA',
  'melhore-o-prompt': 'Melhore o prompt',
  'teste-o-app': 'Teste o app',
  'monte-a-tabela': 'Monte a tabela',
  'pegue-a-mentira': 'Pegue a IA na mentira',
};

/** A resposta está completa o suficiente para "Verificar"? */
export function respostaPronta(ex: Exercicio, r: Resposta | null): boolean {
  if (!r) return false;
  if (r.tipo === 'classifique' && ex.tipo === 'classifique') return ex.itens.every((i) => r.escolhas[i.texto]);
  if (r.tipo === 'complete-gherkin' && ex.tipo === 'complete-gherkin') return r.passos.length === ex.passos.length;
  if (r.tipo === 'melhore-o-prompt') return r.texto.trim().length >= 20;
  if (r.tipo === 'monte-a-tabela') return r.regras.every((x) => x.acao !== null && !x.valores.includes(null));
  return true;
}

/** Texto da resposta correta, mostrado quando o aluno erra. */
export function respostaCorretaTexto(ex: Exercicio): string {
  switch (ex.tipo) {
    case 'multipla-escolha':
      return ex.opcoes[ex.correta];
    case 'verdadeiro-falso':
      return ex.resposta ? 'Verdadeiro' : 'Falso';
    case 'ache-o-bug':
      return `Linha ${ex.linhaComBug + 1}: ${ex.linhas[ex.linhaComBug].trim()}`;
    case 'complete-gherkin':
      return ex.passos.map(chavePasso).join(' → ');
    case 'ordene':
      return ex.itens.map((t, i) => `${i + 1}. ${t}`).join('  ');
    case 'classifique':
      return ex.itens.map((i) => `${i.texto} → ${i.categoria}`).join('; ');
    case 'julgue-a-ia':
      return ex.saidaIA
        .map((s, i) => (s.temErro ? `Item ${i + 1}: ${s.porque}` : null))
        .filter(Boolean)
        .join(' ');
    case 'melhore-o-prompt':
      return `Exemplo: ${ex.exemploMelhorado}`;
    case 'teste-o-app': {
      const e = acharFalha(ex)!;
      return `um teste que falha é ${descreverEntrada(ex, e)}. O app mostra “${saidaDoApp(ex, e)}”, e a regra pede “${saidaEsperada(ex, e)}”.`;
    }
    case 'monte-a-tabela':
      return ex.regras.map((r) => `${ex.condicoes.map((c, i) => `${c} ${r.valores[i] ? 'Sim' : 'Não'}`).join(' + ')} → ${r.acao}`).join('; ');
    case 'pegue-a-mentira': {
      const c = ex.conversa.find((x) => x.mentira)!;
      return `“${c.resposta}” ${c.porque}`;
    }
  }
}
