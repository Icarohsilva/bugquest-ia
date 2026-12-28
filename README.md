# 🐞🔍 BugQuest.IA

**Aprenda Testes de Software com IA em 12 meses, jogando.** Um jogo no estilo Duolingo, gratuito e open source, todo em português do Brasil.

### ▶ [Jogar agora no navegador](https://icarohsilva.github.io/bugquest-ia/jogar/) · 🐞 [Bug do Dia](https://icarohsilva.github.io/bugquest-ia/jogar/#/bug-do-dia)

Sem instalar e sem cadastro para o Bug do Dia: um desafio novo por dia, em uns 2 minutos, igual para todo mundo, com ranking dos mais rápidos para quem quiser entrar. Também dá para fazer a primeira lição antes de se cadastrar. Seu progresso fica salvo no seu navegador. Para a Loja Bugada e o Claude Code (Modo B), instale no computador (abaixo).

> ⚠️ **Importante:** o BugQuest.IA é uma **trilha comunitária de estudos**. **Não é pós-graduação**, não é especialização nem curso lato sensu, e **não tem reconhecimento do MEC**. O certificado do jogo é um *certificado de conclusão de trilha comunitária, sem valor de pós-graduação*.

![Demonstração: do cadastro à primeira lição](docs/imagens/demo.gif)

| Mapa da trilha | Lição | Mentor |
| --- | --- | --- |
| ![Mapa com temporadas e ilhas](docs/imagens/mapa.png) | ![Exercício com feedback](docs/imagens/licao.png) | ![Plano semanal e mapa de domínio](docs/imagens/mentor.png) |

## Instale no celular

A versão web vira um aplicativo grátis, com ícone na tela inicial, e abre mesmo sem internet. O ranking, a Praça e a IA precisam de conexão.

**Android (Chrome)**

1. Abra https://icarohsilva.github.io/bugquest-ia/jogar/ no Chrome. Se o link abriu dentro do LinkedIn, toque no menu ⋮ e escolha abrir no navegador.
2. Toque em “Instalar” no convite do jogo. Se o botão não aparecer, toque no menu ⋮ do Chrome e em “Adicionar à tela inicial” ou “Instalar app”.
3. Confirme. O Bugo aparece junto dos seus aplicativos.

**iPhone ou iPad (Safari)**

1. Abra https://icarohsilva.github.io/bugquest-ia/jogar/ no Safari.
2. Toque no botão Compartilhar (o quadrado com uma seta para cima).
3. Toque em “Adicionar à Tela de Início” e depois em “Adicionar”.
4. **Já tinha progresso no navegador?** O aplicativo do iPhone guarda os dados separados. No navegador, abra Configurações e toque em “Exportar backup”. No aplicativo, faça o cadastro, abra Configurações e toque em “Importar backup”.

**Computador:** no Chrome ou no Edge, clique no ícone de instalar no fim da barra de endereço.

## Instale em 3 comandos

