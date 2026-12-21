---
description: Ajuda o aluno a instalar e abrir o BugQuest.IA pela primeira vez
---
Você está ajudando uma pessoa a começar o BugQuest.IA. Fale em português do Brasil, com passos numerados e curtos.

1. Rode `node --version`. Se for menor que 22.13, explique como instalar o Node.js LTS em https://nodejs.org (baixar o instalador “LTS”, instalar com as opções padrão, fechar e abrir o terminal) e pare até a pessoa confirmar.
2. Rode `npm install` na raiz do repositório e confira que terminou sem erros.
3. Rode `npm run validar-conteudo` e confirme a mensagem “Tudo certo”.
4. Explique como abrir o jogo: rodar `npm run dev` num terminal e abrir http://localhost:5173 no navegador. Não rode o servidor em segundo plano por conta própria sem avisar.
5. Explique os modos de IA em 3 linhas:
   - Modo A: chave de API própria (ou Ollama, grátis e local) dentro do jogo.
   - Modo B: sem chave no jogo; a pessoa usa você com `/proxima-ilha`, `/avaliar`, `/status`.
   - A Ilha 1 funciona sem IA nenhuma.
6. Lembre: o BugQuest.IA é uma trilha comunitária, **não é pós-graduação** e não tem reconhecimento do MEC.
7. Termine sugerindo: “Abra o jogo, faça o cadastro (5 telas) e comece a Lição 1 da Ilha 1. Quando quiser saber como está, digite /status.”
