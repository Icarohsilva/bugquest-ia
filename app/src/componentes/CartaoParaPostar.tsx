import { useEffect, useRef, useState } from 'react';
import { ALTURA_CARTAO, LARGURA_CARTAO } from '../jogo/cartao';
import { baixarBlob, svgParaBlob } from './imagem';

interface Props {
  /** O que está no cartão, para o título e para leitor de tela. */
  nome: string;
  svg: string;
  /** Texto do post que acompanha a imagem. */
  texto: string;
  arquivo: string;
  /** Nível do título, conforme o lugar da página. */
  nivel?: 'h2' | 'h3';
  aoFechar: () => void;
}

/** Prévia de um cartão, com baixar, compartilhar e copiar o texto do post. */
export function CartaoParaPostar({ nome, svg, texto, arquivo, nivel: Titulo = 'h3', aoFechar }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    titulo.current?.focus();
    titulo.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  }, [arquivo]);

  const png = () => svgParaBlob(svg, LARGURA_CARTAO, ALTURA_CARTAO);

  async function baixar() {
    try {
      baixarBlob(arquivo, await png());
      setAviso('Imagem baixada. Agora é só anexar no post.');
    } catch (e) {
      setAviso((e as Error).message);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso('Texto do post copiado!');
    } catch {
      setAviso('Não consegui copiar sozinho. Abra "Ver o texto do post", selecione e copie.');
    }
  }

  // No celular, o botão Compartilhar abre direto o LinkedIn, o WhatsApp etc. com a imagem.
  const podeCompartilhar = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], arquivo, { type: 'image/png' })] });
  async function compartilhar() {
    try {
      await navigator.share({ files: [new File([await png()], arquivo, { type: 'image/png' })], text: texto });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setAviso('Não deu para compartilhar daqui. Baixe a imagem e copie o texto.');
    }
  }

  return (
    <section className="grid gap-3 rounded-2xl border-2 border-uva-300 bg-uva-50 p-4 dark:bg-violet-950/40" aria-labelledby="cartao-para-postar">
      <Titulo id="cartao-para-postar" ref={titulo} tabIndex={-1} className="text-lg font-extrabold outline-none">
        📸 Cartão para postar: {nome}
      </Titulo>
      <div className="mx-auto w-full max-w-xs overflow-hidden rounded-2xl shadow-lg" role="img" aria-label={`Prévia do cartão: ${nome}`} dangerouslySetInnerHTML={{ __html: svg.replace(`width="${LARGURA_CARTAO}" height="${ALTURA_CARTAO}"`, 'width="100%" height="auto"').replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"') }} />
      <ol className="list-decimal space-y-1 pl-6 text-sm">
        <li>Baixe a imagem{podeCompartilhar ? ' ou toque em Compartilhar' : ''}.</li>
        <li>Copie o texto do post (ele já traz o link do jogo).</li>
        <li>No LinkedIn, clique em “Começar publicação”, anexe a imagem e cole o texto.</li>
      </ol>
      <div className="flex flex-wrap gap-2">
        {podeCompartilhar && (
          <button type="button" className="botao-primario" onClick={() => void compartilhar()}>
            Compartilhar
          </button>
        )}
        <button type="button" className={podeCompartilhar ? 'botao-secundario' : 'botao-primario'} onClick={() => void baixar()}>
          Baixar imagem
        </button>
        <button type="button" className="botao-secundario" onClick={() => void copiar()}>
          Copiar texto do post
        </button>
        <button type="button" className="botao-secundario" onClick={aoFechar}>
          Fechar
        </button>
      </div>
      <p role="status" className="text-sm font-bold">
        {aviso}
      </p>
      <details className="text-sm">
        <summary className="cursor-pointer font-bold">Ver o texto do post</summary>
        <pre className="mt-2 rounded-xl bg-white p-3 whitespace-pre-wrap dark:bg-slate-900">{texto}</pre>
      </details>
    </section>
  );
}
