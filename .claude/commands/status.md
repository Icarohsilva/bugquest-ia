---
description: Resume o progresso do aluno e sugere o próximo passo
---
Leia `meu-progresso/progresso.json` e `conteudo/grade.yaml` e responda em até 12 linhas:

1. Nível atual (XP total; níveis: Estagiário(a) de QA 0, QA Jr 800, QA Pleno 3500, QA Sênior 8000, QA Lead 13000, Arquiteto(a) de Qualidade com IA 18000) e quanto falta para o próximo.
2. Ofensiva atual e recorde, congelamentos disponíveis.
3. Ilhas concluídas (avaliações aprovadas) e ilha atual, com lições feitas dela.
4. Revisões pendentes (itens de `progresso.revisao` com `proximaEm` até hoje).
5. Tópicos mais fracos (de `progresso.topicos`, menor taxa de acerto com 3+ tentativas).
6. Gastos: cursos (`gastosCursos`) e IA (`gastosTokens`).
7. Um próximo passo concreto (ex.: “Faça a Lição 3 da Ilha 2 (7 min)” ou “Revise 4 exercícios”).

Se o arquivo não existir, explique que ele é criado quando o jogo roda com `npm run dev` e o cadastro é concluído.
