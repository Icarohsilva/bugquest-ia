/**
 * Servidor das ligas da semana (Supabase Edge Function).
 *
 * É público de propósito: quem joga não tem conta. Só grava apelido, temporada e XP da semana
 * de quem escolheu participar. Nenhum IP é guardado nem registrado.
 *
 * Pedidos (POST, JSON):
 *   { acao: 'enviar', codigo, semana, temporada, apelido, xp } -> ligas
 *   { acao: 'ver', codigo? }                                  -> ligas
 *   { acao: 'sair', codigo }                                  -> { apagadas }
 */
import postgres from 'npm:postgres@3.4.7';
import { conferirApelido } from '../bug-do-dia/apelido.ts';
import { conferirEnvio, semanaAntes, semanaAtual, SEMANAS_GUARDADAS, TEMPORADAS } from './regras.ts';

const TOPO = 20;
const PEDIDOS_POR_MINUTO = 40;
const NOVOS_POR_MINUTO = 300;

// Uma conexão por instância: o banco é dividido com outro jogo.
const banco = postgres(Deno.env.get('SUPABASE_DB_URL') ?? '', { max: 1, idle_timeout: 30, connect_timeout: 5, prepare: false, onnotice: () => {} });

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
const responder = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const falhar = (erro: string, status: number, motivo?: string) => responder({ erro, motivo }, status);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ehCodigo = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

/** Contagem de pedidos só na memória desta instância; some sozinha e nunca vai para o banco. */
const contagem = new Map<string, { n: number; ate: number }>();
function pedidosDemais(origem: string): boolean {
  const agora = Date.now();
  if (contagem.size > 5000) contagem.clear();
  const atual = contagem.get(origem);
  if (!atual || atual.ate < agora) {
    contagem.set(origem, { n: 1, ate: agora + 60_000 });
    return false;
  }
  return ++atual.n > PEDIDOS_POR_MINUTO;
}

/** Tudo roda numa transação curta, com o papel que só enxerga as tabelas do BugQuest. */
function noBanco<T>(f: (sql: postgres.TransactionSql) => Promise<T>) {
  return banco.begin(async (sql) => {
    await sql`set local role bugquest_ranking`;
    await sql`set local statement_timeout = '4s'`;
    return await f(sql);
  });
}

async function verLigas(sql: postgres.TransactionSql, semana: string, codigo: string | null) {
  const passada = semanaAntes(semana);
  // Empate divide a posição: 1º, 1º, 3º.
  const linhas = await sql`
    with ordem as (
      select codigo, semana, temporada, apelido, xp,
        rank() over (partition by semana, temporada order by xp desc) as posicao,
        row_number() over (partition by semana, temporada order by xp desc, atualizado, codigo) as n,
        count(*) over (partition by semana, temporada) as pessoas
      from bugquest.ligas
      where semana in (${semana}::date, ${passada}::date) and not oculta
    )
    select codigo, semana::text as semana, temporada, apelido, xp, posicao, pessoas from ordem
    where n <= ${TOPO} or codigo = ${codigo}::uuid
    order by semana, temporada, n`;
  const montar = (qual: string, ate: number) =>
    Array.from({ length: TEMPORADAS }, (_, i) => {
      const daLiga = linhas.filter((l) => l.semana === qual && l.temporada === i + 1);
      return {
        temporada: i + 1,
        pessoas: Number(daLiga[0]?.pessoas ?? 0),
        lista: daLiga.map((l) => ({ posicao: Number(l.posicao), apelido: l.apelido, xp: l.xp, voce: l.codigo === codigo })).filter((l) => l.posicao <= ate || l.voce),
      };
    });
  const minha = linhas.find((l) => l.semana === semana && l.codigo === codigo);
  const [proxima] = minha ? await sql`select apelido, xp from bugquest.ligas where semana = ${semana}::date and temporada = ${minha.temporada} and xp > ${minha.xp} and not oculta order by xp, atualizado limit 1` : [];
  const [escondida] = codigo && !minha ? await sql`select 1 from bugquest.ligas where codigo = ${codigo}::uuid and oculta limit 1` : [];
  return {
    semana,
    ligas: montar(semana, Infinity),
    passada: { semana: passada, ligas: montar(passada, 3) },
    voce: minha ? { temporada: minha.temporada, posicao: Number(minha.posicao), xp: minha.xp, proxima: proxima ? { apelido: proxima.apelido, xp: proxima.xp } : null } : null,
    escondida: !!escondida,
  };
}

async function enviar(corpo: Record<string, unknown>) {
  const { codigo } = corpo;
  if (!ehCodigo(codigo)) return falhar('invalido', 400);
  const nome = conferirApelido(typeof corpo.apelido === 'string' ? corpo.apelido.slice(0, 100) : '');
  if (!nome.ok) return falhar('apelido', 422, nome.motivo);
  const semana = semanaAtual();
  const r = conferirEnvio(corpo, semana);
  if (!r.ok) return falhar(r.erro, r.erro === 'outra-semana' ? 409 : 400);
  return await noBanco(async (sql) => {
    await sql`delete from bugquest.ligas where semana < ${semana}::date - ${SEMANAS_GUARDADAS * 7}::int`;
    const [{ n }] = await sql`
      select count(*)::int as n from bugquest.ligas
      where semana = ${semana}::date and criado > now() - interval '1 minute'
        and not exists (select 1 from bugquest.ligas where codigo = ${codigo}::uuid and semana = ${semana}::date)`;
    if (n >= NOVOS_POR_MINUTO) return falhar('cheio', 429);
    // Quem foi escondido continua escondido na semana seguinte. O XP da semana só sobe.
    await sql`
      insert into bugquest.ligas as l (codigo, semana, temporada, apelido, xp, oculta)
      values (${codigo}::uuid, ${semana}::date, ${r.temporada}, ${nome.apelido}, ${r.xp}, exists (select 1 from bugquest.ligas where codigo = ${codigo}::uuid and oculta))
      on conflict (codigo, semana) do update
      set apelido = excluded.apelido, xp = excluded.xp, atualizado = now()
      where excluded.xp > l.xp`;
    return responder(await verLigas(sql, semana, codigo));
  });
}

async function sair(codigo: unknown) {
  if (!ehCodigo(codigo)) return falhar('invalido', 400);
  return await noBanco(async (sql) => {
    const apagadas = await sql`delete from bugquest.ligas where codigo = ${codigo}::uuid`;
    return responder({ apagadas: apagadas.count });
  });
}

Deno.serve(async (pedido) => {
  if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (pedido.method !== 'POST') return falhar('invalido', 405);
  if (pedidosDemais(pedido.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '?')) return falhar('devagar', 429);

  let corpo: Record<string, unknown>;
  try {
    const texto = await pedido.text();
    if (texto.length > 1000) return falhar('invalido', 413);
    corpo = JSON.parse(texto);
    if (!corpo || typeof corpo !== 'object') return falhar('invalido', 400);
  } catch {
    return falhar('invalido', 400);
  }

  try {
    switch (corpo.acao) {
      case 'enviar':
        return await enviar(corpo);
      case 'ver': {
        const { codigo } = corpo;
        return responder(await noBanco((sql) => verLigas(sql, semanaAtual(), ehCodigo(codigo) ? codigo : null)));
      }
      case 'sair':
        return await sair(corpo.codigo);
      default:
        return falhar('invalido', 400);
    }
  } catch (e) {
    console.error('ligas:', e instanceof Error ? e.message : 'erro');
    return falhar('fora-do-ar', 503);
  }
});
