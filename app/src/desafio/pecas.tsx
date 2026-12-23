import type { ComponentProps, ReactNode } from 'react';

export const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Botão pequeno usado dentro dos mini sistemas. */
export function Tecla({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border-2 border-slate-300 bg-white px-3 font-bold text-slate-900 hover:bg-uva-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${className}`}
      {...props}
    />
  );
}

/** Linha "nome ........ valor". `teste` é o data-testid do valor. */
export function Linha({ nome, valor, forte, teste }: { nome: ReactNode; valor: ReactNode; forte?: boolean; teste?: string }) {
  return (
    <p className={`flex justify-between gap-3 py-1 ${forte ? 'text-lg font-extrabold' : ''}`}>
      <span>{nome}</span>
      <span className="font-mono font-bold" data-testid={teste}>
        {valor}
      </span>
    </p>
  );
}
