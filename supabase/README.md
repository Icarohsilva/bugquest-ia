# Ranking do Bug do Dia

O único pedaço do BugQuest.IA que fica num servidor. Só é usado por quem escolhe **Jogar valendo ranking**; sem ele, o jogo funciona igual.

## O que é guardado

Apelido, dia, tempo, acertos, erros, início e fim da partida e um código aleatório. Nada de e-mail, conta ou progresso. Tudo é apagado depois de 90 dias, ou na hora com **Tirar meu apelido do ranking**. O IP não é gravado nas nossas tabelas (a função só conta pedidos por minuto na memória), mas o Supabase registra dados técnicos das conexões.

## O que há aqui

| Arquivo | Para que serve |
| --- | --- |
| `functions/bug-do-dia/agenda.ts` | Qual é o desafio de cada dia. **O jogo usa este mesmo arquivo.** |
| `functions/bug-do-dia/apelido.ts` | Regras do apelido, também usadas pelo jogo |
| `functions/bug-do-dia/regras.ts` | O que o servidor confere antes de aceitar um resultado |
| `functions/bug-do-dia/index.ts` | A função que recebe os pedidos |
| `migrations/` | A tabela, no esquema separado `bugquest` |

## Esconder um apelido impróprio

1. Abra o painel do Supabase e entre no projeto do ranking.
2. No menu, clique em **SQL Editor**.
3. Cole o comando abaixo, trocando o apelido, e clique em **Run**:

   ```sql
   update bugquest.partidas set oculta = true where apelido = 'APELIDO';
   ```

4. Confira: abra o Bug do Dia e clique em **Ver o ranking de hoje**. O apelido não deve aparecer.

## Se o ranking sair do ar

O plano gratuito pausa projetos com pouca atividade em 7 dias. No painel, abra o projeto e clique em **Resume project**. Enquanto isso, as pessoas continuam jogando sem ranking.

## Mudou a agenda, o apelido ou as regras?

O jogo e o servidor precisam concordar. Publique a função e o jogo juntos:

```bash
npx supabase functions deploy bug-do-dia --no-verify-jwt --project-ref SEU_PROJETO
```

`--no-verify-jwt` é de propósito: quem joga não tem conta. A função confere tudo por conta própria e só alcança a tabela do ranking.

## Num fork

1. Crie um projeto no Supabase e rode o SQL de `migrations/` no **SQL Editor**.
2. Publique a função com o comando acima.
3. Troque `URL_RANKING` em `app/src/config.ts` pelo endereço da sua função, ou deixe vazio para jogar sem ranking.

## Trapaça

O código é aberto, então o ranking dificulta, mas não impede. O servidor mede o tempo e recusa tempo impossível, bug de outro dia, partida repetida e excesso de pedidos. Por isso não há prêmio.
