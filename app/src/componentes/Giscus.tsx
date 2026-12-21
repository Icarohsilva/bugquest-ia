/**
 * Comentários nas lições via giscus (GitHub Discussions). Só aparece depois que o
 * mantenedor preencher app/src/config.ts (veja o README, seção "Ativar comentários").
 * O script do giscus só carrega quando o aluno clica: sem rastreamento por padrão.
 */
import { useEffect, useRef, useState } from 'react';
import { CONFIG_GISCUS, URL_DISCUSSIONS } from '../config';

export function Giscus({ termo }: { termo: string }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto || !caixa.current || !CONFIG_GISCUS.repoId) return;
    const s = document.createElement('script');
    s.src = 'https://giscus.app/client.js';
    s.async = true;
    s.crossOrigin = 'anonymous';
    const attrs: Record<string, string> = {
      'data-repo': CONFIG_GISCUS.repo,
      'data-repo-id': CONFIG_GISCUS.repoId,
      'data-category': CONFIG_GISCUS.categoria,
      'data-category-id': CONFIG_GISCUS.categoriaId,
      'data-mapping': 'specific',
      'data-term': termo,
      'data-reactions-enabled': '1',
      'data-input-position': 'top',
      'data-theme': 'preferred_color_scheme',
      'data-lang': 'pt',
    };
    for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
    caixa.current.appendChild(s);
  }, [aberto, termo]);

  return (
    <section className="cartao" aria-labelledby="titulo-galera">
      <h2 id="titulo-galera" className="text-lg font-extrabold">
        💬 Pergunte à galera
      </h2>
      {CONFIG_GISCUS.repoId ? (
        aberto ? (
          <div ref={caixa} className="mt-3" />
        ) : (
          <button type="button" className="botao-secundario mt-3" onClick={() => setAberto(true)}>
            Ver comentários desta lição
          </button>
        )
      ) : (
        <p className="ajuda mt-2">
          Dúvidas? Abra uma conversa na{' '}
          <a className="link" href={URL_DISCUSSIONS} target="_blank" rel="noreferrer">
            Praça BugQuest (GitHub Discussions)
          </a>{' '}
          citando “{termo}”.
        </p>
      )}
    </section>
  );
}
