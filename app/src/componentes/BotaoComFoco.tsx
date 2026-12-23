import { useEffect, useRef, type ComponentProps } from 'react';

/** Botão que recebe o foco ao aparecer (para quem navega pelo teclado), sem usar autoFocus. */
export function BotaoComFoco(props: ComponentProps<'button'>) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return <button type="button" ref={ref} {...props} />;
}
