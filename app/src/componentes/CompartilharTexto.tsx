import { useState, type ReactNode } from 'react';

/** Botões para compartilhar ou copiar um resultado, com o texto à vista. `children`: botões extras. */
export function CompartilharTexto({ texto, url, children }: { texto: string; url: string; children?: ReactNode }) {
  const [aviso, setAviso] = useState('');

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso('Resultado copiado! Cole no LinkedIn, no WhatsApp ou onde quiser.');
    } catch {
      setAviso('Não consegui copiar sozinho. Selecione o texto abaixo e copie com Ctrl+C.');
    }
  }

  async function compartilhar() {
    if (navigator.share) {
      try {
        await navigator.share({ text: texto });
        return;
      } catch {
        // A pessoa cancelou ou o navegador recusou: cai para copiar.
      }
    }
    await copiar();
  }

  return (
    <>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="botao-primario" onClick={compartilhar}>
          Compartilhar resultado
        </button>
        <button type="button" className="botao-secundario" onClick={copiar}>
          Copiar texto
        </button>
        {children}
        <a className="botao-secundario" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">
          Postar no LinkedIn
        </a>
      </div>
      <p role="status" className="ajuda min-h-5">
        {aviso}
      </p>
      <pre className="w-full max-w-md rounded-2xl bg-slate-100 wrap-anywhere p-3 text-left text-sm whitespace-pre-wrap dark:bg-slate-800" aria-label="Texto para compartilhar">
        {texto}
      </pre>
    </>
  );
}
