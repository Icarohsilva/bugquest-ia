import { useEffect } from 'react';
import { Mascote } from '../componentes/Mascote';
import { useJogo } from '../estado/loja';

/** Endereço que não existe no jogo. Achar esta página é um dos bugs escondidos. */
export function TelaNaoEncontrada() {
  const acharSegredo = useJogo((s) => s.acharSegredo);
  useEffect(() => acharSegredo('segredo-url'), [acharSegredo]);
  return (
    <section className="cartao grid justify-items-center gap-3 text-center" aria-labelledby="nao-encontrada">
      <Mascote humor="pensando" tamanho={120} />
      <h1 id="nao-encontrada" className="titulo-tela">
        Página não encontrada
      </h1>
      <p>
        Esse endereço não existe no BugQuest. Testar URLs inválidas é um bom hábito de QA: o sistema deveria responder assim, com uma página clara e um caminho de volta.
      </p>
      <a className="botao-primario" href="#/">
        Voltar para a trilha
      </a>
    </section>
  );
}
