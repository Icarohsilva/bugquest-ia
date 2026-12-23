import { useEffect, useMemo, useState } from 'react';
import { BotaoComFoco } from '../componentes/BotaoComFoco';
import { CompartilharTexto } from '../componentes/CompartilharTexto';
import { Confete } from '../componentes/Confete';
import { Mascote } from '../componentes/Mascote';
import { TituloComFoco } from '../componentes/TituloComFoco';
import { URL_RELAMPAGO, urlDoDuelo } from '../config';
import { ilhasBase } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { APELIDO_MAX, conferirApelido } from '../jogo/apelido';
import { afirmacoesDoDuelo, APELIDO_PADRAO, chaveDoDuelo, codificarDuelo, codificarLances, decodificarDuelo, refazerPartida, textoDuelo, versaoDasPerguntas, type Duelo } from '../jogo/duelo';
import { afirmacoesDisponiveis, DURACAO_MS, iniciarRelampago, PARTIDAS_COM_XP, PENALIDADE_RELAMPAGO_MS, responderRelampago, SEQUENCIA_DOBRO, sortearAfirmacoes, textoRelampago, type Afirmacao, type Relampago } from '../jogo/relampago';
import { somAcerto, somErro, somVitoria } from '../jogo/sons';

interface PartidaAtual {
  afirmacoes: Afirmacao[];
  inicioMs: number;
  semente: number;
  /** Todas as perguntas são das Ilhas 1 a 5: a partida pode virar desafio. */
  serveParaDuelo: boolean;
  contra?: Duelo;
}

interface Fim {
  jogo: Relampago;
  partida: PartidaAtual;
  xp: number;
  /** Recorde antes desta partida. */
  recordeAnterior: number;
}

