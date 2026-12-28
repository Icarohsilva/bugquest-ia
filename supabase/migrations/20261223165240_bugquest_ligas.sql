-- Ligas da semana (BugQuest.IA). Fica no mesmo esquema do ranking e não toca em nenhuma outra tabela.

create table bugquest.ligas (
  -- Sorteado no aparelho de quem joga. É o que permite atualizar ou apagar; nunca sai do servidor.
  codigo uuid not null,
  -- A segunda-feira da semana, no horário de Brasília.
  semana date not null check (extract(isodow from semana) = 1),
  temporada smallint not null check (temporada between 1 and 4),
  apelido text not null check (char_length(apelido) between 2 and 20),
  xp integer not null check (xp between 1 and 6000),
  criado timestamptz not null default now(),
  atualizado timestamptz not null default now(),
  -- O mantenedor marca true no painel para esconder um apelido impróprio.
  oculta boolean not null default false,
  primary key (codigo, semana)
);

comment on table bugquest.ligas is 'Ligas da semana: só apelido, temporada e XP da semana de quem escolheu participar. Apagado depois de 4 semanas.';

create index ligas_ordem on bugquest.ligas (semana, temporada, xp desc);

grant select, insert, update, delete on bugquest.ligas to bugquest_ranking;
alter table bugquest.ligas enable row level security;
create policy "só a função das ligas" on bugquest.ligas for all to bugquest_ranking using (true) with check (true);
