# Bug do Dia imersivo: desenho

Data: 2026-12-23. Situação: **aprovado em 23/12**, com 6 mini sistemas e o ranking no projeto Supabase de jogos do mantenedor. As 4 etapas foram construídas.

## Por quê

O Bug do Dia de hoje é um questionário: 5 perguntas tiradas das lições, sem tempo e sem ninguém do outro lado. A ideia é que a pessoa goste, volte amanhã e queira mostrar o resultado. O mantenedor vai divulgar o desafio novo no LinkedIn toda manhã.

**Deu certo se:** a pessoa entende o que fazer em 10 segundos, termina em 2 a 3 minutos, vê sua posição na hora e tem um motivo para voltar no dia seguinte.

**Não queremos:** cadastro obrigatório, desafio longo, prêmio (atrai trapaça), nem copiar nome, visual ou regras de um jogo existente.

## O que o mantenedor pediu

- Desafios em que a pessoa mexe e testa: achar bugs num sistema ou joguinho, estilo 7 erros, e perguntas.
- Às vezes, escrever um caso de teste em Playwright ou Cypress.
- Cronômetro, apelido e ranking dos mais rápidos, com a posição da pessoa.
- Ranking que aparece na hora, com banco online (escolhido em 23/12).

O que vem a seguir são propostas para atender a esses pedidos.

## Como fica para quem joga

```
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ 🐞 Bug do Dia #9             │   │ ⏱ 0:47      🐞 1/3    +10 s  │
│ Hoje: ACHE OS BUGS           │   │ ┌──────────────────────────┐ │
│ "Carrinho da cafeteria"      │   │ │ Café       2x   R$ 10,00 │ │
│ 3 bugs escondidos · ~2 min   │   │ │ Bolo       1x   R$  8,00 │ │
│                              │   │ │ Cupom [ CAFE10 ] Aplicar │ │
│ Apelido [ ana_qa         ]   │   │ │ Total           R$ 20,00 │ │
│ [ Jogar valendo ranking ]    │   │ └──────────────────────────┘ │
│   Jogar sem ranking          │   │ 📋 Como deveria funcionar    │
│ 🔥 4 dias seguidos           │   │ [ 🐞 Achei um bug ]          │
└──────────────────────────────┘   └──────────────────────────────┘

┌──────────────────────────────┐
│ 3 de 3 em 1:42               │
│ 12º de 87 hoje               │
│  1º  leo.qa      3/3  0:58   │
│  2º  marina      3/3  1:03   │
│  …                           │
│ 12º  ana_qa      3/3  1:42 ← │
│ [ Compartilhar ] [ Imagem ]  │
│ Amanhã: ESCREVA O TESTE      │
│ Próximo em 09:12:44          │
└──────────────────────────────┘
```

Os números são exemplos. O jogo nunca mostra jogadores inventados: sem ninguém no ranking, a tela diz "Você é a primeira pessoa de hoje".

## Os quatro formatos

| Formato | O que a pessoa faz | Termina quando |
| --- | --- | --- |
| **Ache os bugs** | Usa um mini sistema ou joguinho que funciona, com 3 bugs. Aperta "Achei um bug", toca no que está errado e escolhe, entre 3 frases, o que acontece. | Achou os 3 ou desistiu |
| **7 erros** | Compara a tela com a especificação ao lado e toca nas 7 diferenças (texto, valor, ordem, campo a mais, estado errado). | Achou os 7 ou desistiu |
| **Escreva o teste** | Completa um teste em estilo Playwright ou Cypress e roda numa simulação. O teste vale quando **passa na versão certa e falha na versão com bug**. | O teste vale ou desistiu |
| **Perguntas rápidas** | O formato atual, 5 perguntas, agora com tempo. | Respondeu as 5 |

Agenda fixa por semana, para criar expectativa: segunda, perguntas; terça, quinta e domingo, ache os bugs; quarta e sábado, 7 erros; sexta, escreva o teste. Enquanto um formato não existe, o dia dele usa "Ache os bugs". "Escreva o teste" estreia em 25/12/2026 e os 7 erros em 26/12/2026.

### De onde vêm os desafios

Cada mini sistema é escrito uma vez com cerca de 10 bugs que ligam e desligam separadamente. A data sorteia o sistema e os bugs do dia, como já acontece hoje com as perguntas. Com 10 bugs, um sistema rende 120 trios, então não é preciso escrever um desafio por dia. O mesmo sistema não aparece em dois dias seguidos do formato.

Primeiros seis: carrinho de cafeteria, formulário de cadastro, caixa eletrônico, bilheteria de cinema e dois joguinhos originais, Pega-Estrela e o do robô. Os dois jogos são por jogada, e não por tempo, para funcionarem com teclado e leitor de tela. A agenda passa pelos 6 antes de repetir, e nenhum bug se repete nas 3 primeiras semanas. Um teste automático garante que cada bug muda o comportamento e que, com todos desligados, o sistema segue a especificação.

Os 7 erros têm 4 telas (ingresso, pedido, previsão do tempo e podcast), cada uma com 14 diferenças em pedaços separados: 7 saem num dia e as outras 7 na volta da tela, então nada se repete em 4 semanas. Nenhuma diferença é só de cor.

