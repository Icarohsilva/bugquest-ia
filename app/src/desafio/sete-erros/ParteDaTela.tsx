import type { Parte } from './tipos';

const CAIXA = 'inline-flex size-4 shrink-0 items-center justify-center rounded border-2 border-current text-[10px] leading-none font-extrabold';

/** Desenho de um pedaço da tela. Quem usa cuida do texto para leitor de tela. */
export function DesenhoDaParte({ parte: p }: { parte: Parte }) {
  switch (p.tipo) {
    case 'titulo':
      return <span className="text-base leading-tight font-extrabold">{p.texto}</span>;
    case 'forte':
      return <span className="font-extrabold whitespace-nowrap">{p.texto}</span>;
    case 'icone':
      return <span className="text-lg leading-none">{p.texto}</span>;
    case 'selo':
      return <span className="rounded-full bg-uva-100 px-2 py-0.5 text-xs font-extrabold whitespace-nowrap text-uva-900 dark:bg-uva-900 dark:text-uva-100">{p.texto}</span>;
    case 'botao':
      return (
        <span
          className={`flex min-h-8 w-full items-center justify-center rounded-lg border-2 px-1 text-center font-extrabold ${
            !p.ligado ? 'border-dashed border-slate-500 bg-slate-200 text-slate-600 line-through dark:bg-slate-700 dark:text-slate-300' : p.destaque ? 'border-uva-700 bg-uva-700 text-white' : 'border-slate-400 dark:border-slate-500'
          }`}
        >
          {p.texto}
        </span>
      );
    case 'opcao':
      return <span className={`flex min-h-7 w-full items-center justify-center rounded-lg border-2 px-1 ${p.ligado ? 'border-uva-700 font-extrabold dark:border-uva-300' : 'border-transparent bg-slate-100 dark:bg-slate-800'}`}>{p.ligado ? `● ${p.texto}` : p.texto}</span>;
    case 'caixa':
      return (
        <span className="flex items-center gap-1.5 leading-tight">
          <span className={CAIXA}>{p.ligado ? '✓' : ''}</span>
          {p.texto}
        </span>
      );
    case 'campo':
      return (
        <span className="flex w-full items-center gap-2">
          {p.texto}
          <span className="flex-1 rounded-md border-2 border-slate-300 px-2 dark:border-slate-600">{p.valor}</span>
        </span>
      );
    case 'linha':
      return (
        <span className={`flex w-full justify-between gap-2 ${p.destaque ? 'font-extrabold' : ''}`}>
          <span>{p.texto}</span>
          <span className="font-mono font-bold">{p.valor}</span>
        </span>
      );
    case 'barra':
      return (
        <span className="flex w-full items-center gap-2">
          {p.texto}
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <span className="block h-full bg-uva-600" style={{ width: `${p.n}%` }} />
          </span>
          <span className="font-mono font-bold">{p.n}%</span>
        </span>
      );
    case 'estrelas':
      return <span className="tracking-wide">{'★'.repeat(p.n ?? 0) + '☆'.repeat(5 - (p.n ?? 0))}</span>;
    default:
      return <span className="leading-tight">{p.texto}</span>;
  }
}

/** Estes ficam do tamanho do conteúdo; os outros dividem o espaço da fileira. */
const JUSTOS: ReadonlySet<Parte['tipo']> = new Set(['icone', 'selo', 'forte', 'estrelas']);
export const larguraDaParte = (p: Parte) => (JUSTOS.has(p.tipo) ? 'flex-none' : 'min-w-0 flex-1');