Você precisa do [Node.js 22 LTS](https://nodejs.org) (ou mais novo) e do [Git](https://git-scm.com/downloads).

```bash
git clone https://github.com/Icarohsilva/bugquest-ia.git
```

```bash
cd bugquest-ia && npm install
```

```bash
npm run dev
```

Abra **http://localhost:5173** no navegador. Em menos de 2 minutos você está na primeira lição.

<details>
<summary><strong>Passo a passo detalhado (para quem nunca usou terminal)</strong></summary>

1. **Instale o Node.js.** Entre em https://nodejs.org, clique no botão verde “LTS”, abra o arquivo baixado e clique em “Avançar” até terminar.
2. **Instale o Git.** Entre em https://git-scm.com/downloads, escolha o seu sistema e instale com as opções padrão.
3. **Abra o terminal.**
   - Windows: aperte a tecla Windows, digite “PowerShell” e aperte Enter.
   - macOS: aperte Cmd + Espaço, digite “Terminal” e aperte Enter.
   - Linux: aperte Ctrl + Alt + T.
4. **Confira as instalações.** Digite `node --version` e aperte Enter. Deve aparecer `v22` ou maior. Se aparecer “comando não encontrado”, feche e abra o terminal de novo.
5. **Baixe o jogo.** Digite `git clone https://github.com/Icarohsilva/bugquest-ia.git` e aperte Enter.
6. **Entre na pasta e instale.** Digite `cd bugquest-ia` e depois `npm install`. Espere terminar (pode levar uns minutos). Avisos amarelos são normais; erro vermelho não.
7. **Abra o jogo.** Digite `npm run dev`. Quando aparecer `Local: http://localhost:5173/`, abra esse endereço no navegador.
8. **Para fechar**, volte ao terminal e aperte Ctrl + C. Para abrir de novo outro dia, repita os passos 3, `cd bugquest-ia` e 7.

</details>

## Como funciona

- **18 ilhas em 4 temporadas**, uma ou duas por mês. As Ilhas 1 (Fundamentos de teste e qualidade), 2 (Fundamentos de IA generativa para QA), 3 (Requisitos e design de testes), 4 (Execução e testes exploratórios), 5 (Reporte e gestão de defeitos), 6 (Automação e CI), 7 (Testes de unidade, integração e componentes), 8 (Automação Web), 9 (Automação de API REST), 10 (Testes de banco de dados), 11 (Testes mobile), 12 (Acessibilidade), 13 (Testes de servidores MCP), 14 (Testes de aplicações com IA), 15 (Testes de performance), 16 (Testes de segurança), 17 (Gestão de dados de teste) e 18 (Gestão de testes e qualidade) já vêm prontas: 111 lições e 890 exercícios.
- **Mapa vivo**: cada ilha tem o próprio cenário, e o Bugo navega de barco até a próxima quando ela abre. O mascote também evolui com você: ganha crachá, asas, capa, medalha e coroa conforme o seu nível. Um botão pausa as animações.
- **11 tipos de exercício**: múltipla escolha, verdadeiro ou falso, ache o bug, complete o Gherkin, ordene, classifique, julgue a IA, melhore o prompt e três em que você põe a mão na massa: testar um mini app com defeito, montar uma tabela de decisão e pegar uma IA na mentira. Os mini-desafios práticos ficam na Loja Bugada (o mini-desafio de código dentro do jogo está no [ROADMAP](ROADMAP.md)).
- **Gamificação**: XP, 5 vidas por dia, ofensiva com congelamento, conquistas, comparação da sua semana com a anterior e níveis de Estagiário(a) de QA até Arquiteto(a) de Qualidade com IA.
- **Bug do Dia**: um desafio por dia, igual para todo mundo, que vira à meia-noite de Brasília. Terça, quinta e domingo, **ache os 3 bugs** escondidos num mini sistema ou joguinho (cafeteria, cadastro, caixa eletrônico, cinema, Pega-Estrela e robô); quarta e sábado, **7 erros** entre o combinado e a tela pronta; sexta, **escreva o teste** em estilo Playwright ou Cypress, numa simulação, com botões que escrevem o código por você; segunda, 5 perguntas. O resultado vira texto ou imagem para postar. Quem quiser joga com cronômetro e apelido, valendo **ranking online**. Dá XP, conta para a ofensiva e não gasta vidas.
- **Chefão da ilha**: terminou as lições? Enfrente o vilão da ilha (Dom Funciona, Flakynho, Conde Quinhentos…). Cada acerto tira vida dele, três seguidos viram golpe crítico e cada erro quebra um dos seus 3 escudos. É opcional, não gasta vidas e o que você errar vai para a revisão.
- **[Modo relâmpago](https://icarohsilva.github.io/bugquest-ia/jogar/#/relampago)**: 60 segundos de verdadeiro ou falso, sem cadastro. Do quinto acerto seguido em diante vale 2 pontos, e cada erro tira 1 ponto e 3 segundos. No fim, você vê a explicação do que errou e um link de duelo: quem abre joga com as mesmas perguntas, vendo a sua pontuação avançar ao vivo. Nada passa por servidor: o duelo inteiro vai no próprio link.
- **Caçada na Loja Bugada**: teste a loja cheia de defeitos plantados, registre cada bug achado e confira com a IA ou pela honra. O placar mostra o que falta como “???”, sem spoiler.
- **Conquistas secretas**: há 5 bugs escondidos no próprio jogo. Achar cada um treina uma técnica de teste e desbloqueia uma conquista secreta. A galeria fica na aba Mentor, com uma dica para cada uma.
- **Cartão para postar**: cada conquista ganha vira uma imagem no formato do LinkedIn, com o texto do post pronto e o link do jogo. Fica na galeria de conquistas, na aba Mentor.
- **Instala no celular e joga sem internet**: a versão web vira aplicativo, com ícone na tela inicial, sem passar por loja. Veja [como instalar](#instale-no-celular).
- **Ligas da semana** (opcional): entre na Praça só com um apelido, sem conta, e dispute XP com quem está na mesma temporada da trilha. Toda segunda começa do zero, e o pódio da semana anterior fica na Praça e no [placar](https://icarohsilva.github.io/bugquest-ia).
- **Revisão espaçada**: o que você erra volta no momento certo.
- **Mentor**: plano da semana, mapa de domínio, avisos de ritmo, retrospectivas, diário, agenda `.ics` e dicas de carreira.
- **Avaliação prática** em cada ilha: estudo de caso na **Loja Bugada** (uma loja fictícia com defeitos plantados), corrigido pela IA com **rubrica pública** (Conceitos 35%, Uso crítico da IA 25%, Comunicação 25%, Qualidade técnica 15%; nota mínima 6,0; até 3 tentativas por dia).
- **Certificados** verificáveis por ID, em PNG, PDF e SVG, com botão para o LinkedIn.
- **Curadoria com orçamento**: você define quanto quer gastar por ilha (de R$ 0 a R$ 100; padrão R$ 0). A prioridade é sempre grátis com certificado, depois grátis, depois pago barato.

Seus dados ficam **no seu computador** (navegador + pasta `meu-progresso/`). Não há telemetria. **Só há duas exceções**, e nas duas é você quem escolhe e pode apagar quando quiser: "Jogar valendo ranking" no Bug do Dia envia apelido, tempo, acertos e erros; "Entrar na liga" na Praça envia apelido, temporada e XP da semana. Os detalhes estão em [supabase/README.md](supabase/README.md).

## Escolha como usar a IA

As 18 ilhas já vêm prontas e funcionam sem IA. A IA é opcional: ela atualiza as fontes de estudo de cada ilha com pesquisa recente e corrige as avaliações práticas com a rubrica pública. Você escolhe:

### Modo A: dentro do jogo

1. Abra **Configurações** e escolha “Modo A”.
2. Escolha o provedor:
   - **Anthropic (Claude)**: crie a chave em https://console.anthropic.com/settings/keys, copie e cole no campo “Chave de API”. Cada uso (atualizar fontes, gerar lições de reforço ou corrigir uma avaliação) custa de alguns centavos a poucos dólares, conforme o modelo. O jogo mostra a estimativa **antes** de gerar e registra o gasto no Mentor.
   - **Ollama (grátis, no seu computador)**: siga o passo a passo abaixo.
   - **OpenAI ou Gemini**: cole a chave e o nome exato do modelo, que aparece no painel do provedor.
3. A chave fica só no seu navegador e só é enviada para o provedor escolhido.

<details>
<summary><strong>Passo a passo do Ollama (IA local e gratuita)</strong></summary>

1. Baixe e instale em https://ollama.com/download.
2. No terminal, baixe um modelo, por exemplo: `ollama pull llama3.1` (precisa de uns 5 GB livres).
3. Confira com `ollama list`: o nome do modelo deve aparecer.
4. Deixe o Ollama aberto (ele roda em http://localhost:11434). Se o jogo disser que não conseguiu falar com o Ollama, feche-o e abra pelo terminal liberando o jogo: no macOS/Linux, `OLLAMA_ORIGINS=http://localhost:5173 ollama serve`; no Windows (PowerShell), `$env:OLLAMA_ORIGINS="http://localhost:5173"; ollama serve`.
5. No jogo, em Configurações, escolha “Ollama” e digite o nome do modelo exatamente como aparece no `ollama list`.
6. Modelos locais não pesquisam na web: a curadoria usa as fontes verificadas pela comunidade.

</details>

### Modo B: pelo Claude Code (ou outro agente de código)

Sem chave dentro do jogo. Você conversa com o agente no terminal e ele cria os arquivos que o jogo lê.

1. Instale o Claude Code seguindo https://code.claude.com/docs.
2. Na pasta `bugquest-ia`, rode `claude`.
3. Use os comandos:

| Comando | O que faz |
| --- | --- |
| `/comecar` | Confere a instalação e explica os primeiros passos |
| `/reforco 2` | Gera lições de reforço sobre seus tópicos fracos da ilha, ao lado do conteúdo oficial |
| `/avaliar 1` | Corrige sua avaliação prática com a rubrica pública |
| `/cacada` | Confere os bugs que você registrou na caçada da Loja Bugada, sem spoiler |
| `/atualizar-curadoria 2` | Refaz a pesquisa de fontes, respeitando seu orçamento |
| `/certificado` | Lista seus certificados e ajuda a postar no LinkedIn |
| `/status` | Resume seu progresso e sugere o próximo passo |
| `/sincronizar` | Publica seu progresso no Modo comunidade |

4. Volte ao jogo e clique em “Carregar arquivos do Claude Code”.

Outros agentes (Codex, Gemini CLI, Cursor) leem o [AGENTS.md](AGENTS.md).

## Loja Bugada

```bash
npm run loja
```

Abra http://localhost:3000. É uma loja fictícia (web + API + banco + assistente com IA) com defeitos plantados para você caçar nas avaliações. A especificação fica em [app-referencia/ESPECIFICACAO.md](app-referencia/ESPECIFICACAO.md). Não leia o código antes de terminar a exploração!

## Modo comunidade (opcional)

Quer aparecer no ranking geral, compartilhar fontes e propor desafios? Tudo acontece pelo GitHub, sem servidor próprio.

1. Crie uma conta em https://github.com (grátis).
2. No jogo, abra **Configurações > Modo comunidade**, preencha seu usuário e marque o que quer publicar (ranking geral, notas, certificados).
3. Crie um token: entre em https://github.com/settings/tokens, clique em “Generate new token (classic)”, dê o nome “BugQuest.IA”, validade de 90 dias, marque **só** `public_repo` e clique em “Generate token”. Copie o código que começa com `ghp_`.
4. Cole o token no jogo e clique em **Sincronizar agora**. O jogo cria seu fork, grava `alunos/<seu-usuario>/` e abre um Pull Request.
5. Um robô confere se o PR só mexe na sua pasta, valida os arquivos e procura segredos. Se estiver tudo certo, ele faz o merge sozinho e o placar atualiza em alguns minutos.

Ranking e verificação de certificados: https://icarohsilva.github.io/bugquest-ia

### Praça

- **Discussions**: tire dúvidas por ilha e troque experiências em https://github.com/Icarohsilva/bugquest-ia/discussions.
- **Comentários nas lições**: cada lição tem um botão “Comentários da comunidade” (giscus).
- **Desafios**: proponha pela aba Praça (máx. 2 por semana). Fácil vale 50 XP, médio 100 e difícil 200. Quem propõe ganha 100 XP + 5 por pessoa que resolver (até 300).

## Para quem mantém o repositório (configuração única)

<details>
<summary><strong>Ativar GitHub Pages, Discussions, giscus e o merge automático</strong></summary>

1. **Pages:** Settings > Pages > em “Source”, escolha **GitHub Actions**. Depois, em Actions, rode o workflow “Placar, Praça e jogo web (GitHub Pages)” com “Run workflow”. Confirme em https://icarohsilva.github.io/bugquest-ia (placar) e https://icarohsilva.github.io/bugquest-ia/jogar/ (jogo).
2. **Discussions:** Settings > General > marque **Discussions**. Na aba Discussions, crie as categorias “Dúvidas por ilha” (formato Q&A), “Mostre seu projeto” e “Desafios”.
3. **Permissões das Actions:** Settings > Actions > General > em “Workflow permissions”, marque **Read and write permissions** e **Allow GitHub Actions to create and approve pull requests**. Salve.
4. **giscus:** instale o app em https://github.com/apps/giscus no repositório. Entre em https://giscus.app, informe `Icarohsilva/bugquest-ia`, escolha a categoria “Dúvidas por ilha” e copie `data-repo-id` e `data-category-id` para `CONFIG_GISCUS` em `app/src/config.ts`. Enquanto estiverem vazios, o jogo mostra um link para as Discussions.
5. **Proteção do main:** Settings > Branches > adicione uma regra para `main` exigindo o check “CI”. O merge automático só aceita arquivos em `alunos/`, `comunidade/` e `desafios/propostos/`.
6. **Pré-revisão de desafios por IA (opcional):** em Settings > Secrets and variables > Actions, crie o segredo `ANTHROPIC_API_KEY`.

</details>

## Comandos úteis

| Comando | Para quê |
| --- | --- |
| `npm run dev` | Abre o jogo em http://localhost:5173 |
| `npm run loja` | Abre a Loja Bugada em http://localhost:3000 |
| `npm test` | Valida conteúdo e roda os testes do jogo, da loja, dos scripts e dos evals |
| `npm run test:e2e` | Testes ponta a ponta e de acessibilidade (Playwright + axe-core) |
| `npm run test:e2e-web` | Testes da versão web instalável: abrir sem internet e atualizar |
| `npm run lint` | ESLint (com regras de acessibilidade) e checagem de tipos |
| `npm run validar-conteudo` | Confere todo o conteúdo contra os schemas |
| `npm run verificar-links` | Confere se os links da curadoria abrem |
| `npm run post-do-dia -- 2026-12-28 --dias 7` | Gera o texto e a imagem para divulgar o Bug do Dia, sem as respostas, em `posts/` (sem data, faz o de hoje) |
| `npm run evals` | Testa os prompts de IA (offline; `-- --ao-vivo` usa sua chave) |

## Estrutura

```
app/              o jogo (Vite + React + TypeScript + Tailwind + Zustand + Zod)
app-referencia/   a Loja Bugada (Node, sem dependências além do SDK opcional)
conteudo/         grade das 18 ilhas, Ilhas 1 a 18, rubricas e JSON Schemas
curadoria/        fontes externas verificadas
alunos/           progresso público de quem participa do Modo comunidade
comunidade/       pesquisas de fontes compartilhadas
desafios/         desafios propostos e ativos
placar/           site do GitHub Pages (ranking e verificação de certificados)
scripts/          validação, placar, links e merge automático
evals/            testes dos prompts de IA
.claude/          comandos do Modo B
```

## Contribua

Leia o [CONTRIBUTING.md](CONTRIBUTING.md) e o [Código de conduta](CODE_OF_CONDUCT.md). Os próximos passos estão no [ROADMAP.md](ROADMAP.md).

## Licenças

- Código: [MIT](LICENSE).
- Conteúdo educacional: [CC BY-SA 4.0](LICENSE-CONTEUDO.md).

A grade da trilha é apenas um mapa de temas. Todo o conteúdo é original ou vem de fontes abertas citadas. Os cursos externos da curadoria pertencem aos seus autores e não têm relação com o BugQuest.IA.
