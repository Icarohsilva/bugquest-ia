# BugQuest.IA: instruções para o Claude Code

Este repositório é o **BugQuest.IA**, um jogo local de aprendizado (estilo Duolingo) para uma trilha de 12 meses em **Testes de Software com IA**, todo em português do Brasil. Você é usado(a) aqui de dois jeitos:

1. **Modo B do aluno**: o aluno roda comandos como `/avaliar 18` e você gera arquivos em `meu-progresso/`, que o jogo lê.
2. **Contribuição**: alguém está mudando o código ou o conteúdo do jogo.

## Regras inegociáveis

1. **Não é pós-graduação.** Nunca descreva a trilha como “pós-graduação”, “especialização” ou “lato sensu”, nem diga que tem reconhecimento do MEC. Use “trilha”, “jornada” ou “programa de estudos de 1 ano”. O certificado é de **conclusão de trilha comunitária**.
2. **A grade é só mapa de temas.** Todo conteúdo é original ou vem de fontes abertas citadas. Não copie textos, aulas, marcas, logos nem nomes de professores de nenhum curso.
3. **Nada de segredo no repositório.** Chaves e tokens ficam em `.env.local` (ignorado) ou no navegador. Nunca escreva chaves em arquivos versionados.
4. **Fontes externas sempre verificadas.** Cada fonte tem link, data de verificação, preço e indicação de certificado. Não invente cursos, URLs nem preços. Se não conseguir verificar abrindo a página, **não inclua**.
5. **Dados do aluno ficam na máquina dele.** `meu-progresso/` é ignorado pelo git. Só vai para `alunos/<usuario>/` o que o aluno escolheu publicar (use `npm run exportar-publico`). Não há telemetria. **Só há duas exceções**, sempre por escolha do aluno e com botão para apagar (`supabase/`): "Jogar valendo ranking" no Bug do Dia envia apelido, tempo, acertos e erros; "Entrar na liga" na Praça envia apelido, temporada e XP da semana. Não envie mais nada sem o mantenedor aprovar.
6. **Sempre passo a passo.** Ao orientar o aluno, use passos numerados: onde clicar, o que digitar e como confirmar que deu certo.

## Mapa do repositório

- `conteudo/grade.yaml`: as 18 ilhas (temporadas, objetivos, tópicos obrigatórios).
- `conteudo/base/ilha-01/`: Ilha 1 escrita pela comunidade (exemplo de formato e de tom).
- `conteudo/rubricas/padrao.yaml`: rubrica pública (35/25/25/15, nota mínima 6,0).
- `conteudo/schemas/*.schema.json`: JSON Schemas (gerados de `app/src/schemas/index.ts`).
- `curadoria/fontes-verificadas.yaml`: fontes externas verificadas.
- `app/src/ia/prompts/*.md`: prompts versionados do Curador, Reforço, Avaliador e nota de prompt. **No Modo B, siga as mesmas instruções desses prompts.**
- `app-referencia/`: a Loja Bugada (`npm run loja`), loja fictícia com defeitos plantados. A especificação está em `app-referencia/ESPECIFICACAO.md`.
- `supabase/`: ranking do Bug do Dia e ligas da semana (funções e banco) e a agenda dos desafios, que o jogo e o servidor compartilham. Mudou a agenda, o apelido ou as regras? Publique as funções de novo (veja `supabase/README.md`).
- `app/src/desafio/`: os mini sistemas do "Ache os bugs". Cada um tem 10 bugs em ordem fixa e um teste que prova todos os trios. Em `sete-erros/`, as telas dos 7 erros, com 14 diferenças em ordem fixa que nunca mexem no mesmo pedaço. Em `escreva/`, o "Escreva o teste": `linguagem.ts` lê o teste (nunca executa o texto como código), `executor.ts` roda os comandos na tela do sistema e `desafios.ts` tem um desafio por bug, com teste que prova que a solução passa na versão certa e falha com o bug. O texto que a pessoa escreve nunca sai do navegador.
- `app/src/pwa/`: instalação e uso sem internet da versão web. O build (`app/vite-plugin-pwa.ts`) gera o manifesto e o `sw.js` só com `VITE_MODO_WEB=1`; no `npm run dev` nada disso existe.
- `meu-progresso/`: dados locais do aluno (espelho de `progresso.json`, ilhas geradas, entregas e resultados).

## Arquivos que o jogo lê no Modo B

| Arquivo | Formato | Como validar |
| --- | --- | --- |
| `meu-progresso/ilhas/ilha-NN/conteudo.json` | `conteudo-ilha.schema.json` | `npm run validar-arquivo -- conteudo-ilha <arquivo>` |
| `meu-progresso/ilhas/ilha-NN/reforco.json` | `reforco-ilha.schema.json` | `npm run validar-arquivo -- reforco <arquivo>` |
| `meu-progresso/avaliacoes/ilha-NN-resultado.json` | `correcao-ia.schema.json` | `npm run validar-arquivo -- correcao <arquivo>` |
| `meu-progresso/cacada/confirmacoes.json` | `confirmacao-cacada.schema.json` | `npm run validar-arquivo -- cacada <arquivo>` |

Sempre valide e corrija até passar antes de dizer ao aluno que terminou.

**Caçada na Loja Bugada:** o gabarito (`app-referencia/gabarito.b64`) é só para conferir relatos. Nunca mostre ao aluno defeitos que ele ainda não achou, nem dê pistas deles.

## Antes de terminar uma mudança de código

1. `npm run lint`
2. `npm test`
3. `npm run test:e2e` (se mexeu em telas)
4. `npm run test:e2e-web` (se mexeu em `app/src/pwa/`, no build ou na versão web)
