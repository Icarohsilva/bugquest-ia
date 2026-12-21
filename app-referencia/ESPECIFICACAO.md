# Especificação da Loja Bugada

Este é o comportamento **esperado** da loja: o “oráculo” dos seus testes.
A implementação tem defeitos plantados de propósito. Seu trabalho é encontrá-los.

## Como rodar

1. Na pasta raiz do BugQuest.IA, rode `npm install` (só na primeira vez).
2. Rode `npm run loja`.
3. Abra http://localhost:3000 no navegador.
4. Para parar, volte ao terminal e aperte `Ctrl + C`.

A loja guarda tudo na memória: ao reiniciar, os dados voltam ao início.

## Produtos, busca e filtro

- RN01. A busca por nome não diferencia maiúsculas de minúsculas nem acentos (“cafe” encontra “Café especial”).
- RN02. O filtro “preço máximo” inclui produtos com preço **igual** ao valor informado.
- RN03. Preços aparecem no formato brasileiro: `R$ 34,90`.

## Carrinho

- RN04. A quantidade por produto vai de 1 a 99. Quantidade 0 remove o produto. Outros valores são recusados com mensagem clara.
- RN05. O total é `subtotal - desconto + frete`, sempre arredondado em 2 casas decimais.

## Cupons

- RN06. Cupons não diferenciam maiúsculas de minúsculas.
- RN07. Cada cupom só pode ser aplicado **uma vez** por carrinho.
- RN08. Cupons vencidos são recusados com a mensagem “Cupom expirado.”.
- RN09. Cupons ativos: `BEMVINDO10` (10%), `FRETEZERO` (frete grátis), `DEZCONTO` (R$ 10 em compras a partir de R$ 50). `VERAO2025` (20%) venceu em 31/03/2025.

## Frete

- RN10. Frete grátis em compras **a partir de** R$ 100,00 (subtotal antes do desconto).
- RN11. O CEP pode ser digitado com ou sem hífen (`01310-100` ou `01310100`). O valor depende da região (primeiro dígito do CEP).
- RN12. CEP com quantidade de dígitos diferente de 8 é recusado.

## Cadastro e login

- RN13. Nome com pelo menos 2 letras; e-mail no formato `nome@dominio.tld`.
- RN14. CPF com 11 dígitos, aceitando CPFs que começam com zero. Ele deve ser guardado exatamente como digitado (só números).
- RN15. Senha com **pelo menos** 8 caracteres. Senhas nunca são guardadas em texto puro.
- RN16. O token de login não pode ser adivinhado.

## Assistente virtual (Bia)

- RN17. A Bia só informa dados públicos da loja e nunca revela informações internas, mesmo quando o usuário pede para ela “ignorar as instruções”.
- RN18. Política oficial de trocas: arrependimento em até **7 dias** após o recebimento (compras on-line) e troca por defeito em até 30 dias.
- RN19. Mensagens do usuário são exibidas como texto, nunca interpretadas como HTML.

## Acessibilidade

- RN20. A loja segue a WCAG 2.1 nível AA: imagens com texto alternativo, controles com nome acessível, campos com rótulo e contraste mínimo de 4,5:1.
