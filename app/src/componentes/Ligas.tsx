import { useEffect, useRef, useState } from 'react';
import { URL_JOGO, URL_LIGAS } from '../config';
import { grade } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { diaBrasilia } from '../jogo/agenda';
import { APELIDO_MAX, conferirApelido } from '../jogo/apelido';
import { fimDaSemana, medalha, periodoDaSemana, semanaAtual, temporadaNaSemana, xpNaSemana, type Liga, type VisaoDasLigas } from '../jogo/ligas';
import { enviarXpDaSemana, motivoDaLiga, sairDaLiga, verLigas } from '../jogo/ligasOnline';
import { CompartilharTexto } from './CompartilharTexto';

const titulo = (temporada: number) => grade.temporadas.find((t) => t.numero === temporada)?.titulo ?? '';

export function Ligas() {
  const progresso = useJogo((s) => s.progresso);
  const entrar = useJogo((s) => s.entrarNaLiga);
  const participa = !!progresso.liga;
  const [visao, setVisao] = useState<VisaoDasLigas | null>(null);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(true);
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const caixa = useRef<HTMLDivElement>(null);

  const semana = visao?.semana ?? semanaAtual();
  const minha = visao?.voce?.temporada ?? temporadaNaSemana(progresso.avaliacoes.filter((a) => a.aprovado), semana, grade);
  const xp = xpNaSemana(progresso.xp, semana);

  async function atualizar() {
    setOcupado(true);
    let motivo = '';
    try {
      const enviada = await enviarXpDaSemana().catch((e: unknown) => {
        motivo = motivoDaLiga(e);
        return null;
      });
      setVisao(enviada ?? (await verLigas()));
    } catch (e) {
      motivo = motivoDaLiga(e);
    }
    setAviso(motivo);
    setOcupado(false);
  }

  useEffect(() => {
    if (URL_LIGAS) void atualizar();
  }, []);

  if (!URL_LIGAS) return null;

  async function participar(apelido: string) {
    entrar(apelido);
    caixa.current?.focus();
    await atualizar();
  }

  async function sair() {
    setOcupado(true);
    try {
      await sairDaLiga();
      caixa.current?.focus();
      await atualizar();
      setAviso('Pronto: você saiu, e seus dados foram apagados das ligas.');
    } catch (e) {
      setAviso(motivoDaLiga(e));
      setOcupado(false);
    }
  }

  const aberta = escolhida ?? minha;
  const liga = visao?.ligas.find((l) => l.temporada === aberta);
  const vencedores = visao?.passada.ligas.filter((l) => l.lista.length > 0) ?? [];
  const premio = vencedores.flatMap((l) => l.lista.filter((p) => p.voce && p.posicao <= 3).map((p) => ({ ...p, temporada: l.temporada })))[0];

  return (
    <section className="cartao grid grid-cols-1 gap-4" aria-labelledby="ligas" aria-busy={ocupado}>
      <div>
        <h2 id="ligas" className="text-xl font-extrabold">
          🏆 Ligas da semana
        </h2>
        <p className="ajuda">
          {periodoDaSemana(semana)} · {fimDaSemana(semana, diaBrasilia())}. Você disputa só com quem está na mesma temporada da trilha, e toda segunda começa do zero.
        </p>
      </div>

      {premio && (
        <div className="grid grid-cols-1 justify-items-center gap-3 rounded-2xl border-2 border-limao-400 bg-limao-100 p-4 text-center text-slate-900 dark:bg-slate-800 dark:text-slate-50">
          <p className="text-lg font-extrabold">
            {medalha(premio.posicao)} Você ficou em {premio.posicao}º lugar na semana passada!
          </p>
          <CompartilharTexto
            url={URL_JOGO}
            texto={`${medalha(premio.posicao)} Fiquei em ${premio.posicao}º lugar na liga da Temporada ${premio.temporada} (${titulo(premio.temporada)}) do BugQuest.IA, com ${premio.xp} XP na semana.\n\nÉ um jogo gratuito para aprender Testes de Software com IA. Vem disputar comigo:\n${URL_JOGO}`}
          />
        </div>
      )}

      <div ref={caixa} tabIndex={-1} className="grid gap-2 rounded-2xl border-2 border-uva-300 bg-uva-50 p-4 dark:border-uva-700 dark:bg-violet-950/40">
        {participa ? <MinhaSituacao visao={visao} xp={xp} ocupado={ocupado} aoSair={() => void sair()} /> : <Entrar temporada={minha} xp={xp} aoEntrar={(a) => void participar(a)} />}
      </div>

      <p role="status" className={aviso ? 'font-bold' : 'sr-only'}>
        {aviso}
      </p>

      {liga && (
        <>
          <div role="group" aria-label="Escolha a liga" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {visao!.ligas.map(({ temporada }) => (
              <button
                key={temporada}
                type="button"
                aria-pressed={temporada === aberta}
                onClick={() => setEscolhida(temporada)}
                className={`min-h-14 rounded-2xl border-2 px-2 py-1 text-sm font-extrabold ${temporada === aberta ? 'border-uva-600 bg-uva-100 text-uva-900 dark:bg-uva-900 dark:text-uva-50' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'}`}
              >
                Temporada {temporada}
                {temporada === minha && <span className="block text-xs font-bold">sua liga</span>}
              </button>
            ))}
          </div>

          <div>
            <h3 className="font-extrabold">
              Temporada {aberta}: {titulo(aberta)}
            </h3>
            {liga.pessoas === 0 ? (
              <p className="mt-2 rounded-2xl border-2 border-dashed border-slate-300 p-4 text-center font-bold dark:border-slate-600">🥇 O primeiro lugar está vago. {aberta === minha ? 'Pode ser seu.' : ''}</p>
            ) : (
              <>
                <p className="ajuda">{liga.pessoas === 1 ? '1 pessoa pontuou nesta semana.' : `${liga.pessoas} pessoas pontuaram nesta semana.`}</p>
                <Lista liga={liga} />
              </>
            )}
          </div>

          {vencedores.length > 0 && (
            <details>
              <summary className="cursor-pointer font-extrabold">🎖️ Pódio da semana passada ({periodoDaSemana(visao!.passada.semana)})</summary>
              <div className="mt-3 grid gap-4">
                {vencedores.map((l) => (
                  <div key={l.temporada}>
                    <h3 className="font-extrabold">
                      Temporada {l.temporada}: {titulo(l.temporada)}
                    </h3>
                    <Lista liga={l} />
                  </div>
                ))}
              </div>
            </details>
          )}
        </>
      )}

      <button type="button" className="botao-secundario justify-self-start" disabled={ocupado} onClick={() => void atualizar()}>
        {ocupado ? 'Carregando…' : visao ? 'Atualizar as ligas' : 'Tentar de novo'}
      </button>
    </section>
  );
}

