# AGENTS.md

Instruções para qualquer agente de código (Codex, Gemini CLI, Cursor, Claude Code e outros).
As regras completas estão em [CLAUDE.md](CLAUDE.md): leia esse arquivo primeiro, porque elas valem para todos os agentes.

## Resumo

- Projeto: BugQuest.IA, jogo local em PT-BR para uma trilha comunitária de 12 meses em Testes de Software com IA. **Não é pós-graduação** e não tem reconhecimento do MEC.
- Stack: Vite + React + TypeScript + Tailwind + Zustand + Zod. Sem backend, com uma exceção: o ranking do Bug do Dia e as ligas da semana, opcionais (`supabase/`). Node 22.13 ou mais novo.
- Instalar: `npm install`. Rodar: `npm run dev` (http://localhost:5173). Loja de testes: `npm run loja` (http://localhost:3000).
- Verificar: `npm run lint`, `npm test`, `npm run test:e2e`.
- Nunca grave chaves de API nem tokens em arquivos versionados.
- Nunca invente cursos, URLs ou preços. Fonte sem verificação não entra.

## Equivalência dos comandos do Modo B

Se o seu agente não lê `.claude/commands/`, abra o arquivo correspondente e siga as instruções dele:

| Pedido do aluno | Arquivo com o passo a passo |
| --- | --- |
| Começar | `.claude/commands/comecar.md` |
| Gerar lições de reforço | `.claude/commands/reforco.md` |
| Corrigir avaliação | `.claude/commands/avaliar.md` |
| Conferir bugs da caçada na Loja Bugada | `.claude/commands/cacada.md` |
| Atualizar curadoria | `.claude/commands/atualizar-curadoria.md` |
| Ver certificados | `.claude/commands/certificado.md` |
| Ver status | `.claude/commands/status.md` |
| Sincronizar com a comunidade | `.claude/commands/sincronizar.md` |
