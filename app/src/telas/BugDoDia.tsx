import { useEffect, useMemo, useState } from 'react';
import { AcheOsBugs } from '../componentes/AcheOsBugs';
import { Confete } from '../componentes/Confete';
import { Mascote } from '../componentes/Mascote';
import { PainelRanking } from '../componentes/PainelRanking';
import { PerguntasDoDia } from '../componentes/PerguntasDoDia';
import { URL_JOGO, URL_RANKING } from '../config';
import { ilhasBase } from '../conteudo/repositorio';
import { bugsDoSorteio, SISTEMAS } from '../desafio/sistemas';
import { useJogo } from '../estado/loja';
import { respostaCorretaTexto } from '../exercicios/Exercicio';
import { desafioDoDia, diaBrasilia, msAteViradaBrasilia, numeroDoBug, PENALIDADE_MS, type DesafioSorteado } from '../jogo/agenda';
import { APELIDO_MAX, conferirApelido } from '../jogo/apelido';
import { achouOBug, desafiosDoDia, formatarContagem, formatarTempo, gradeEmojis, sequenciaBugDoDia, tempoDaPartida, textoParaCompartilhar, type DesafioDoDia, type ResultadoBugDoDia } from '../jogo/bugDoDia';
import { somarDias } from '../jogo/datas';
import { XP } from '../jogo/niveis';
import { ErroRanking, iniciarNoRanking } from '../jogo/ranking';
import { somVitoria } from '../jogo/sons';

const URL_COMPARTILHAR = `${URL_JOGO}#/bug-do-dia`;
const primeiraLicao = ilhasBase[1]?.licoes[0];

const nomeDoDesafio = (d: DesafioSorteado) => (d.formato === 'perguntas' ? 'Perguntas rápidas ⚡' : `Ache os bugs: ${SISTEMAS[d.sistema].titulo} ${SISTEMAS[d.sistema].emoji}`);

export function TelaBugDoDia() {
  const [dia] = useState(() => diaBrasilia());
  const numero = numeroDoBug(dia);
  const desafio = useMemo(() => desafioDoDia(dia), [dia]);
  const perguntas = useMemo(() => desafiosDoDia(dia, ilhasBase), [dia]);
  const jaJogado = useJogo((s) => s.progresso.bugDoDia?.[dia]);
  const registro = useJogo((s) => s.progresso.bugDoDia);
  const aberta = useJogo((s) => s.progresso.partidaDoDia);
  const temPerfil = useJogo((s) => !!s.perfil);
  const sons = useJogo((s) => s.config.sons);
  const registrar = useJogo((s) => s.registrarBugDoDia);
  const sequencia = sequenciaBugDoDia(registro ?? {}, dia);
  const partida = aberta?.dia === dia && aberta.formato === desafio.formato ? aberta : null;

  if (jaJogado) return <Resultado dia={dia} resultado={jaJogado} desafio={desafio} perguntas={perguntas} sequencia={sequencia} temPerfil={temPerfil} />;
  if (!partida) return <Inicio dia={dia} numero={numero} desafio={desafio} sequencia={sequencia} temPerfil={temPerfil} />;

  function terminar(respostas: boolean[], erros: number) {
    if (!partida) return;
    registrar({
      dia,
      numero,
      formato: desafio.formato,
      respostas,
      erros,
      tempoMs: tempoDaPartida({ inicioMs: partida.inicioMs, erros }),
      ranking: partida.ranking && { ...partida.ranking, estado: 'enviando' },
      minutos: (Date.now() - partida.inicioMs) / 60000,
    });
    if (sons) somVitoria();
  }

  // Sem ranking, o tempo só aparece no fim: dá para jogar sem pressa.
  const comTempo = !!partida.ranking;
  return desafio.formato === 'ache-os-bugs' ? (
    <AcheOsBugs
      desafio={desafio}
      partida={partida}
      comTempo={comTempo}
      aoTerminar={(achados, erros) =>
        terminar(
          desafio.bugs.map((b) => achados.includes(b)),
          erros,
        )
      }
    />
  ) : (
    <PerguntasDoDia desafios={perguntas} partida={partida} comTempo={comTempo} aoTerminar={(respostas) => terminar(respostas, 0)} />
  );
}

