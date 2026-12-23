import { usePwa } from '../pwa/estado';
import { MODO_WEB, URL_PAGES, URL_REPO } from '../config';

/** Onde estão os passos para instalar o jogo no computador. */
export const URL_INSTALAR = `${URL_REPO}#instale-em-3-comandos`;

/**
 * Avisos da versão web (GitHub Pages). Na versão instalada não mostram nada.
 * - "topo": selo curto no cabeçalho.
 * - "avaliacao": a avaliação prática usa a Loja Bugada, que roda no computador.
 * - "ollama": o Ollama precisa liberar o endereço do site.
 * - "cacada": a caçada usa a Loja Bugada, que roda no computador.
 */
export function AvisoWeb({ tipo }: { tipo: 'topo' | 'avaliacao' | 'ollama' | 'cacada' }) {
  const { forma, semInternet } = usePwa();
  if (!MODO_WEB) return null;
  if (tipo === 'topo') {
    // No aplicativo e sem internet, o selo só ocuparia espaço.
    if (forma === 'instalado' || semInternet) return null;
    return (
      <a href={URL_INSTALAR} target="_blank" rel="noopener noreferrer" className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900 hover:bg-amber-200 dark:bg-amber-900/60 dark:text-amber-100" title="Seu progresso fica salvo neste navegador. Baixe o jogo completo no computador para ter a Loja Bugada e o Claude Code.">
        🌐 Versão web
      </a>
    );
  }
  if (tipo === 'ollama') {
    return (
      <p className="ajuda md:col-span-2">
        Na versão web, o Ollama precisa liberar este site. Feche o Ollama e abra de novo pelo terminal com: <code>OLLAMA_ORIGINS={new URL(URL_PAGES).origin} ollama serve</code>
      </p>
    );
  }
  if (tipo === 'cacada') {
    return (
      <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100" role="note">
        <p className="font-extrabold">A caçada acontece no jogo instalado</p>
        <p>A Loja Bugada roda no seu computador. Para caçar:</p>
        <ol className="mt-1 list-decimal pl-6">
          <li>
            Siga os 3 comandos de instalação no{' '}
            <a className="link" href={URL_INSTALAR} target="_blank" rel="noopener noreferrer">
              README do projeto
            </a>
            .
          </li>
          <li>Aqui na versão web, abra Configurações e clique em “Exportar backup”. No jogo instalado, clique em “Importar backup” com esse arquivo.</li>
          <li>No jogo instalado, abra a Caçada na Loja Bugada pelo mapa.</li>
        </ol>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100" role="note">
      <p className="font-extrabold">Você está na versão web</p>
      <p>A avaliação prática usa a Loja Bugada, que roda no seu computador, e o Modo B usa o Claude Code no terminal. Para fazer tudo:</p>
      <ol className="mt-1 list-decimal pl-6">
        <li>
          Siga os 3 comandos de instalação no{' '}
          <a className="link" href={URL_INSTALAR} target="_blank" rel="noopener noreferrer">
            README do projeto
          </a>
          .
        </li>
        <li>Aqui na versão web, abra Configurações e clique em “Exportar backup”. No jogo instalado, abra Configurações e clique em “Importar backup” com esse arquivo.</li>
        <li>Volte a esta avaliação: seu progresso estará lá.</li>
      </ol>
      <p className="mt-1">Se você usa uma chave de API (Modo A), dá para enviar a entrega daqui mesmo.</p>
    </div>
  );
}
