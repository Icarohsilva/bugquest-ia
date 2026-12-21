# BugQuest.IA: design do MVP

## Intenção

Um jogo local, gratuito e em PT-BR que guia uma pessoa por 12 meses de estudo em Testes de Software com IA, com conteúdo atualizado por IA, avaliações práticas e uma comunidade sem servidor próprio. É uma trilha comunitária, não uma pós-graduação.

## Decisões

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Arquitetura | SPA local (Vite + React + TS), sem backend | Custo zero e dados na máquina do aluno |
| Estado | Zustand + IndexedDB; espelho JSON em `meu-progresso/` via plugin do Vite | Persistência no navegador e arquivos legíveis pelo Claude Code |
| Conteúdo | YAML versionado validado por Zod; JSON Schemas gerados | Contribuição fácil por PR e contrato único entre jogo, scripts e agentes |
| IA | Interface `ProvedorIA` com Anthropic (padrão, web search), Ollama, OpenAI e Gemini | Escolha do aluno: com chave, local grátis ou Modo B |
| Saída da IA | JSON validado por Zod com até 3 tentativas passando os erros de volta | Conteúdo gerado sempre jogável |
| Avaliação | Rubrica pública 35/25/25/15, nota mínima 6,0, perguntas de decisão contra cola | Transparência e autoria |
| Certificado | SVG → PNG/PDF, ID = SHA-256 dos dados + hash do progresso, verificação no Pages | Verificável sem servidor |
| Comunidade | Fork + PR por aluno, Action com `pull_request_target` que só lê arquivos como texto | Sem servidor e sem executar código de terceiros |
| Antifraude | Sinais no placar (XP implausível, entrega idêntica, ordem das ilhas) para revisão humana | Sem punição automática |
| Acessibilidade | jsx-a11y no lint e axe-core no e2e (WCAG 2.1 AA) | Inclui quem usa leitor de tela |

## Abordagens consideradas

1. **Backend próprio com contas** (descartado): custo, LGPD e manutenção.
2. **Só Modo B** (descartado): exige terminal para todo mundo.
3. **SPA local com IA opcional e comunidade via GitHub** (escolhida).

## Fora do escopo do MVP

Revisão por pares, execução de código no navegador, PWA offline e Ilhas 2 a 18 escritas pela comunidade (geradas por IA sob demanda até lá).
