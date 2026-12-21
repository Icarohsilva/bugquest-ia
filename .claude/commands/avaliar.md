---
description: Corrige a avaliação prática de uma ilha com a rubrica pública (Modo B)
argument-hint: "[número da ilha]"
---
Corrija a avaliação prática da Ilha $ARGUMENTS.

1. Leia `meu-progresso/avaliacoes/ilha-NN-entrega.json` (NN com dois dígitos). Ele tem `enunciado`, `rubrica`, `entrega` (texto, arquivos, link, respostasDecisao) e `tentativa`. Se não existir, explique: “No jogo, abra a avaliação, preencha a entrega e clique em ‘Preparar entrega para o Claude Code’.”
2. Leia `app/src/ia/prompts/avaliador.md` e siga as instruções dele como banca avaliadora.
3. Avalie SOMENTE com a rubrica do arquivo. Considere as respostas às perguntas de decisão como prova de autoria: respostas genéricas ou incoerentes com a entrega reduzem “Uso crítico da IA” e “Comunicação”.
4. Se houver link, não presuma o conteúdo: avalie só o que foi enviado em texto e arquivos.
5. Escreva `meu-progresso/avaliacoes/ilha-NN-resultado.json` com exatamente: `notasPorCriterio` (uma nota de 0 a 10 por id de critério), `pontosFortes`, `melhorar`, `desafioExtra` e `diagnostico`.
6. Rode `npm run validar-arquivo -- correcao meu-progresso/avaliacoes/ilha-NN-resultado.json` e corrija até passar.
7. Diga ao aluno: “Volte ao jogo, na tela da avaliação, e clique em ‘Carregar resultado’.” Não diga a nota final: o jogo calcula a média ponderada.
