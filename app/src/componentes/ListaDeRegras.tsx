/** As regras do mini sistema, uma por linha, com o número em destaque. */
export function ListaDeRegras({ regras }: { regras: string[] }) {
  return (
    <ol className="grid grid-cols-1 text-left">
      {regras.map((r, i) => (
        <li key={r} className="flex gap-3 border-t-2 border-slate-100 py-2 first:border-t-0 dark:border-slate-800">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-uva-100 text-sm font-extrabold text-uva-900" aria-hidden="true">
            {i + 1}
          </span>
          <span className="min-w-0 wrap-anywhere">{r}</span>
        </li>
      ))}
    </ol>
  );
}
