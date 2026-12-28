# Ranking do Bug do Dia e ligas da semana

O único pedaço do BugQuest.IA que fica num servidor. Só recebe dados de quem escolhe **Jogar valendo ranking** ou **Entrar na liga**; sem ele, o jogo funciona igual.

## O que é guardado

**Ligas da semana:** apelido, temporada, XP da semana, data e hora do envio e um código aleatório. Tudo é apagado depois de 4 semanas, ou na hora com **Sair da liga**.

**Bug do Dia:** apelido, dia, tempo, acertos, erros, início e fim da partida e um código aleatório. Tudo é apagado depois de 90 dias, ou na hora com **Tirar meu apelido do ranking**.

Nada de e-mail, conta, notas ou entregas. O IP não é gravado nas nossas tabelas (a função só conta pedidos por minuto na memória), mas o Supabase registra dados técnicos das conexões.

## O que há aqui

| Arquivo | Para que serve |
| --- | --- |
| `functions/bug-do-dia/agenda.ts` | Qual é o desafio de cada dia. **O jogo usa este mesmo arquivo.** |
| `functions/bug-do-dia/apelido.ts` | Regras do apelido, também usadas pelo jogo |
| `functions/bug-do-dia/regras.ts` | O que o servidor confere antes de aceitar um resultado |
| `functions/bug-do-dia/index.ts` | A função que recebe os pedidos do ranking |
| `functions/ligas/regras.ts` | Semana, limites e conferência das ligas. **O jogo usa este mesmo arquivo.** |
| `functions/ligas/index.ts` | A função que recebe os pedidos das ligas |
| `migrations/` | As tabelas, no esquema separado `bugquest` |

## Esconder um apelido impróprio

1. Abra o painel do Supabase e entre no projeto do ranking.
2. No menu, clique em **SQL Editor**.
3. Cole o comando abaixo, trocando o apelido, e clique em **Run**:

   ```sql
   update bugquest.partidas set oculta = true where apelido = 'APELIDO';
   update bugquest.ligas set oculta = true where apelido = 'APELIDO';
   ```

4. Confira: abra o Bug do Dia e clique em **Ver o ranking de hoje**, e abra a Praça. O apelido não deve aparecer.

Nas ligas, a pessoa recebe o aviso de que o apelido foi escondido e pode entrar de novo com outro.

## Se o ranking sair do ar

O plano gratuito pausa projetos com pouca atividade em 7 dias. No painel, abra o projeto e clique em **Resume project**. Enquanto isso, as pessoas continuam jogando sem ranking.

## Mudou a agenda, o apelido ou as regras?

O jogo e o servidor precisam concordar. Publique as duas funções e o jogo juntos:

```bash
npx supabase functions deploy bug-do-dia ligas --no-verify-jwt --project-ref SEU_PROJETO
```

`--no-verify-jwt` é de propósito: quem joga não tem conta. As funções conferem tudo por conta própria e só alcançam as tabelas do BugQuest.

## Num fork

1. Crie um projeto no Supabase e rode o SQL de `migrations/` no **SQL Editor**.
2. Publique as funções com o comando acima.
3. Troque `URL_RANKING` em `app/src/config.ts` pelo endereço da sua função `bug-do-dia` (o das ligas sai dele), ou deixe vazio para jogar sem ranking nem ligas.
4. Troque `URL_LIGAS` em `placar/index.html`.

## Trapaça

O código é aberto, então o ranking dificulta, mas não impede. O servidor mede o tempo e recusa tempo impossível, bug de outro dia, partida repetida e excesso de pedidos. Nas ligas, o XP vem do aparelho de cada pessoa: o servidor só limita a 6.000 por semana. Por isso não há prêmio.
