import { createContext, useContext, type ReactNode } from 'react';

export interface ModoApontar {
  ativo: boolean;
  aoApontar: (alvo: string, nome: string) => void;
}
export const ContextoApontar = createContext<ModoApontar>({ ativo: false, aoApontar: () => {} });

/**
 * Parte do mini sistema que dá para apontar como errada. Ao apontar, o conteúdo fica
 * parado e um botão cobre a parte inteira: funciona no toque, no mouse e no teclado.
 */
export function Alvo({ id, nome, children, className = '' }: { id: string; nome: string; children: ReactNode; className?: string }) {
  const { ativo, aoApontar } = useContext(ContextoApontar);
  return (
    <div className={`relative ${className}`} data-alvo={id}>
      <div inert={ativo}>{children}</div>
      {ativo && (
        <button
          type="button"
          aria-label={`Apontar: ${nome}`}
          onClick={() => aoApontar(id, nome)}
          className="absolute -inset-1 z-10 cursor-crosshair rounded-xl border-3 border-dashed border-rose-500 bg-rose-500/10 hover:bg-rose-500/30 focus-visible:bg-rose-500/30"
        />
      )}
    </div>
  );
}
