/** Configuração pública do projeto (nada secreto aqui). */
import { DONO_REPO, NOME_REPO } from './enderecos';

export * from './enderecos';

/**
 * giscus: preencha depois de ativar o Discussions e instalar o app giscus
 * (passo a passo no README). Enquanto repoId estiver vazio, o jogo mostra
 * só o link para a Praça.
 */
export const CONFIG_GISCUS = {
  repo: `${DONO_REPO}/${NOME_REPO}`,
  repoId: 'R_kgDOWb3BwQ',
  categoria: 'Dúvidas por ilha',
  categoriaId: 'DIC_kwDOWb3Bwc4DOClL',
};

/**
 * Versão web (GitHub Pages): o jogo roda inteiro no navegador. Sem o servidor
 * local não há Claude Code (Modo B), Loja Bugada nem pasta meu-progresso/.
 * Ligada no build com VITE_MODO_WEB=1 (veja .github/workflows/placar.yml).
 */
export const MODO_WEB = import.meta.env.VITE_MODO_WEB === '1';

/**
 * Servidor do ranking do Bug do Dia e das ligas (supabase/functions). É um endereço
 * público, sem chave. Num fork, publique o seu (supabase/README.md) ou deixe vazio:
 * sem ele o jogo funciona igual, só que sem ranking.
 */
export const URL_RANKING: string = import.meta.env.VITE_URL_RANKING ?? 'https://pcibdfctbqllygdwmfhx.supabase.co/functions/v1/bug-do-dia';
export const URL_LIGAS = URL_RANKING.replace(/bug-do-dia$/, 'ligas');
