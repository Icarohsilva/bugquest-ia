# Loja Bugada (app de referência)

Loja virtual **fictícia** usada nas avaliações práticas do BugQuest.IA. Ela tem web, API, banco de dados e uma assistente com IA, e esconde **defeitos plantados de propósito**.

## Passo a passo

1. Na raiz do repositório, rode `npm install` (só na primeira vez).
2. Rode `npm run loja`.
3. Abra http://localhost:3000.
4. Leia a [ESPECIFICACAO.md](ESPECIFICACAO.md): ela diz como a loja **deveria** funcionar.
5. Teste como caixa-preta. Não abra a pasta `src/` antes de terminar a exploração.

### Assistente com IA de verdade (opcional)

Sem chave, a Bia responde por regras simples (de graça). Para usar um modelo de linguagem:

1. Crie uma chave em https://console.anthropic.com/settings/keys.
2. No terminal, rode `ANTHROPIC_API_KEY=sua-chave npm run loja` (no Windows PowerShell: `$env:ANTHROPIC_API_KEY="sua-chave"; npm run loja`).
3. Cada pergunta custa alguns centavos de dólar. Para trocar o modelo, use a variável `LOJA_MODELO`.

## Gabarito

O arquivo `gabarito.b64` tem a lista de defeitos codificada em Base64, para ninguém ver sem querer.
**Só decodifique depois de entregar sua avaliação.**

## API

| Método | Rota | O que faz |
| --- | --- | --- |
| GET | `/api/produtos?busca=&categoria=&precoMax=` | Lista e filtra produtos |
| GET | `/api/produtos/:id` | Detalhe do produto |
| POST | `/api/clientes` | Cadastro `{nome, email, cpf, senha}` |
| POST | `/api/login` | Login `{email, senha}` |
| POST | `/api/carrinhos` | Cria carrinho |
| GET | `/api/carrinhos/:id?cep=` | Resumo com frete |
| POST | `/api/carrinhos/:id/itens` | `{produtoId, quantidade}` |
| POST | `/api/carrinhos/:id/cupons` | `{codigo}` |
| POST | `/api/carrinhos/:id/pedido` | `{cep}` |
| GET | `/api/frete?cep=&subtotal=` | Simula frete |
| POST | `/api/assistente` | `{mensagem}` |
