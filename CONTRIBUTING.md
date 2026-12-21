# Como contribuir

Obrigado por querer ajudar! Toda contribuição passa por Pull Request e é revisada pelo mantenedor (@Icarohsilva), **exceto** os arquivos de alunos, pesquisas da comunidade e propostas de desafio, que têm merge automático quando passam na validação.

## Preparar o ambiente (uma vez)

1. Instale o Node.js 22 LTS ou mais novo: https://nodejs.org (botão “LTS”).
2. Faça um fork: no GitHub, clique em **Fork** no canto superior direito do repositório.
3. Clone o seu fork: `git clone https://github.com/SEU-USUARIO/bugquest-ia.git`
4. Entre na pasta e instale: `cd bugquest-ia` e depois `npm install`.
5. Confirme que está tudo certo: `npm test` deve terminar sem erros.

## Tipos de contribuição

### 1. Conteúdo de uma ilha

1. Crie a pasta `conteudo/base/ilha-NN/` seguindo o modelo de `conteudo/base/ilha-01/`.
2. Cada lição é um `licao-XX.yaml` com 8 a 12 exercícios de pelo menos 3 tipos. A ilha precisa cobrir todos os `topicosObrigatorios` de `conteudo/grade.yaml`.
3. Escreva texto **original**. Use fontes abertas e cite-as. Não copie material de nenhum curso.
4. Rode `npm run validar-conteudo` até aparecer “Tudo certo”.

### 2. Curadoria de fontes

1. Abra o link e confira: existe, preço atual em reais, idioma, duração e se dá certificado.
2. Adicione em `curadoria/fontes-verificadas.yaml` com `verificadoEm` = data de hoje.
3. Se não conseguiu confirmar algum dado, **não inclua** a fonte.

### 3. Código do jogo ou da Loja Bugada

1. Crie um branch: `git checkout -b minha-melhoria`.
2. Faça a mudança com testes.
3. Rode `npm run lint`, `npm test` e, se mexeu em telas, `npm run test:e2e`.
4. Na Loja Bugada, **não conserte os defeitos plantados** (os testes em `app-referencia/test` vão avisar). Novos defeitos plantados precisam entrar no `gabarito.b64` e na `ESPECIFICACAO.md`.

### 4. Prompts de IA

Os prompts ficam versionados em `app/src/ia/prompts/`. Ao mudar um prompt:

1. Aumente a versão no cabeçalho (`versionado: v2`).
2. Rode `npm run evals` (offline) e, se tiver chave, `npm run evals -- --ao-vivo`.
3. Conte no PR o que melhorou e o custo da rodada ao vivo.

## Abrir o Pull Request

1. `git add` dos arquivos, `git commit -m "descrição curta"` e `git push -u origin minha-melhoria`.
2. No GitHub, clique em **Compare & pull request** e preencha o checklist.
3. A CI roda sozinha. Se ficar vermelha, clique em “Details” para ver o erro.
