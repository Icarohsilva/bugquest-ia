import { useEffect, useRef, useState } from 'react';
import { useJogo } from '../estado/loja';
import { formatarTempo, type ResultadoBugDoDia } from '../jogo/bugDoDia';
import { ErroRanking, sairDoRanking, terminarNoRanking, verRanking, type LinhaRanking, type Ranking } from '../jogo/ranking';

const mensagem = (e: unknown) => (e instanceof ErroRanking ? e.message : 'O ranking está fora do ar agora.');

/** Ranking do dia: manda a partida que acabou de terminar, ou só mostra o ranking para quem pedir. */
export function PainelRanking({ dia, resultado, achados }: { dia: string; resultado: ResultadoBugDoDia; achados: number[] }) {
  const atualizar = useJogo((s) => s.atualizarRankingDoDia);
  const esquecer = useJogo((s) => s.esquecerRanking);
  const registro = useJogo((s) => s.progresso.bugDoDia);
  const [ranking, setRanking] = useState<Ranking | null>(null);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const comecou = useRef(false);
  const meu = resultado.ranking;

  async function mostrar(pedido: Promise<Ranking>) {
    setOcupado(true);
    setAviso('');
    try {
      const r = await pedido;
      setRanking(r);
      return r;
    } catch (e) {
      setAviso(mensagem(e));
      throw e;
    } finally {
      setOcupado(false);
    }
  }

  async function enviar() {
    if (!meu) return;
    const acertos = resultado.respostas.filter(Boolean).length;
    try {
      const r = await mostrar(terminarNoRanking({ codigo: meu.codigo, apelido: meu.apelido, erros: resultado.erros ?? 0, ...(resultado.formato === 'ache-os-bugs' ? { achados } : { acertos }) }));
      if (r.voce) atualizar(dia, { estado: 'dentro', posicao: r.voce.posicao, jogadores: r.jogadores }, r.voce.tempoMs);
      else atualizar(dia, { estado: 'fora', motivo: 'Para entrar no ranking, é preciso acertar pelo menos um.' });
    } catch (e) {
      atualizar(dia, { estado: 'fora', motivo: mensagem(e) });
    }
  }

  async function abrir() {
    const r = await mostrar(verRanking(dia, meu?.estado === 'dentro' ? meu.codigo : undefined)).catch(() => null);
    if (r?.voce && meu) atualizar(dia, { posicao: r.voce.posicao, jogadores: r.jogadores });
  }

  useEffect(() => {
    if (comecou.current || !meu) return;
    comecou.current = true;
    if (meu.estado === 'enviando') void enviar();
    else if (meu.estado === 'dentro') void abrir();
    // Só ao abrir a tela: depois disso, quem atualiza é o botão.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sair() {
    const codigos = Object.values(registro).flatMap((r) => (r.ranking ? [r.ranking.codigo] : []));
    setOcupado(true);
    try {
      await sairDoRanking(codigos);
      esquecer();
      setRanking(null);
      setAviso('Pronto: seu apelido saiu do ranking de todos os dias.');
    } catch (e) {
      setAviso(mensagem(e));
    } finally {
      setOcupado(false);
    }
  }

  const foraDoTopo = ranking?.voce && !ranking.topo.some((l) => l.voce) ? ranking.voce : null;
  return (
    <section className="cartao grid grid-cols-1 gap-3" aria-labelledby="ranking" aria-busy={ocupado}>
      <h2 id="ranking" className="text-xl font-extrabold">
        🏆 Ranking de hoje
      </h2>
      {meu?.estado === 'enviando' && <p role="status">Enviando seu tempo…</p>}
      {meu?.estado === 'dentro' && meu.posicao && (
        <p role="status" className="text-lg font-extrabold">
          {meu.jogadores === 1 ? 'Você é a primeira pessoa de hoje no ranking!' : `Você está em ${meu.posicao}º de ${meu.jogadores} hoje.`}
        </p>
      )}
      {meu?.estado === 'fora' && (
        <p role="status" className="font-bold">
          {meu.motivo}
        </p>
      )}
      {ranking && ranking.topo.length > 0 && (
        <ol className="grid grid-cols-1 gap-1">
          {ranking.topo.map((l) => (
            <LinhaDoRanking key={l.posicao} linha={l} />
          ))}
          {foraDoTopo && (
            <>
              <li aria-hidden="true" className="text-center font-bold">
                …
              </li>
              <LinhaDoRanking linha={foraDoTopo} />
            </>
          )}
        </ol>
      )}
      {ranking && ranking.topo.length === 0 && <p>Ninguém entrou no ranking de hoje ainda.</p>}
      <p role="status" className="ajuda min-h-5">
        {meu?.estado === 'fora' && aviso === meu.motivo ? '' : aviso}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="botao-secundario" disabled={ocupado} onClick={() => void abrir()}>
          {ranking ? 'Atualizar' : 'Ver o ranking de hoje'}
        </button>
        {meu?.estado === 'dentro' && (
          <button type="button" className="link" disabled={ocupado} onClick={() => void sair()}>
            Tirar meu apelido do ranking
          </button>
        )}
      </div>
    </section>
  );
}

function LinhaDoRanking({ linha }: { linha: LinhaRanking }) {
  return (
    <li className={`flex items-center gap-3 rounded-xl px-3 py-2 ${linha.voce ? 'bg-uva-600 font-extrabold text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
      <span className="w-9 font-mono">{linha.posicao}º</span>
      <span className="min-w-0 flex-1 truncate">
        {linha.apelido}
        {linha.voce && ' (você)'}
      </span>
      <span className="font-mono">
        {linha.acertos}/{linha.total}
      </span>
      <span className="w-14 text-right font-mono">{formatarTempo(linha.tempoMs)}</span>
    </li>
  );
}