function Inicio({ dia, numero, desafio, sequencia, temPerfil }: { dia: string; numero: number; desafio: DesafioSorteado; sequencia: number; temPerfil: boolean }) {
  const ultimoApelido = useJogo((s) => s.progresso.apelidoRanking);
  const abrir = useJogo((s) => s.abrirPartidaDoDia);
  const [apelido, setApelido] = useState(ultimoApelido ?? '');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const sistema = desafio.formato === 'ache-os-bugs' ? SISTEMAS[desafio.sistema] : null;

  const comecar = (ranking?: { codigo: string; apelido: string }) => abrir({ dia, formato: desafio.formato, inicioMs: Date.now(), achados: [], respostas: [], erros: 0, ranking });

  async function comecarValendo() {
    const r = conferirApelido(apelido);
    if (!r.ok) return setErro(r.motivo);
    setErro('');
    setOcupado(true);
    try {
      comecar({ codigo: await iniciarNoRanking(dia), apelido: r.apelido });
    } catch (e) {
      setErro(`${e instanceof ErroRanking ? e.message : 'O ranking está fora do ar agora.'} Você pode jogar sem ranking.`);
      setOcupado(false);
    }
  }

  return (
    <section className="cartao grid justify-items-center gap-4 text-center" aria-labelledby="bdd">
      <Mascote humor="pensando" tamanho={110} />
      <h1 id="bdd" className="titulo-tela">
        🐞 Bug do Dia #{numero}
      </h1>
      {sistema ? (
        <>
          <p className="text-xl font-extrabold">
            {sistema.emoji} {sistema.titulo}
          </p>
          <p className="max-w-md">
            Este sistema tem <strong>{desafio.total} bugs escondidos</strong>. {sistema.resumo} Compare com as regras e aponte o que está errado.
          </p>
        </>
      ) : (
        <>
          <p className="text-xl font-extrabold">⚡ Perguntas rápidas</p>
          <p className="max-w-md">{desafio.total} perguntas de testes de software contra o relógio. A última é o bug do dia: será que você acha?</p>
        </>
      )}
      <ul className="ajuda grid gap-1">
        <li>⏱️ Uns 2 minutos{sistema && `, e cada erro soma ${PENALIDADE_MS / 1000} segundos`}</li>
        <li>❤️ Não gasta vidas{!temPerfil && ' e não precisa de cadastro'}</li>
      </ul>
      {sequencia > 0 && <p className="font-extrabold text-amber-700 dark:text-amber-300">🔥 {sequencia} dia(s) seguidos no Bug do Dia</p>}

      {URL_RANKING && (
        <form
          className="grid w-full max-w-sm gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void comecarValendo();
          }}
        >
          <div className="text-left">
            <label htmlFor="apelido" className="rotulo">
              Apelido no ranking
            </label>
            <input
              id="apelido"
              className="campo"
              value={apelido}
              maxLength={APELIDO_MAX}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!!erro}
              aria-describedby="apelido-ajuda apelido-erro"
              onChange={(e) => setApelido(e.target.value)}
            />
            <p id="apelido-erro" role="alert" className="font-bold text-rose-700 dark:text-rose-300">
              {erro}
            </p>
          </div>
          <button type="submit" className="botao-sucesso" disabled={ocupado}>
            {ocupado ? 'Preparando…' : 'Jogar valendo ranking'}
          </button>
          <p id="apelido-ajuda" className="ajuda">
            🌐 O ranking é público e online: vão só o apelido, o tempo, os acertos e os erros, guardados por até 90 dias. Você pode apagar quando quiser. O provedor (Supabase) registra dados técnicos da conexão, como todo site.
          </p>
        </form>
      )}
      <button type="button" className={URL_RANKING ? 'botao-secundario' : 'botao-sucesso'} disabled={ocupado} onClick={() => comecar()}>
        Jogar sem ranking
      </button>
      <p className="ajuda">🔒 Sem ranking, nada sai do seu navegador e o relógio fica escondido.</p>
      {!temPerfil && (
        <a className="link" href="#/">
          Prefiro começar a trilha completa
        </a>
      )}
    </section>
  );
}

