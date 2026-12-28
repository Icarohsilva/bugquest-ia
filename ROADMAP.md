# Roadmap

## ✅ Versão 0.1 (MVP, dezembro de 2026)

- Jogo local: onboarding em 5 telas, mapa da trilha, 11 tipos de exercício, vidas, ofensiva com congelamento, conquistas, revisão espaçada, níveis e liga semanal.
- Ilhas 1 a 18 completas (111 lições, 908 exercícios, avaliação prática e certificado em cada uma).
- Camada de IA: Anthropic (com pesquisa na web), Ollama, OpenAI e Gemini; lições de reforço sobre os tópicos fracos e atualização de fontes das ilhas oficiais, com estimativa de custo antes de gerar.
- Lição de reaquecimento personalizada por tópico fraco, com lições de reforço geradas por IA.
- Modo B: `CLAUDE.md`, `AGENTS.md` e comandos em `.claude/commands/`.
- Loja Bugada com 17 defeitos plantados e gabarito codificado.
- Modo comunidade: sincronização por PR, merge automático validado, placar e verificação de certificados no GitHub Pages, Praça.
- CI com lint, testes unitários, e2e e acessibilidade (axe-core).
- Versão web no GitHub Pages (`/jogar/`), sem instalar, com prévia de link para redes sociais.
- Ligas da semana, opcionais: só com um apelido, sem GitHub, a pessoa disputa com quem está na mesma temporada da trilha, com pódio da semana passada na Praça e no placar.
- Jogo instalável (PWA): ícone na tela inicial do celular ou do computador, abre sem internet e avisa quando há versão nova.
- Bug do Dia: um desafio por dia igual para todo mundo, sem cadastro. “Ache os bugs” em 6 mini sistemas (nenhum bug se repete em 3 semanas), 7 erros na quarta e no sábado (4 telas com 14 diferenças), escreva o teste na sexta (Playwright ou Cypress, 32 semanas sem repetir), perguntas na segunda, imagem do resultado, cronômetro e ranking online opcional com apelido. `npm run post-do-dia` gera o texto e a imagem para divulgar qualquer dia ([desenho](docs/superpowers/specs/2026-12-23-bug-do-dia-imersivo-design.md)).
- Primeira lição sem cadastro: quem chega pelo link faz a lição 1 e o progresso fica guardado quando se cadastra.
- Caçada na Loja Bugada: placar com os defeitos ainda escondidos como “???”, relatos conferidos pela IA (chave própria ou Claude Code) ou pela honra.
- Chefão no fim de cada ilha: 18 vilões, um por tema. Cada acerto tira vida, três seguidos viram golpe crítico e três erros encerram a batalha. É opcional e não gasta vidas ([desenho](docs/superpowers/specs/2026-12-23-chefao-da-ilha-design.md)).
- Mapa vivo: um cenário ilustrado por ilha, caminho animado com o Bugo navegando de barco até a ilha nova, e mascote que evolui a cada nível. Dá para pausar as animações.
- Duelo por link no modo relâmpago: mesmas perguntas, com o “fantasma” de quem desafiou, placar e revanche, sem servidor.
- Exercícios interativos: testar um mini app com defeito, montar uma tabela de decisão e pegar uma IA na mentira.
- Modo relâmpago: 60 segundos de verdadeiro ou falso com as afirmações das lições, sem cadastro, com recorde, conquistas e texto para desafiar os amigos.
- Conquistas secretas: 5 bugs escondidos no próprio BugQuest (URL, console, estresse, valor-limite e injeção de script), com galeria de conquistas no Mentor.
- Cartão de conquista em imagem (1080x1350, formato do LinkedIn) com o texto do post pronto, para baixar ou compartilhar do celular.

## 🔜 Próximos passos

### Conteúdo
1. Revisão humana das 18 ilhas, conferindo nas fontes oficiais os trechos escritos sem verificação (leis, normas e listas OWASP), e inclusão dessas fontes na curadoria.
2. Mini-desafio de código executável no navegador (sandbox com Web Worker).
3. Mais 2 apps de referência: uma API de banco fictício e um chatbot RAG com defeitos.

### Avaliação
4. **Revisão por pares**: cada entrega aprovada pode receber revisão de 2 pessoas da comunidade, valendo XP para quem revisa.
5. Banca de calibração: comparar notas da IA com notas humanas em entregas de exemplo (evals ao vivo no CI mensal).
6. Leitura de PDF e imagem nas entregas (extração de texto local).

### Comunidade
7. Votação de desafios por reações nas Discussions, com contagem automática.
8. Mentoria entre alunos (quem terminou a temporada ajuda quem está começando).
9. Tradução para espanhol.

### Engajamento (do brainstorm de dezembro de 2026)
10. Cartão em imagem para quem sobe ao pódio da liga da semana.

### Plataforma
11. Lembrete diário do Bug do Dia por notificação, para quem pedir (precisa de um servidor que guarde o endereço de envio de cada aparelho).
12. Tema de alto contraste e modo dislexia.
13. Exportar o portfólio do aluno como site estático.

## Ideias em aberto

Abra uma Discussion na categoria “Ideias” com a sua sugestão. As mais votadas entram aqui.
