# Chefão da ilha

**Por quê:** dar um fechamento divertido a cada ilha e fazer a pessoa rever tudo antes da avaliação prática.

## Regras

- Abre quando todas as lições da ilha foram feitas. É opcional: não trava a avaliação nem a próxima ilha, e não entra em lições feitas nem no certificado.
- O chefão tem 10 de vida. Cada acerto tira 1; do terceiro acerto seguido em diante, tira 2.
- A pessoa tem 3 escudos. Cada erro quebra um, e o terceiro encerra a batalha. As vidas do dia não mudam.
- São sorteadas 10 perguntas, o bastante para a batalha mais longa possível (um teste confere). O sorteio passa por todas as lições, começa pelo que está na revisão e muda a cada tentativa.
- “Melhore o prompt” fica de fora: a correção justa dele depende de IA.
- Os erros vão para a revisão espaçada e contam no domínio do tópico.
- XP: 50 na primeira vitória, 10 nas revanches e 20 de bônus, uma vez, por vencer sem errar. Derrota não dá XP, mas conta como estudo do dia.
- Conquistas: primeiro chefão, vitória sem erros, 9 chefões e os 18.

## Caminhos considerados

1. **Chefão opcional entre as lições e a avaliação (escolhido).** Não muda nada para quem já tem progresso.
2. Chefão obrigatório para abrir a avaliação. Travaria quem já passou das lições.
3. Trocar a avaliação prática pelo chefão. A avaliação mede a prática e vale o certificado, então fica.

## Onde fica

- `app/src/jogo/chefao.ts`: regras, sorteio e os 18 chefões (nome, falas e aparência). Arte original em `app/src/componentes/ChefaoArte.tsx`.
- `app/src/telas/Chefao.tsx`: a tela, em `#/chefao/N`.
- `progresso.chefoes`: tentativas, dia da vitória e se já venceu sem erros. Fica só no navegador.