function Resultado({ dia, resultado, desafio, perguntas, sequencia, temPerfil }: { dia: string; resultado: ResultadoBugDoDia; desafio: DesafioSorteado; perguntas: DesafioDoDia[]; sequencia: number; temPerfil: boolean }) {
  const { numero, respostas, tempoMs } = resultado;
  const caca = resultado.formato === 'ache-os-bugs' && desafio.formato === 'ache-os-bugs' ? desafio : null;
  const bugs = caca ? bugsDoSorteio(SISTEMAS[caca.sistema], caca.bugs) : [];
  const achados = caca ? caca.bugs.filter((_, i) => respostas[i]) : [];
  const acertos = respostas.filter(Boolean).length;
  const achou = achouOBug(resultado);
  const titulo = !caca ? (achou ? 'Você achou o Bug do Dia!' : 'O bug escapou hoje') : acertos === bugs.length ? 'Você achou todos os bugs!' : achou ? `Você achou ${acertos} de ${bugs.length} bugs` : 'Os bugs escaparam hoje';
  const texto = textoParaCompartilhar(resultado, URL_COMPARTILHAR);
  const [aviso, setAviso] = useState('');
  const [falta, setFalta] = useState(() => msAteViradaBrasilia());
  useEffect(() => {
    const t = setInterval(() => setFalta(msAteViradaBrasilia()), 1000);
    return () => clearInterval(t);
  }, []);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso('Resultado copiado! Cole no LinkedIn, no WhatsApp ou onde quiser.');
    } catch {
      setAviso('Não consegui copiar sozinho. Selecione o texto abaixo e copie com Ctrl+C.');
    }
  }

  async function compartilhar() {
    if (navigator.share) {
      try {
        await navigator.share({ text: texto });
        return;
      } catch {
        // A pessoa cancelou ou o navegador recusou: cai para copiar.
      }
    }
    await copiar();
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      {achou && <Confete />}
      <section className="cartao grid grid-cols-1 justify-items-center gap-4 text-center" aria-labelledby="res">
        <Mascote humor={achou ? 'festa' : 'pensando'} tamanho={120} />
        <h1 id="res" className="titulo-tela">
          {titulo}
        </h1>
        <p className="text-4xl tracking-widest" aria-label={`Bug do Dia número ${numero}: ${acertos} de ${respostas.length} acertos`}>
          {gradeEmojis(respostas)}
        </p>
        {tempoMs !== undefined && (
          <p className="font-mono text-3xl font-extrabold" aria-label={`Tempo: ${formatarTempo(tempoMs)}`}>
            ⏱ {formatarTempo(tempoMs)}
          </p>
        )}
        <p className="font-bold">
          Bug do Dia #{numero} · {acertos}/{respostas.length} acertos · +{acertos * XP.acerto + XP.bugDoDia} XP
        </p>
        {sequencia > 1 && <p className="font-extrabold text-amber-700 dark:text-amber-300">🔥 {sequencia} dias seguidos</p>}
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="botao-primario" onClick={compartilhar}>
            Compartilhar resultado
          </button>
          <button type="button" className="botao-secundario" onClick={copiar}>
            Copiar texto
          </button>
          <a className="botao-secundario" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(URL_COMPARTILHAR)}`} target="_blank" rel="noopener noreferrer">
            Postar no LinkedIn
          </a>
        </div>
        <p role="status" className="ajuda min-h-5">
          {aviso}
        </p>
        <pre className="w-full max-w-md rounded-2xl bg-slate-100 wrap-anywhere p-3 text-left text-sm whitespace-pre-wrap dark:bg-slate-800" aria-label="Texto para compartilhar">
          {texto}
        </pre>
        <p className="ajuda">
          Próximo bug em <strong className="font-mono text-base">{formatarContagem(falta)}</strong>
          <br />
          Amanhã: <strong>{nomeDoDesafio(desafioDoDia(somarDias(dia, 1)))}</strong>
        </p>
      </section>

      {URL_RANKING && <PainelRanking dia={dia} resultado={resultado} achados={achados} />}

      {!temPerfil ? (
        <section className="cartao grid justify-items-center gap-3 border-limao-400 text-center" aria-labelledby="cta">
          <h2 id="cta" className="text-xl font-extrabold">
            Curtiu? Isso é só a Temporada 1.
          </h2>
          <p className="max-w-md">São 18 ilhas, do básico de testes até agentes de IA, com revisão espaçada, avaliação prática numa loja cheia de bugs e certificado de conclusão de trilha comunitária. Seu XP de hoje já vem junto.</p>
          <a className="botao-sucesso" href="#/">
            Começar a trilha (leva 2 minutos)
          </a>
          {primeiraLicao && (
            <a className="link" href={`#/licao/1/${primeiraLicao.id}`}>
              Ou experimente antes a primeira lição, sem cadastro
            </a>
          )}
        </section>
      ) : (
        <div className="text-center">
          <a className="botao-sucesso" href="#/">
            Voltar para a trilha
          </a>
        </div>
      )}

      <details className="cartao">
        <summary className="cursor-pointer font-extrabold">Ver as respostas de hoje</summary>
        <ol className="mt-3 grid gap-3">
          {bugs.map((b, i) => (
            <li key={b.id} className="rounded-2xl border-2 border-slate-200 p-3 dark:border-slate-700">
              <p className="font-bold">
                {respostas[i] ? '🟩' : '🟥'} {b.frase}
              </p>
              <p className="ajuda text-sm">{b.explicacao}</p>
            </li>
          ))}
          {!caca &&
            perguntas.map((d, i) => (
              <li key={d.exercicio.id} className="rounded-2xl border-2 border-slate-200 p-3 dark:border-slate-700">
                <p className="font-bold">
                  {respostas[i] ? '🟩' : '🟥'} {d.exercicio.enunciado}
                </p>
                <p className="text-sm">
                  <strong>Resposta:</strong> {respostaCorretaTexto(d.exercicio)}
                </p>
                <p className="ajuda text-sm">{d.exercicio.explicacao}</p>
                <p className="ajuda text-xs">Da Ilha {d.ilha}</p>
              </li>
            ))}
        </ol>
      </details>
    </div>
  );
}
