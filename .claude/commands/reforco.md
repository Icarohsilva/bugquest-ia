---
description: Gera lições de reforço sobre os seus tópicos fracos de uma ilha (Modo B)
argument-hint: "[número da ilha]"
---
Gere as lições de reforço da Ilha $ARGUMENTS do BugQuest.IA para este aluno. O reforço fica ao lado do conteúdo oficial da ilha e nunca o substitui. Se nenhum número foi informado, pergunte qual ilha o aluno quer reforçar.

1. Leia `CLAUDE.md` e respeite as regras inegociáveis. Leia também `app/src/ia/prompts/reforco.md` e siga as instruções dele como se fossem para você.
2. Leia a ilha em `conteudo/grade.yaml` (objetivos e `topicosObrigatorios`) e, como exemplo de formato e tom, `conteudo/base/ilha-01/licao-01.yaml`.
3. Leia `meu-progresso/progresso.json` e calcule os tópicos fracos da ilha: os tópicos de `progresso.topicos` com domínio abaixo de 60%. Se nenhum tópico estiver abaixo de 60%, ou ainda não houver dados, guarde os de menor domínio para sugerir ou deixe o aluno escolher entre os `topicosObrigatorios`. Se o arquivo não existir, peça para a pessoa abrir o jogo com `npm run dev` uma vez e terminar o cadastro.
4. Pergunte ao aluno quais 1 ou 2 tópicos reforçar, sugerindo os fracos (ou, se não houver nenhum, os de menor domínio; sem dados, mostre a lista para o aluno escolher). Só aceite tópicos da lista `topicosObrigatorios` da ilha. Nunca mais de 2.
5. Gere `meu-progresso/ilhas/ilha-NN/reforco.json` (NN com dois dígitos), seguindo `conteudo/schemas/reforco-ilha.schema.json`:
   - 1 lição por tópico escolhido, com 8 a 10 exercícios cada;
   - ids de lição começando com `reforco-`, e ids de exercício que não repetem os da ilha oficial;
   - exemplos em sistemas fictícios (biblioteca, clínica, agenda, livraria), nunca com a Loja Bugada;
   - `geradoEm` com a data e a hora atuais em ISO 8601 (rode `date -u +%Y-%m-%dT%H:%M:%S.000Z` e use o resultado);
   - tudo em português do Brasil.
6. Rode `npm run validar-arquivo -- reforco meu-progresso/ilhas/ilha-NN/reforco.json` e corrija o arquivo até passar.
7. Diga ao aluno, em passos numerados:
   1. Volte ao jogo.
   2. No mapa, clique na Ilha N (troque N pelo número da ilha) e depois clique em “Carregar arquivos do Claude Code”.
   3. Confirme que as lições de reforço aparecem na ilha.
