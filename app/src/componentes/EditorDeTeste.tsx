import type { ComponentProps } from 'react';

/** Mesma letra, largura e quebra nas duas camadas, para uma cair em cima da outra. */
const CAMADA = 'col-start-1 row-start-1 m-0 w-full min-w-0 font-mono text-base leading-6 whitespace-pre-wrap wrap-anywhere sm:text-sm sm:leading-6';
const TEXTOS = /('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/;

/**
 * Campo de código. Atrás do texto, uma camada só visual mostra o número de cada linha,
 * listras (no celular, quase toda linha quebra) e destaque nos textos entre aspas.
 * Ela também dá a altura do campo.
 */
export function EditorDeTeste({ value, ...props }: Omit<ComponentProps<'textarea'>, 'value' | 'className'> & { value: string }) {
  return (
    <div className="my-1 grid grid-cols-1">
      <div aria-hidden="true" className={`${CAMADA} pointer-events-none min-h-24 select-none`}>
        {value.split('\n').map((linha, i) => (
          <div key={i} data-n={i + 1} className="relative min-h-6 pl-7 text-transparent odd:bg-white/8 before:absolute before:left-0 before:w-5 before:text-right before:text-xs before:leading-6 before:text-slate-300 before:content-[attr(data-n)]">
            {linha.split(TEXTOS).map((t, j) =>
              j % 2 ? (
                <span key={j} className="rounded bg-uva-700">
                  {t}
                </span>
              ) : (
                t
              ),
            )}
          </div>
        ))}
      </div>
      <textarea {...props} value={value} className={`${CAMADA} relative block h-full resize-none overflow-hidden bg-transparent p-0 pl-7 text-slate-100 outline-none!`} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
    </div>
  );
}
