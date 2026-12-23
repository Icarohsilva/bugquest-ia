-- Ranking do Bug do Dia (BugQuest.IA).
-- Fica num esquema próprio, fora da API pública do Supabase. Não toca em nenhuma outra tabela.

create schema if not exists bugquest;
revoke all on schema bugquest from public;

create table bugquest.partidas (
  codigo uuid primary key default gen_random_uuid(),
  dia date not null,
  inicio timestamptz not null default now(),
  fim timestamptz,
  apelido text check (char_length(apelido) between 2 and 20),
  acertos smallint check (acertos between 0 and 10),
  total smallint check (total between 1 and 10),
  erros smallint check (erros between 0 and 100),
  tempo_ms integer check (tempo_ms > 0),
  -- O mantenedor marca true no painel para esconder um apelido impróprio.
  oculta boolean not null default false,
  check (fim is null or (apelido is not null and acertos is not null and total is not null and erros is not null and tempo_ms is not null))
);

comment on table bugquest.partidas is 'Bug do Dia: só apelido, tempo e acertos de quem escolheu jogar valendo ranking. Apagado depois de 90 dias.';

create index partidas_ranking on bugquest.partidas (dia, acertos desc, tempo_ms, fim) where fim is not null and not oculta;
create index partidas_inicio on bugquest.partidas (inicio);

-- A função do ranking usa este papel, que só enxerga esta tabela.
create role bugquest_ranking nologin noinherit;
grant bugquest_ranking to postgres;
grant usage on schema bugquest to bugquest_ranking;
grant select, insert, update, delete on bugquest.partidas to bugquest_ranking;

alter table bugquest.partidas enable row level security;
create policy "só a função do ranking" on bugquest.partidas for all to bugquest_ranking using (true) with check (true);
