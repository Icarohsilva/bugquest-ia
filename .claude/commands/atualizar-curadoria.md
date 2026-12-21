---
description: Pesquisa de novo as fontes externas de uma ilha, respeitando o orçamento
argument-hint: "[número da ilha]"
---
Atualize a curadoria da Ilha $ARGUMENTS.

1. Leia `CLAUDE.md` (regra 4: só fontes verificadas) e `app/src/ia/prompts/curador.md`.
2. Leia o orçamento e as preferências em `meu-progresso/progresso.json` (`config`).
3. Confira as fontes atuais (de `meu-progresso/ilhas/ilha-NN/conteudo.json`, se existir, ou de `curadoria/fontes-verificadas.yaml`): abra cada link e veja se ainda existe, se o preço mudou e se ainda dá certificado.
4. Pesquise alternativas novas. Inclua só o que conseguiu verificar abrindo a página.
5. Se a ilha foi gerada no Modo B, atualize o campo `fontes` de `meu-progresso/ilhas/ilha-NN/conteudo.json` e valide com `npm run validar-arquivo -- conteudo-ilha ...`.
6. Se a ilha é da comunidade (como a Ilha 1), não edite `conteudo/`. Em vez disso, mostre ao aluno as mudanças sugeridas e ofereça criar `comunidade/ilha-NN/AAAA-MM-DD-<usuario>.yaml` (schema `pesquisa-comunidade.schema.json`) para compartilhar com a comunidade.
7. Mostre uma tabela: fonte, preço, certificado, verificado em, o que mudou.
