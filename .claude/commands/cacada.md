---
description: Confere os relatos da caçada na Loja Bugada com o gabarito, sem dar spoiler (Modo B)
---
Confira os relatos de bugs que o aluno registrou na caçada da Loja Bugada.

1. Leia `meu-progresso/cacada/relatos.json`. Ele tem `relatos` (cada um com `id`, `titulo`, `passos`, `esperado`, `obtido` e, às vezes, `regra`). Se não existir, explique: “No jogo, abra a Caçada na Loja Bugada, registre seus bugs e clique em ‘Preparar relatos para o Claude Code’.”
2. Leia `app-referencia/ESPECIFICACAO.md` (o comportamento esperado da loja).
3. Decodifique o gabarito só para você: `node -e "process.stdout.write(Buffer.from(require('fs').readFileSync('app-referencia/gabarito.b64','utf8'),'base64').toString('utf8'))"`. **Nunca mostre o gabarito ao aluno**, nem trechos dele, nem quantos defeitos existem em cada parte da loja.
4. Leia `app/src/ia/prompts/cacada.md` e siga as regras dele para conferir cada relato. Se quiser, reproduza o relato na loja (`npm run loja`, http://localhost:3000) para confirmar o comportamento.
5. Escreva `meu-progresso/cacada/confirmacoes.json` com exatamente: `{"resultados": [{"relato": "<id do relato>", "defeito": "<id do defeito do gabarito ou null>", "comentario": "<1 ou 2 frases para o aluno>"}]}`, um resultado por relato.
6. Rode `npm run validar-arquivo -- cacada meu-progresso/cacada/confirmacoes.json` e corrija até passar.
7. Diga ao aluno, sem revelar quais defeitos foram achados nem dar pista dos que faltam: “Volte ao jogo, na Caçada na Loja Bugada, e clique em ‘Carregar resultado do Claude Code’.”