const DO_DUELO = afirmacoesDoDuelo(ilhasBase);
const VERSAO = versaoDasPerguntas(DO_DUELO);
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Sem código: modo relâmpago. Com código: o duelo que veio num link. */
export function TelaRelampago({ codigo }: { codigo?: string }) {
  const recorde = useJogo((s) => s.progresso.relampago.recorde);
  const terminar = useJogo((s) => s.terminarRelampago);
  const sons = useJogo((s) => s.config.sons);
  const licoes = useJogo((s) => s.progresso.licoes);
  const duelo = useMemo(() => (codigo === undefined ? undefined : decodificarDuelo(codigo)), [codigo]);
  const jaJogou = useJogo((s) => (duelo ? s.progresso.relampago.duelos?.[chaveDoDuelo(duelo.semente)] : undefined));
  const [partida, setPartida] = useState<PartidaAtual | null>(null);
  const [fim, setFim] = useState<Fim | null>(null);
  const soIlhasDoDuelo = afirmacoesDisponiveis(ilhasBase, licoes).length === DO_DUELO.length;

  function comecar({ contra, paraDuelo = false }: { contra?: Duelo; paraDuelo?: boolean } = {}) {
    const inicioMs = Date.now();
    const semente = contra?.semente ?? inicioMs;
    const serveParaDuelo = !!contra || paraDuelo || soIlhasDoDuelo;
    // No celular, um aviso de conquista ficaria por cima dos botões de resposta.
    const { notificacoes, dispensarNotificacao } = useJogo.getState();
    for (const n of notificacoes) dispensarNotificacao(n.id);
    setFim(null);
    setPartida({ inicioMs, semente, contra, serveParaDuelo, afirmacoes: sortearAfirmacoes(serveParaDuelo ? DO_DUELO : afirmacoesDisponiveis(ilhasBase, licoes), semente) });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  if (partida) {
    return (
      <Partida
        key={partida.inicioMs}
        {...partida}
        aoTerminar={(jogo) => {
          const venceu = !!partida.contra && jogo.pontos > refazerPartida(partida.contra.lances)!.pontos;
          const xp = terminar({
            pontos: jogo.pontos,
            acertos: jogo.respostas.filter(Boolean).length,
            duelo: partida.serveParaDuelo ? { chave: chaveDoDuelo(partida.semente), lances: codificarLances(jogo), venceu } : undefined,
          });
          if (sons && (partida.contra ? venceu : jogo.pontos > recorde)) somVitoria();
          setFim({ jogo, partida, xp, recordeAnterior: recorde });
          setPartida(null);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
      />
    );
  }
  if (fim) return <Resultado {...fim} aoRepetir={() => comecar()} aoCriarDuelo={() => comecar({ paraDuelo: true })} />;

  const voltar = (
    <a href="#/" className="link justify-self-start">
      ← Voltar para o início
    </a>
  );
  if (duelo === null) {
    return (
      <div className="grid gap-4">
        {voltar}
        <section className="cartao grid justify-items-center gap-4 text-center">
          <Mascote humor="pensando" tamanho={110} />
          <TituloComFoco className="titulo-tela">Este link de duelo está incompleto</TituloComFoco>
          <p>Peça para a pessoa copiar e mandar o link de novo. Enquanto isso, dá para treinar.</p>
          <a className="botao-sucesso" href="#/relampago">
            Jogar o modo relâmpago
          </a>
        </section>
      </div>
    );
  }
  if (duelo && jaJogou !== undefined) {
    const eu = refazerPartida(jaJogou) ?? iniciarRelampago(0);
    const meu = jaJogou === duelo.lances;
    return (
      <div className="grid grid-cols-1 gap-4">
        {voltar}
        <section className="cartao grid grid-cols-1 justify-items-center gap-4 text-center">
          <span className="text-6xl" aria-hidden="true">
            ⚔️
          </span>
          {meu ? (
            <>
              <TituloComFoco className="titulo-tela">Este desafio é seu</TituloComFoco>
              <p>Você fez {plural(eu.pontos, 'ponto', 'pontos')}. Mande o link para alguém tentar passar.</p>
            </>
          ) : (
            <Placar eu={eu} contra={duelo} />
          )}
          <button type="button" className="botao-sucesso" onClick={() => comecar({ paraDuelo: true })}>
            {meu ? 'Criar outro duelo' : 'Jogar a revanche'}
          </button>
          {!meu && <p className="ajuda">Você já respondeu estas perguntas. A revanche traz outras, e no fim você manda o link novo.</p>}
        </section>
        <Desafiar eu={eu} semente={duelo.semente} contra={meu ? undefined : duelo} />
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {voltar}
      <section className="cartao grid justify-items-center gap-4 text-center" aria-labelledby="titulo-relampago">
        <span className="text-7xl" aria-hidden="true">
          {duelo ? '⚔️' : '⚡'}
        </span>
        <h1 id="titulo-relampago" className="titulo-tela wrap-anywhere">
          {duelo ? `${duelo.apelido} desafiou você!` : 'Modo relâmpago'}
        </h1>
        {duelo ? (
          <>
            <p className="text-lg">
              Foram <strong>{plural(refazerPartida(duelo.lances)!.pontos, 'ponto', 'pontos')}</strong> em {DURACAO_MS / 1000} segundos de verdadeiro ou falso sobre testes de software. Você passa?
            </p>
            <p>{duelo.versao === VERSAO ? 'Você joga com as mesmas perguntas, na mesma ordem.' : 'O jogo ganhou perguntas novas depois desse desafio, então as suas podem ser outras.'}</p>
          </>
        ) : (
          <p className="text-lg">{DURACAO_MS / 1000} segundos de verdadeiro ou falso. Quantos pontos você faz?</p>
        )}
        <ul className="grid max-w-md gap-2 text-left">
          <li>
            <span aria-hidden="true">✅</span> Cada acerto vale 1 ponto. Do {SEQUENCIA_DOBRO}º seguido em diante, vale 2.
          </li>
          <li>
            <span aria-hidden="true">❌</span> Cada erro tira 1 ponto e {PENALIDADE_RELAMPAGO_MS / 1000} segundos.
          </li>
          <li>
            <span aria-hidden="true">⌨️</span> No teclado: seta para a esquerda é verdadeiro, seta para a direita é falso.
          </li>
          {!duelo && (
            <li>
              <span aria-hidden="true">⚔️</span> No fim, você pode mandar um link para alguém jogar com as mesmas perguntas.
            </li>
          )}
        </ul>
        {!duelo && recorde > 0 && <p className="font-extrabold">🏆 Seu recorde: {recorde}</p>}
        <BotaoComFoco className="botao-sucesso" onClick={() => comecar({ contra: duelo })}>
          {duelo ? 'Aceitar o duelo' : 'Começar'}
        </BotaoComFoco>
        {!duelo && !soIlhasDoDuelo && (
          <button type="button" className="botao-secundario" onClick={() => comecar({ paraDuelo: true })}>
            Criar um duelo (Ilhas 1 a 5)
          </button>
        )}
        <p className="ajuda">
          {duelo ? 'Vale uma tentativa. ' : ''}Não gasta vidas. As {PARTIDAS_COM_XP} primeiras partidas do dia dão XP. {duelo ? 'Nada é enviado: o resultado fica só no seu navegador.' : 'O recorde fica só no seu navegador.'}
        </p>
      </section>
    </div>
  );
}

/** O fantasma de quem desafiou: quantos pontos a pessoa tinha neste mesmo instante. */
function Fantasma({ contra, decorridoMs, meus }: { contra: Duelo; decorridoMs: number; meus: number }) {
  const pontos = refazerPartida(contra.lances, decorridoMs)?.pontos ?? 0;
  return (
    <p className="flex items-baseline gap-2 font-bold">
      <span className="min-w-0 truncate">
        <span aria-hidden="true">👻</span> {contra.apelido}: {pontos}
      </span>
      <span className="ajuda shrink-0">{meus > pontos ? 'Você está na frente' : meus < pontos ? 'Você está atrás' : 'Empate'}</span>
    </p>
  );
}

function Placar({ eu, contra }: { eu: Relampago; contra: Duelo }) {
  const outro = refazerPartida(contra.lances)!;
  const acertos = (j: Relampago) => j.respostas.filter(Boolean).length;
  const linhas: [string, number, number][] = [
    ['Pontos', eu.pontos, outro.pontos],
    ['Acertos', acertos(eu), acertos(outro)],
    ['Erros', eu.respostas.length - acertos(eu), outro.respostas.length - acertos(outro)],
    ['Melhor sequência', eu.melhorSequencia, outro.melhorSequencia],
  ];
  return (
    <>
      <TituloComFoco className="titulo-tela wrap-anywhere">{eu.pontos > outro.pontos ? 'Você venceu o duelo!' : eu.pontos === outro.pontos ? 'Deu empate!' : `${contra.apelido} venceu desta vez`}</TituloComFoco>
      <table className="w-full max-w-sm table-fixed text-center">
        <caption className="sr-only">Placar do duelo</caption>
        <thead>
          <tr>
            <td className="w-[35%]" />
            <th scope="col" className="w-1/5">
              Você
            </th>
            <th scope="col" className="wrap-anywhere text-sm">
              {contra.apelido}
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map(([nome, a, b], i) => (
            <tr key={nome} className={i ? '' : 'text-3xl font-extrabold'}>
              <th scope="row" className="py-1 text-left text-base font-bold">
                {nome}
              </th>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** Monta o link do desafio com o apelido escolhido na hora. */
function Desafiar({ eu, semente, contra }: { eu: Relampago; semente: number; contra?: Duelo }) {
  const sugerido = useJogo((s) => s.progresso.apelidoRanking ?? s.perfil?.apelido ?? '');
  const [apelido, setApelido] = useState(() => (conferirApelido(sugerido).ok ? sugerido : ''));
  const conferido = conferirApelido(apelido);
  const erro = apelido.trim() && !conferido.ok ? conferido.motivo : '';
  const url = urlDoDuelo(codificarDuelo({ semente, versao: VERSAO, apelido: conferido.ok ? conferido.apelido : '', lances: codificarLances(eu) }));
  const outro = contra && { apelido: contra.apelido, pontos: refazerPartida(contra.lances)!.pontos };
  return (
    <section className="cartao grid grid-cols-1 justify-items-center gap-3 text-center" aria-labelledby="titulo-desafiar">
      <h2 id="titulo-desafiar" className="text-xl font-extrabold">
        ⚔️ Desafie alguém
      </h2>
      <p>Quem abrir o link joga com as mesmas perguntas e tenta passar dos seus {plural(eu.pontos, 'ponto', 'pontos')}.</p>
      <div className="w-full max-w-sm text-left">
        <label htmlFor="apelido-duelo" className="rotulo">
          Seu apelido no desafio (opcional)
        </label>
        <input id="apelido-duelo" className="campo" value={apelido} maxLength={APELIDO_MAX} autoComplete="nickname" aria-invalid={!!erro} aria-describedby="ajuda-apelido-duelo" onChange={(e) => setApelido(e.target.value)} />
        <p id="ajuda-apelido-duelo" className={erro ? 'text-sm font-bold text-rose-700 dark:text-rose-300' : 'ajuda'}>
          {erro || `Ele vai dentro do link. Sem apelido, aparece “${APELIDO_PADRAO}”.`}
        </p>
      </div>
      <CompartilharTexto texto={textoDuelo(eu, url, outro)} url={url} />
    </section>
  );
}

function Partida({ afirmacoes, inicioMs, contra, aoTerminar }: PartidaAtual & { aoTerminar: (j: Relampago) => void }) {
  const sons = useJogo((s) => s.config.sons);
  const [jogo, setJogo] = useState(() => iniciarRelampago(inicioMs));
  const [agora, setAgora] = useState(inicioMs);
  const indice = jogo.respostas.length;
  const atual = afirmacoes[indice % afirmacoes.length].exercicio;
  const anterior = indice ? { acertou: jogo.respostas[indice - 1], era: afirmacoes[(indice - 1) % afirmacoes.length].exercicio.resposta } : null;

  useEffect(() => {
    const conferir = () => {
      const t = Date.now();
      if (t >= jogo.fimMs) {
        clearInterval(relogio);
        aoTerminar(jogo);
      } else setAgora(t);
    };
    const relogio = setInterval(conferir, 100);
    return () => clearInterval(relogio);
  }, [jogo, aoTerminar]);

  function responder(valor: boolean) {
    const t = Date.now();
    const depois = responderRelampago(jogo, valor === atual.resposta, t);
    if (depois === jogo) return;
    setJogo(depois);
    setAgora(t);
    if (sons) (depois.respostas.at(-1) ? somAcerto : somErro)();
  }

  // Setas no teclado, sem precisar levar o foco até os botões.
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      responder(e.key === 'ArrowLeft');
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  });

  const falta = Math.max(0, jogo.fimMs - agora);
  const segundos = Math.ceil(falta / 1000);
  const acabando = segundos <= 10;
  return (
    <div className="grid grid-cols-1 gap-5 pb-36">
      <div className="flex items-center gap-3">
        <a className="rounded-xl px-2 py-1 text-2xl font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800" href="#/" aria-label="Sair do modo relâmpago">
          ×
        </a>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true">
          <div className={`h-full rounded-full ${acabando ? 'bg-rose-500' : 'bg-amber-400'}`} style={{ width: `${(falta / DURACAO_MS) * 100}%` }} />
        </div>
        <span role="timer" aria-live="off" aria-label="Segundos restantes" className={`w-14 text-right font-mono text-2xl font-extrabold ${acabando ? 'text-rose-700 dark:text-rose-300' : ''}`}>
          {segundos}s
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3 font-extrabold">
        <p className="text-2xl">
          {jogo.pontos} {jogo.pontos === 1 ? 'ponto' : 'pontos'}
        </p>
        {jogo.sequencia >= 2 && (
          <p className={jogo.sequencia >= SEQUENCIA_DOBRO - 1 ? 'text-amber-700 dark:text-amber-300' : ''}>
            🔥 {jogo.sequencia} seguidos{jogo.sequencia >= SEQUENCIA_DOBRO - 1 && ' · vale 2'}
          </p>
        )}
      </div>
      {contra && <Fantasma contra={contra} decorridoMs={agora - inicioMs} meus={jogo.pontos} />}
      <div role="status" aria-live="assertive" className="grid grid-cols-1 gap-3">
        <p className={`min-h-6 font-extrabold ${anterior?.acertou ? 'text-limao-700 dark:text-limao-300' : 'text-rose-700 dark:text-rose-300'}`}>
          {anterior && (anterior.acertou ? '✅ Certo!' : `❌ Era ${anterior.era ? 'verdadeiro' : 'falso'}: −1 ponto e −${PENALIDADE_RELAMPAGO_MS / 1000} s`)}
        </p>
        <h1 className="cartao min-h-40 border-l-8 border-l-uva-500 text-xl font-bold wrap-anywhere">{atual.afirmacao}</h1>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3">
          <BotaoComFoco className="botao-sucesso justify-center px-2 py-5" onClick={() => responder(true)}>
            <span aria-hidden="true">✓</span> Verdadeiro
          </BotaoComFoco>
          <button type="button" className="botao-perigo justify-center px-2 py-5" onClick={() => responder(false)}>
            <span aria-hidden="true">✗</span> Falso
          </button>
        </div>
      </div>
    </div>
  );
}

function Resultado({ jogo, partida, xp, recordeAnterior, aoRepetir, aoCriarDuelo }: Fim & { aoRepetir: () => void; aoCriarDuelo: () => void }) {
  const temPerfil = useJogo((s) => !!s.perfil);
  const { pontos, respostas, melhorSequencia } = jogo;
  const { afirmacoes, contra, semente, serveParaDuelo } = partida;
  const acertos = respostas.filter(Boolean).length;
  const erradas = afirmacoes.filter((_, i) => respostas[i] === false);
  const bateu = pontos > recordeAnterior;
  const venceu = !!contra && pontos > refazerPartida(contra.lances)!.pontos;
  const festa = contra ? venceu : bateu;
  return (
    <div className="grid grid-cols-1 gap-6 pb-32">
      {festa && <Confete />}
      <section className="cartao grid grid-cols-1 justify-items-center gap-4 text-center">
        <Mascote humor={festa ? 'festa' : pontos ? 'feliz' : 'pensando'} tamanho={110} />
        {contra ? (
          <Placar eu={jogo} contra={contra} />
        ) : (
          <TituloComFoco className="titulo-tela">
            {plural(pontos, 'ponto', 'pontos')} em {DURACAO_MS / 1000} segundos
          </TituloComFoco>
        )}
        <p className="font-extrabold">{bateu ? (recordeAnterior ? `🏆 Novo recorde! O anterior era ${recordeAnterior}.` : '🏆 Seu primeiro recorde!') : `🏆 Seu recorde: ${recordeAnterior}`}</p>
        <p>
          {contra ? '' : `${plural(acertos, 'acerto', 'acertos')} · ${plural(respostas.length - acertos, 'erro', 'erros')} · melhor sequência: ${melhorSequencia}`}
          {xp > 0 && `${contra ? '' : ' · '}+${xp} XP`}
        </p>
        <button type="button" className="botao-sucesso" onClick={contra ? aoCriarDuelo : aoRepetir}>
          {contra ? 'Jogar a revanche' : 'Jogar de novo'}
        </button>
        {!serveParaDuelo && (
          <>
            <button type="button" className="botao-secundario" onClick={aoCriarDuelo}>
              Criar um duelo (Ilhas 1 a 5)
            </button>
            <CompartilharTexto texto={textoRelampago({ pontos, acertos, erros: respostas.length - acertos }, URL_RELAMPAGO)} url={URL_RELAMPAGO} />
          </>
        )}
      </section>

      {serveParaDuelo && <Desafiar eu={jogo} semente={semente} contra={contra} />}

      {erradas.length > 0 && (
        <section className="cartao grid grid-cols-1 gap-3" aria-labelledby="erradas">
          <h2 id="erradas" className="text-xl font-extrabold">
            Para acertar na próxima
          </h2>
          <ul className="grid gap-3">
            {erradas.map(({ ilha, licao, exercicio }) => (
              <li key={`${ilha}:${licao}:${exercicio.id}`} className="rounded-2xl border-2 border-slate-200 p-3 wrap-anywhere dark:border-slate-700">
                <p className="font-bold">{exercicio.afirmacao}</p>
                <p className="text-sm">
                  <strong>{exercicio.resposta ? 'Verdadeiro.' : 'Falso.'}</strong> {exercicio.explicacao}
                </p>
                <p className="ajuda text-xs">Da Ilha {ilha}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {temPerfil ? (
        <a className="botao-secundario justify-self-center" href="#/">
          Voltar para a trilha
        </a>
      ) : (
        <section className="cartao grid justify-items-center gap-3 border-limao-400 text-center" aria-labelledby="cta-relampago">
          <h2 id="cta-relampago" className="text-xl font-extrabold">
            Quer aprender o que está por trás?
          </h2>
          <p className="max-w-md">São 18 ilhas gratuitas, do básico de testes até agentes de IA. Seu recorde e seu XP já vêm junto.</p>
          <a className="botao-sucesso" href="#/">
            Começar a trilha (leva 2 minutos)
          </a>
          <a className="link" href="#/bug-do-dia">
            Ou jogue o Bug do Dia, sem cadastro
          </a>
        </section>
      )}
    </div>
  );
}
