---
description: Gera o conteúdo de uma ilha (lições, exercícios, avaliação e curadoria) no Modo B
argument-hint: "[número da ilha, ex.: 2]"
---
Gere o conteúdo da Ilha $ARGUMENTS do BugQuest.IA para este aluno. Se nenhum número foi informado, descubra a próxima ilha liberada lendo `meu-progresso/progresso.json` (a primeira ilha sem avaliação aprovada, depois da última aprovada).

## 1. Contexto

1. Leia `CLAUDE.md` e respeite as regras inegociáveis.
2. Leia a ilha em `conteudo/grade.yaml` (objetivos e `topicosObrigatorios`). Se a ilha ainda não estiver liberada (avaliação da anterior não aprovada), avise e pare.
3. Leia `meu-progresso/progresso.json`: `perfil` (nível, objetivo), `config.orcamentoPorIlha`, `config.idiomaFontes`, `config.aceitaSemCertificado`. Se o arquivo não existir, peça para a pessoa abrir o jogo com `npm run dev` uma vez e terminar o cadastro.
4. Leia como exemplo de formato e tom: `conteudo/base/ilha-01/licao-01.yaml` e `conteudo/base/ilha-01/ilha.yaml`.
5. Leia os prompts `app/src/ia/prompts/curador.md` e `app/src/ia/prompts/gerador-ilha.md`. Siga as instruções deles como se fossem para você.

## 2. Curadoria (fontes externas)

1. Reaproveite primeiro `curadoria/fontes-verificadas.yaml` e as fontes de `comunidade/ilha-NN/*.yaml` com `verificadoEm` de até 60 dias.
2. Pesquise na web fontes atuais para os tópicos da ilha. Prioridade: grátis com certificado, depois grátis, depois pago barato dentro do orçamento.
3. **Abra cada link** para confirmar que existe, o preço atual e se há certificado. Se não conseguir confirmar, não inclua. Nunca invente URL, preço ou curso.
4. A soma dos preços das fontes pagas não pode passar do orçamento da ilha.
5. Cada fonte segue o schema `conteudo/schemas/fonte.schema.json` (com `verificadoEm` = data de hoje).

## 3. Conteúdo

Escreva `meu-progresso/ilhas/ilha-NN/conteudo.json` (NN com dois dígitos) seguindo `conteudo/schemas/conteudo-ilha.schema.json`:
- `origem: "gerado-ia"`, `modelo` com o nome do modelo que você está usando, `geradoEm` com data e hora ISO.
- 6 a 8 lições, cada uma com 8 a 12 exercícios misturando pelo menos 3 tipos.
- Cubra **todos** os `topicosObrigatorios` da ilha (use os mesmos `id` no campo `topico`).
- Avaliação prática: estudo de caso sobre a Loja Bugada, com `variaveis` sorteáveis e 2 a 3 `perguntasDecisao`, `rubrica: "padrao"`.
- Texto 100% original, em PT-BR, exemplos brasileiros, tom acolhedor.

## 4. Validação

1. Rode `npm run validar-arquivo -- conteudo-ilha meu-progresso/ilhas/ilha-NN/conteudo.json`.
2. Corrija e repita até aparecer “✔ … é um conteudo-ilha válido”.

## 5. Fechamento

Diga ao aluno, em passos:
1. Volte ao jogo (http://localhost:5173) e abra a Ilha NN.
2. Clique em “Carregar arquivos do Claude Code”.
3. Confirme que as lições apareceram.

Informe também quantas fontes externas entraram, quanto custam no total e quais têm certificado.