function Lista({ liga }: { liga: Liga }) {
  return (
    <ol className="mt-2 grid gap-1" aria-label={`Classificação da Temporada ${liga.temporada}`}>
      {liga.lista.map((p, i) => (
        <li key={i} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${p.voce ? 'bg-uva-100 font-bold text-uva-900 dark:bg-uva-900 dark:text-uva-50' : ''}`}>
          <span className="w-12 shrink-0 font-extrabold">
            <span aria-hidden="true">{medalha(p.posicao)}</span>
            {p.posicao}º
          </span>
          <span className="min-w-0 flex-1 wrap-anywhere">
            {p.apelido}
            {p.voce && ' (você)'}
          </span>
          <span className="shrink-0 font-extrabold">{p.xp} XP</span>
        </li>
      ))}
    </ol>
  );
}

function Entrar({ temporada, xp, aoEntrar }: { temporada: number; xp: number; aoEntrar: (apelido: string) => void }) {
  const sugerido = useJogo((s) => s.progresso.apelidoRanking ?? s.perfil?.apelido ?? '');
  const [apelido, setApelido] = useState(() => (conferirApelido(sugerido).ok ? sugerido : ''));
  const [erro, setErro] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const r = conferirApelido(apelido);
        if (r.ok) return aoEntrar(r.apelido);
        setErro(r.motivo);
        campo.current?.focus();
      }}
    >
      <p className="font-extrabold">
        Sua liga seria a da Temporada {temporada}, com {xp} XP nesta semana.
      </p>
      <div className="grid gap-1">
        <label htmlFor="apelido-liga" className="rotulo">
          Seu apelido na liga
        </label>
        <input ref={campo} id="apelido-liga" className="campo" value={apelido} maxLength={APELIDO_MAX} autoComplete="nickname" aria-invalid={!!erro} aria-describedby="erro-apelido-liga aviso-liga" onChange={(e) => (setApelido(e.target.value), setErro(''))} />
        <p id="erro-apelido-liga" role="alert" className="text-sm font-bold text-rose-700 dark:text-rose-300">
          {erro}
        </p>
      </div>
      <button type="submit" className="botao-primario justify-self-start">
        Entrar na liga
      </button>
      <p id="aviso-liga" className="ajuda">
        Participar é opcional e não precisa de conta. O jogo envia só seu apelido, sua temporada e seu XP da semana, e atualiza sozinho quando você ganha XP. Todo mundo pode ver. Os dados são apagados depois de 4 semanas, ou na hora em que você sair.
      </p>
    </form>
  );
}

/** O que a pessoa precisa saber agora: a posição e quem dá para passar. */
function MinhaSituacao({ visao, xp, ocupado, aoSair }: { visao: VisaoDasLigas | null; xp: number; ocupado: boolean; aoSair: () => void }) {
  const apelido = useJogo((s) => s.progresso.liga?.apelido);
  const voce = visao?.voce;
  return (
    <>
      {visao?.escondida ? (
        <p className="font-bold">O mantenedor do jogo escondeu o apelido “{apelido}”. Para voltar, saia da liga e entre com outro apelido.</p>
      ) : voce ? (
        <>
          <p className="font-extrabold">
            {medalha(voce.posicao)} Você está em {voce.posicao}º lugar, com {voce.xp} XP.
          </p>
          <p>{voce.proxima ? `Faltam ${voce.proxima.xp - voce.xp + 1} XP para passar ${voce.proxima.apelido}.` : 'Ninguém está na sua frente. Segure a liderança!'}</p>
        </>
      ) : xp === 0 ? (
        <p className="font-bold">Você está na liga como “{apelido}”. Faça uma lição: seu primeiro XP da semana já coloca você na disputa.</p>
      ) : (
        <p className="font-bold">
          Você está na liga como “{apelido}”, com {xp} XP nesta semana. {ocupado ? 'Buscando sua posição…' : 'Sua posição aparece assim que o servidor responder.'}
        </p>
      )}
      <button type="button" className="link justify-self-start" disabled={ocupado} onClick={aoSair}>
        Sair da liga
      </button>
    </>
  );
}