### Escreva o teste: o limite

O Playwright e o Cypress de verdade não rodam dentro de uma página. O jogo entende um conjunto pequeno de comandos, lidos por um interpretador próprio, sem executar código livre:

- Playwright: `getByRole`, `getByLabel`, `getByText`, `click`, `fill`, `check`, `toBeVisible`, `toHaveText`, `toHaveCount`, `toBeDisabled`.
- Cypress: `cy.get`, `cy.contains`, `click`, `type`, `should` com as mesmas verificações.

A tela diz que é uma simulação. O teste já vem começado e, no celular, botões inserem os comandos.

## Tempo e pontuação

- O tempo vai do clique em jogar até o fim. Recarregar a página não zera.
- Apontar errado soma 10 segundos.
- Ordem do ranking: mais acertos, depois menor tempo (com as penalidades), depois quem terminou antes.
- Vale a primeira partida do dia em cada navegador. Depois dela, a pessoa vê as respostas.
- Partida com mais de 30 minutos, ou sem nenhum acerto, termina fora do ranking.
- O dia vira à meia-noite de Brasília para todo mundo. Hoje vira no horário do aparelho, o que daria rankings diferentes.
- XP, sequência e conquistas continuam. O histórico já salvo é mantido.

## Ranking

### Alternativas consideradas

1. **Banco online (escolhida):** posição na hora e tempo medido pelo servidor. Exige uma exceção na regra de privacidade e um serviço no ar.
2. **Pelo GitHub:** sem servidor, mas exige conta, demora minutos e o tempo é declarado pelo navegador.
3. **Só entre amigos, por link:** sem servidor, mas sem posição geral.

### Como funciona

1. Ao clicar em "Jogar valendo ranking", o jogo avisa o servidor, que anota a hora e devolve um código da partida.
2. No fim, o jogo manda o código, os acertos e os erros. O servidor calcula o tempo e devolve a posição e os 10 primeiros.
3. O servidor sorteia o desafio do dia com o mesmo código do jogo e confere se os acertos existem naquele dia.

O site fala só com uma função do Supabase, sem nenhuma chave no código. As tabelas ficam num esquema próprio (`bugquest`), fora da API pública, e cada consulta da função roda com um papel de banco que só enxerga esse esquema. O código da função e as migrações ficam no repositório.

### O que é guardado

Apelido, dia, tempo, acertos, erros, horários de início e fim, e um código aleatório da partida. Nada disso é enviado por quem joga sem ranking. As linhas são apagadas depois de 90 dias (a faxina roda quando alguém começa uma partida), e "Tirar meu nome do ranking" apaga na hora. Não guardamos IP nas nossas tabelas, mas o provedor registra dados técnicos da conexão, e o aviso na tela diz isso.

### Trapaça e abuso

O ranking dificulta a trapaça, mas não impede. O código é aberto, então dá para ler as respostas, e trocar de navegador permite jogar de novo. O servidor recusa tempo impossível (mínimo por formato), partida repetida, dia errado e excesso de pedidos. Por isso não há prêmio.

Apelido: 2 a 20 letras, números, ponto, traço ou sublinhado, com lista de palavras bloqueadas. O mantenedor pode ocultar uma linha pelo painel do Supabase.

### Se o servidor cair

O jogo continua: a pessoa joga, vê seu tempo e lê "Ranking fora do ar agora". O Supabase gratuito pausa projetos com pouca atividade em 7 dias; o painel permite religar.

## Mudança na regra de privacidade

README, CLAUDE.md e AGENTS.md passam a dizer:

> Os dados do aluno ficam na máquina dele por padrão. Não há telemetria. **Única exceção:** quem escolhe "Jogar valendo ranking" no Bug do Dia envia apelido, tempo, acertos e erros para o ranking, e pode apagar quando quiser.

## Para divulgar

- O resultado para compartilhar ganha tempo e posição: "Bug do Dia #9 · 3/3 em 1:42 · 12º hoje", sem revelar os bugs.
- Imagem do resultado no formato do cartão de conquista (1080x1350).
- `npm run post-do-dia -- 2026-12-30` gera o texto e a imagem do post de qualquer dia, sem spoiler, para preparar a semana de uma vez (`-- 2026-12-28 --dias 7`). Os arquivos ficam em `posts/`, fora do git, e nada é publicado sozinho.

## Acessibilidade

Dá para apontar bugs só com o teclado. O cronômetro não é lido a cada segundo. "Jogar sem ranking" esconde o cronômetro para quem preferir. As verificações do axe continuam nos testes.

## Etapas

Cada uma vai para o ar sozinha, com testes:

1. **Ache os bugs + cronômetro + ranking**, com os 6 sistemas, a regra de privacidade nova e as perguntas com tempo.
2. **7 erros** e a imagem do resultado.
3. **Escreva o teste** (Playwright e Cypress).
4. **Post do dia** por comando.

## Fica a critério de quem constrói

Textos dos bugs, visual dos mini sistemas, nomes internos, forma do cache do ranking e valores exatos do tempo mínimo por formato.
