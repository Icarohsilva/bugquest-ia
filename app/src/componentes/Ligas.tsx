import { useState } from 'react';
import { diaBrasilia } from '../jogo/agenda';
import { URL_JOGO } from '../config';
import { grade } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { deDia, semanaISO } from '../jogo/datas';
import { acharNaLiga, fimDaSemana, medalha, periodoDaSemana, posicaoCom, temporadaNaSemana, type Liga } from '../jogo/ligas';
import { ligaSemanal } from '../jogo/mentor';
import { CompartilharTexto } from './CompartilharTexto';

export interface PlacarDasLigas {
  semana: string;
  ligas: Liga[];
  semanaPassada: { semana: string; ligas: Liga[] };
}

const pessoas = (n: number) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;

export function Ligas({ placar }: { placar: PlacarDasLigas }) {
  const progresso = useJogo((s) => s.progresso);
  const { participaRanking, usuarioGithub: usuario } = useJogo((s) => s.config.comunidade);
  const hoje = diaBrasilia();
  const semanaDeHoje = semanaISO(deDia(hoje));
  /** O robô refaz o placar a cada 6 horas: na segunda cedo ele ainda pode mostrar a semana que acabou. */
  const encerrada = placar.semana !== semanaDeHoje;
  const minha = temporadaNaSemana(progresso.avaliacoes.filter((a) => a.aprovado), semanaDeHoje, grade);
  const [aberta, setAberta] = useState(minha);
  const liga = placar.ligas.find((l) => l.temporada === aberta) ?? placar.ligas[0];
  const vencedores = placar.semanaPassada.ligas.filter((l) => l.pessoas.length > 0);
  const premio = placar.semanaPassada.ligas.map((l) => ({ l, p: acharNaLiga(l, usuario) })).find(({ p }) => p && p.posicao <= 3);

  return (
    <section className="cartao grid grid-cols-1 gap-4" aria-labelledby="ligas">
      <div>
        <h2 id="ligas" className="text-xl font-extrabold">
          🏆 Ligas da semana
        </h2>
        <p className="ajuda">
          {periodoDaSemana(placar.semana)} · {encerrada ? 'semana encerrada. A nova já começou e aparece aqui em algumas horas.' : `${fimDaSemana(placar.semana, hoje)}.`} Você disputa só com quem está na mesma temporada da trilha, e toda segunda começa do zero.
        </p>
      </div>

      {premio?.p && (
        <div className="grid grid-cols-1 justify-items-center gap-3 rounded-2xl border-2 border-limao-400 bg-limao-100 p-4 text-center text-slate-900">
          <p className="text-lg font-extrabold">
            {medalha(premio.p.posicao)} Você ficou em {premio.p.posicao}º lugar na semana passada!
          </p>
          <CompartilharTexto
            url={URL_JOGO}
            texto={`${medalha(premio.p.posicao)} Fiquei em ${premio.p.posicao}º lugar na liga da Temporada ${premio.l.temporada} (${premio.l.titulo}) do BugQuest.IA, com ${premio.p.xp} XP na semana.\n\nÉ um jogo gratuito para aprender Testes de Software com IA. Vem disputar comigo:\n${URL_JOGO}`}
          />
        </div>
      )}

      <MinhaSituacao liga={encerrada ? undefined : placar.ligas.find((l) => l.temporada === minha)} temporada={minha} participa={participaRanking && !!usuario} usuario={usuario} xpNoJogo={ligaSemanal(progresso, deDia(hoje)).atual} />

      <div role="group" aria-label="Escolha a liga" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {placar.ligas.map((l) => (
          <button
            key={l.temporada}
            type="button"
            aria-pressed={l.temporada === liga.temporada}
            onClick={() => setAberta(l.temporada)}
            className={`min-h-14 rounded-2xl border-2 px-2 py-1 text-sm font-extrabold ${l.temporada === liga.temporada ? 'border-uva-600 bg-uva-100 text-uva-900 dark:bg-uva-900 dark:text-uva-50' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'}`}
          >
            Temporada {l.temporada}
            {l.temporada === minha && <span className="block text-xs font-bold">sua liga</span>}
          </button>
        ))}
      </div>

      <div>
        <h3 className="font-extrabold">
          Temporada {liga.temporada}: {liga.titulo}
        </h3>
        <p className="ajuda">
          {liga.inscritos === 0 ? 'Ninguém participa desta liga ainda.' : `${pessoas(liga.inscritos)} nesta liga, ${liga.pessoas.length} já ${liga.pessoas.length === 1 ? 'pontuou' : 'pontuaram'}.`}
        </p>
        {liga.pessoas.length === 0 ? (
          <p className="mt-2 rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center font-bold dark:border-slate-600">🥇 O primeiro lugar está vago. {liga.temporada === minha ? 'Pode ser seu.' : ''}</p>
        ) : (
          <Lista liga={liga} usuario={usuario} />
        )}
      </div>

      {vencedores.length > 0 && (
        <details>
          <summary className="cursor-pointer font-extrabold">🎖️ Pódio da semana passada ({periodoDaSemana(placar.semanaPassada.semana)})</summary>
          <div className="mt-3 grid gap-4">
            {vencedores.map((l) => (
              <div key={l.temporada}>
                <h3 className="font-extrabold">
                  Temporada {l.temporada}: {l.titulo}
                </h3>
                <Lista liga={l} usuario={usuario} />
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

function Lista({ liga, usuario }: { liga: Liga; usuario: string }) {
  const eu = acharNaLiga(liga, usuario);
  return (
    <ol className="mt-2 grid gap-1" aria-label={`Classificação da Temporada ${liga.temporada}`}>
      {liga.pessoas.map((p) => (
        <li key={p.usuario} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${p === eu ? 'bg-uva-100 font-bold text-uva-900 dark:bg-uva-900 dark:text-uva-50' : ''}`}>
          <span className="w-10 shrink-0 font-extrabold">
            <span aria-hidden="true">{medalha(p.posicao)}</span>
            {p.posicao}º
          </span>
          <span className="min-w-0 flex-1 wrap-anywhere">
            {p.apelido} <span className="text-sm">@{p.usuario}</span>
            {p === eu && ' (você)'}
            {p.alertas.length > 0 && (
              <span title={p.alertas.join('; ')}>
                {' '}
                <span aria-hidden="true">⚠️</span>
                <span className="sr-only">Em conferência: {p.alertas.join('; ')}</span>
              </span>
            )}
          </span>
          <span className="shrink-0 font-extrabold">{p.xp} XP</span>
        </li>
      ))}
    </ol>
  );
}

/** O que a pessoa precisa saber agora: como entrar, o que publicar ou quem passar. */
function MinhaSituacao({ liga, temporada, participa, usuario, xpNoJogo }: { liga?: Liga; temporada: number; participa: boolean; usuario: string; xpNoJogo: number }) {
  const caixa = 'grid gap-2 rounded-2xl border-2 border-uva-300 bg-uva-50 p-4 dark:border-uva-700 dark:bg-violet-950/40';
  if (!participa) {
    return (
      <div className={caixa}>
        <p className="font-extrabold">
          Sua liga seria a da Temporada {temporada}, com {xpNoJogo} XP nesta semana.
        </p>
        <p>Participar é opcional. Para entrar:</p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>
            Abra as{' '}
            <a className="link" href="#/config">
              Configurações
            </a>{' '}
            e vá até “Modo comunidade”.
          </li>
          <li>Preencha seu usuário do GitHub e o token (o passo a passo está lá).</li>
          <li>Marque “Aparecer no ranking e nas ligas da semana” e toque em “Sincronizar agora”.</li>
        </ol>
        <p className="ajuda">Ao sincronizar, ficam públicos seu usuário, apelido, XP e progresso na trilha. A lista completa está em Configurações.</p>
      </div>
    );
  }
  if (!liga) return null;
  const publicado = acharNaLiga(liga, usuario)?.xp ?? 0;
  const { posicao, falta } = posicaoCom(liga, usuario, Math.max(publicado, xpNoJogo));
  if (xpNoJogo === 0 && publicado === 0) return <p className={`${caixa} font-bold`}>Você ainda não fez XP nesta semana. Uma lição já coloca você na disputa.</p>;
  return (
    <div className={caixa}>
      <p className="font-extrabold">
        {xpNoJogo > publicado ? `Com seus ${xpNoJogo} XP desta semana, você fica em ${posicao}º lugar.` : `Você está em ${posicao}º lugar, com ${publicado} XP.`}
      </p>
      <p>{falta ? `Faltam ${falta.xp} XP para passar ${falta.apelido}.` : 'Ninguém está na sua frente. Segure a liderança!'}</p>
      {xpNoJogo > publicado && (
        <p>
          O placar ainda mostra {publicado} XP. Para atualizar, abra as{' '}
          <a className="link" href="#/config">
            Configurações
          </a>{' '}
          e toque em “Sincronizar agora”.
        </p>
      )}
    </div>
  );
}
