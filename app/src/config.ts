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
  // Categoria "General" por enquanto. Para trocar por "Dúvidas por ilha",
  // crie a categoria nas Discussions e copie o novo ID em https://giscus.app.
  categoria: 'General',
  categoriaId: 'DIC_kwDOWb3Bwc4DOCgu',
};
