/**
 * Servidor do ranking do Bug do Dia (Supabase Edge Function).
 *
 * É público de propósito: quem joga não tem conta. Por isso ele mede o tempo, confere o
 * desafio do dia e só grava apelido, tempo e acertos. Nenhum IP é guardado nem registrado.
 *
 * Pedidos (POST, JSON):
 *   { acao: 'iniciar', dia }                                     -> { codigo }
 *   { acao: 'terminar', codigo, apelido, achados|acertos, erros } -> ranking
 *   { acao: 'ranking', dia, codigo? }                            -> ranking
 *   { acao: 'sair', codigos }                                    -> { apagadas }
 */
import postgres from 'npm:postgres@3.4.7';
import { diaBrasilia, INICIO_BUG_DO_DIA } from './agenda.ts';
import { conferirApelido } from './apelido.ts';
import { conferirFim } from './regras.ts';

const DIAS_GUARDADOS = 90;
const TOPO = 10;
const PEDIDOS_POR_MINUTO = 40;
const PARTIDAS_POR_MINUTO = 300;

// Uma conexão por instância: o banco é dividido com outro jogo.
const banco = postgres(Deno.env.get('SUPABASE_DB_URL') ?? '', { max: 1, idle_timeout: 30, connect_timeout: 5, prepare: false, onnotice: () => {} });

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
const responder = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const falhar = (erro: string, status: number, motivo?: string) => responder({ erro, motivo }, status);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ehCodigo = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);
const ehDia = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && v >= INICIO_BUG_DO_DIA;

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

/** Tudo roda numa transação curta, com o papel que só enxerga bugquest.partidas. */
function noBanco<T>(f: (sql: postgres.TransactionSql) => Promise<T>) {
  return banco.begin(async (sql) => {
    await sql`set local role bugquest_ranking`;
    await sql`set local statement_timeout = '4s'`;
    return await f(sql);
  });
}

async function verRanking(sql: postgres.TransactionSql, dia: string, codigo: string | null) {
  const linhas = await sql`
    with ordem as (
      select codigo, apelido, acertos, total, tempo_ms, row_number() over (order by acertos desc, tempo_ms, fim, codigo) as posicao, count(*) over () as jogadores
      from bugquest.partidas
      where dia = ${dia} and fim is not null and not oculta
    )
    select * from ordem where posicao <= ${TOPO} or codigo = ${codigo}::uuid order by posicao`;
  const montar = (l: postgres.Row) => ({ posicao: Number(l.posicao), apelido: l.apelido, acertos: l.acertos, total: l.total, tempoMs: l.tempo_ms, voce: l.codigo === codigo });
  const todas = linhas.map(montar);
  return { jogadores: Number(linhas[0]?.jogadores ?? 0), topo: todas.filter((l) => l.posicao <= TOPO), voce: todas.find((l) => l.voce) ?? null };
}

async function iniciar(dia: unknown) {
  const hoje = diaBrasilia();
  if (dia !== hoje) return falhar('outro-dia', 409);
  return await noBanco(async (sql) => {
    // Faxina: 90 dias de ranking, e um dia para partidas que ninguém terminou.
    await sql`delete from bugquest.partidas where dia < ${hoje}::date - ${DIAS_GUARDADOS}::int or (fim is null and inicio < now() - interval '1 day')`;
    const [{ n }] = await sql`select count(*)::int as n from bugquest.partidas where inicio > now() - interval '1 minute'`;
    if (n >= PARTIDAS_POR_MINUTO) return falhar('cheio', 429);
    const [linha] = await sql`insert into bugquest.partidas (dia, inicio) values (${hoje}, ${new Date()}) returning codigo`;
    return responder({ codigo: linha.codigo });
  });
}

/** `chegada`: hora em que o pedido chegou, para a espera pelo banco não contar no tempo de ninguém. */
async function terminar(corpo: Record<string, unknown>, chegada: number) {
  const { codigo } = corpo;
  if (!ehCodigo(codigo)) return falhar('invalido', 400);
  const nome = conferirApelido(typeof corpo.apelido === 'string' ? corpo.apelido.slice(0, 100) : '');
  if (!nome.ok) return falhar('apelido', 422, nome.motivo);
  return await noBanco(async (sql) => {
    const [p] = await sql`
      select dia::text as dia, fim, (extract(epoch from inicio) * 1000)::float8 as inicio_ms
      from bugquest.partidas where codigo = ${codigo} for update`;
    if (!p) return falhar('nao-encontrada', 404);
    // Pedido repetido (a resposta anterior se perdeu): devolve o que já valeu.
    if (p.fim) return responder(await verRanking(sql, p.dia, codigo));
    const r = conferirFim(p.dia, Math.max(0, chegada - p.inicio_ms), corpo);
    if (!r.ok) {
      if (r.erro === 'tempo-esgotado') await sql`delete from bugquest.partidas where codigo = ${codigo}`;
      return falhar(r.erro, 422);
    }
    if (r.acertos === 0) {
      await sql`delete from bugquest.partidas where codigo = ${codigo}`;
      return responder(await verRanking(sql, p.dia, null));
    }
    await sql`
      update bugquest.partidas
      set fim = ${new Date(chegada)}, apelido = ${nome.apelido}, acertos = ${r.acertos}, total = ${r.total}, erros = ${r.erros}, tempo_ms = ${r.tempoMs}
      where codigo = ${codigo}`;
    return responder(await verRanking(sql, p.dia, codigo));
  });
}

async function sair(codigos: unknown) {
  if (!Array.isArray(codigos) || codigos.length > 100 || !codigos.every(ehCodigo)) return falhar('invalido', 400);
  if (!codigos.length) return responder({ apagadas: 0 });
  return await noBanco(async (sql) => {
    const apagadas = await sql`delete from bugquest.partidas where codigo in ${sql(codigos as string[])}`;
    return responder({ apagadas: apagadas.count });
  });
}

Deno.serve(async (pedido) => {
  const chegada = Date.now();
  if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (pedido.method !== 'POST') return falhar('invalido', 405);
  if (pedidosDemais(pedido.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '?')) return falhar('devagar', 429);

  let corpo: Record<string, unknown>;
  try {
    const texto = await pedido.text();
    if (texto.length > 6000) return falhar('invalido', 413);
    corpo = JSON.parse(texto);
    if (!corpo || typeof corpo !== 'object') return falhar('invalido', 400);
  } catch {
    return falhar('invalido', 400);
  }

  try {
    switch (corpo.acao) {
      case 'iniciar':
        return await iniciar(corpo.dia);
      case 'terminar':
        return await terminar(corpo, chegada);
      case 'ranking': {
        const { dia, codigo } = corpo;
        if (!ehDia(dia)) return falhar('invalido', 400);
        return responder(await noBanco((sql) => verRanking(sql, dia, ehCodigo(codigo) ? codigo : null)));
      }
      case 'sair':
        return await sair(corpo.codigos);
      default:
        return falhar('invalido', 400);
    }
  } catch (e) {
    console.error('ranking:', e instanceof Error ? e.message : 'erro');
    return falhar('fora-do-ar', 503);
  }
});
