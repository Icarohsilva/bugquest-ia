---
description: Publica o progresso público do aluno no Modo comunidade (abre um Pull Request)
---
Ajude o aluno a publicar o progresso no Modo comunidade. Só vai para o repositório o que ele escolheu nas Configurações do jogo.

1. Confirme que `meu-progresso/progresso.json` existe e que `config.comunidade.usuarioGithub` está preenchido. Se não estiver, peça para preencher no jogo (Configurações > Modo comunidade).
2. Rode `npm run exportar-publico`. Mostre ao aluno o conteúdo de `alunos/<usuario>/perfil.json` e `progresso.json` e pergunte se pode publicar.
3. Rode `npm run validar-conteudo` e confirme “Tudo certo”.
4. Verifique se não há segredos: nenhum arquivo em `alunos/<usuario>/` pode conter chaves (`sk-`, `ghp_`, `github_pat_`, `AIza`).
5. Publique pelo fork do aluno, com um branch novo:
   1. `git checkout -b sync-<usuario>-<data>`
   2. `git add alunos/<usuario>/`
   3. `git commit -m "chore(aluno): sincroniza progresso de <usuario>"`
   4. `git push -u origin sync-<usuario>-<data>`
   5. Abra o Pull Request para `Icarohsilva/bugquest-ia` (com `gh pr create` se o GitHub CLI estiver instalado, ou pelo link que o `git push` mostra).
6. Explique: um robô confere se o PR só mexe na pasta da pessoa, valida os arquivos e faz o merge sozinho. O placar atualiza em alguns minutos.
