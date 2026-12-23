import { useEffect, useRef, type ReactNode } from 'react';

/** Título que recebe o foco ao aparecer: quem usa teclado ou leitor de tela segue dali. */
export function TituloComFoco({ id, className, children }: { id?: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1 id={id} ref={ref} tabIndex={-1} className={`${className} outline-none`}>
      {children}
    </h1>
  );
}
