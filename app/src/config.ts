/**
 * Configuração pública do projeto (nada secreto aqui).
 * Forks podem trocar o dono do repositório num lugar só.
 */
export const DONO_REPO = 'Icarohsilva';
export const NOME_REPO = 'bugquest-ia';
export const URL_REPO = `https://github.com/${DONO_REPO}/${NOME_REPO}`;
export const URL_DISCUSSIONS = `${URL_REPO}/discussions`;
export const URL_PAGES = `https://${DONO_REPO.toLowerCase()}.github.io/${NOME_REPO}`;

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
/** Endereço público do jogo no navegador (usado no texto de compartilhar). */
export const URL_JOGO = `${URL_PAGES}/jogar/`;
