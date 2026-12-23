import { useState } from 'react';
import { GaleriaConquistas } from '../componentes/GaleriaConquistas';
import { Mascote } from '../componentes/Mascote';
import { grade, ilhasBase } from '../conteudo/repositorio';
import { baixarArquivo } from '../estado/armazenamento';
import { useJogo } from '../estado/loja';
import { conteudoDaIlha, ilhaAtual, ilhasConcluidas, ilhaDesbloqueada, licoesFeitas, revisoesPendentes, useConteudoLocal } from '../estado/seletores';
import { formatarBRL, formatarUSD, totalDoMes } from '../ia/custo';
import { diaLocal, formatarData } from '../jogo/datas';
import { mapaDeDominio } from '../jogo/dominio';
import { gerarICS } from '../jogo/ics';
import { gerarAvisos, ligaSemanal, planoDaSemana, previsaoTermino, retrospectiva } from '../jogo/mentor';
import { caminho } from '../rotas';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Sugestões de carreira por temporada concluída (texto original, sem promessas). */
const CARREIRA: Record<number, string[]> = {
  0: ['Monte um repositório público "meu-portfolio-qa" desde já: cada avaliação aprovada vira um item dele.', 'Siga comunidades brasileiras de QA e participe da Praça.'],
  1: ['Atualize o LinkedIn com o certificado da Temporada 1 e descreva 2 bugs que você encontrou na Loja Bugada.', 'Procure vagas de QA Jr/estágio e compare os requisitos com o seu mapa de domínio.'],
  2: ['Publique no portfólio sua suíte de automação com IA como copiloto, com um README explicando as decisões.', 'Treine entrevistas técnicas explicando a pirâmide de testes com exemplos seus.'],
  3: ['Mostre testes de LLM (avaliação, alucinação, segurança) no portfólio: é um diferencial raro.', 'Considere certificações reconhecidas pelo mercado, se couber no seu orçamento.'],
  4: ['Use o projeto final "Central de Qualidade" como peça principal do portfólio.', 'Ofereça mentoria na Praça: ensinar consolida o que você aprendeu.'],
};

export function TelaMentor() {
  const { perfil, progresso, config } = useJogo();
  const anotar = useJogo((s) => s.anotarDiario);
  const atualizarConfig = useJogo((s) => s.atualizarConfig);
  const locais = useConteudoLocal((s) => s.ilhas);
  const locaisReforco = useConteudoLocal((s) => s.reforcos);
  const [nota, setNota] = useState('');
  const [aba, setAba] = useState<'semana' | 'mes'>('semana');
  if (!perfil) return null;
  const hoje = diaLocal();
  const atual = ilhaAtual(progresso);
  const conteudo = conteudoDaIlha(atual, progresso, locais);
  const feitas = licoesFeitas(progresso, conteudo);
  const concluidas = ilhasConcluidas(progresso);
  const situacao = { ilhasConcluidas: concluidas, ilhaAtual: atual, fracaoIlhaAtual: conteudo ? feitas / conteudo.licoes.length : 0 };
  const pend = revisoesPendentes(progresso, locais, locaisReforco);
  const avisos = gerarAvisos({ grade, situacao, perfil, progresso, hoje, revisoesPendentes: pend, licoesRestantesIlha: conteudo ? conteudo.licoes.length - feitas : 1 });
  const plano = planoDaSemana({
    horasPorSemana: perfil.horasPorSemana,
    revisoesPendentes: pend,
    licoesRestantes: (conteudo?.licoes ?? []).filter((l) => !progresso.licoes[`${atual}:${l.id}`]).map((l) => ({ titulo: `Lição ${l.numero}: ${l.titulo}`, duracaoMin: l.duracaoMin })),
    fontes: (conteudo?.fontes ?? []).filter((f) => !progresso.fontesConcluidas.includes(f.id)),
    avaliacaoLiberada: !!conteudo && feitas === conteudo.licoes.length && !concluidas.includes(atual),
  });
  const ilhasComConteudo = grade.ilhas.map((i) => i.numero).filter((n) => ilhaDesbloqueada(n, progresso) && (ilhasBase[n] || progresso.ilhasGeradas[n] || locais[n]));
  const dominio = mapaDeDominio(progresso, grade, ilhasComConteudo);
  const retro = retrospectiva(progresso, aba);
  const liga = ligaSemanal(progresso);
  const temporadasFeitas = grade.temporadas.filter((t) => grade.ilhas.filter((i) => i.temporada === t.numero).every((i) => concluidas.includes(i.numero))).length;
  const mes = hoje.slice(0, 7);
  const gastoCursosTotal = progresso.gastosCursos.reduce((s, g) => s + g.valorBRL, 0);

  async function ativarNotificacoes() {
    if (!('Notification' in window)) return alert('Seu navegador não suporta notificações. Use o arquivo .ics.');
    const p = await Notification.requestPermission();
    atualizarConfig({ lembretes: { ...config.lembretes, ativo: p === 'granted' } });
  }

  return (
    <div className="grid gap-6">
      <header className="flex items-center gap-4">
        <Mascote humor="pensando" tamanho={72} />
        <div>
          <h1 className="titulo-tela">🧭 Mentor BugQuest</h1>
          <p className="ajuda">Tudo aqui é calculado na sua máquina, a partir do seu progresso.</p>
        </div>
      </header>

      <section className="grid gap-2" aria-labelledby="avisos">
        <h2 id="avisos" className="sr-only">
          Avisos
        </h2>
        {avisos.map((a) => (
          <div key={a.texto} className="cartao flex flex-wrap items-center gap-3">
            <p className="flex-1">{a.texto}</p>
            {a.acao === 'revisao' && (
              <a className="botao-secundario" href="#/revisao">
                Revisar
              </a>
            )}
            {a.acao === 'reaquecimento' && (
              <a className="botao-secundario" href="#/reaquecimento">
                Reaquecer
              </a>
            )}
            {a.acao === 'avaliacao' && (
              <a className="botao-secundario" href={caminho({ tela: 'avaliacao', ilha: atual })}>
                Fazer avaliação
              </a>
            )}
            {a.acao === 'licao' && (
              <a className="botao-secundario" href={caminho({ tela: 'ilha', ilha: atual })}>
                Estudar
              </a>
            )}
          </div>
        ))}
      </section>

      <section className="cartao grid gap-3" aria-labelledby="plano">
        <h2 id="plano" className="text-xl font-extrabold">
          📅 Plano desta semana ({perfil.horasPorSemana} h)
        </h2>
        <ol className="grid gap-2">
          {plano.map((p) => (
            <li key={p.titulo} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2 dark:bg-slate-800">
              <span>{p.titulo}</span>
              <span className="ajuda shrink-0">{p.minutos} min</span>
            </li>
          ))}
        </ol>
        <p className="ajuda">Previsão de término da trilha nesse ritmo: {formatarData(previsaoTermino(grade, situacao, perfil.horasPorSemana, hoje))}.</p>
      </section>

      <GaleriaConquistas progresso={progresso} nome={perfil.nome} />

      <section className="cartao grid gap-3" aria-labelledby="dominio">
        <h2 id="dominio" className="text-xl font-extrabold">
          🎯 Mapa de domínio
        </h2>
        {dominio.length === 0 ? (
          <p className="ajuda">Faça algumas lições para o mapa aparecer.</p>
        ) : (
          <ul className="grid gap-2">
            {dominio.map((d) => (
              <li key={`${d.ilha}-${d.topico}`} className="grid gap-1">
                <div className="flex justify-between text-sm">
                  <span>
                    Ilha {d.ilha} · {d.titulo}
                  </span>
                  <span className="font-bold">{d.pct === null ? 'sem dados' : `${d.pct}%`}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={d.pct ?? 0} aria-label={`Domínio de ${d.titulo}`}>
                  <div className={`h-full ${d.pct === null ? '' : d.pct >= 80 ? 'bg-limao-500' : d.pct >= 60 ? 'bg-amber-400' : 'bg-rose-500'}`} style={{ width: `${d.pct ?? 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="cartao grid gap-3" aria-labelledby="retro">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="retro" className="text-xl font-extrabold">
            🔍 Retrospectiva
          </h2>
          <div className="flex gap-2" role="group" aria-label="Período">
            <button type="button" className={aba === 'semana' ? 'botao-primario' : 'botao-secundario'} aria-pressed={aba === 'semana'} onClick={() => setAba('semana')}>
              Semana
            </button>
            <button type="button" className={aba === 'mes' ? 'botao-primario' : 'botao-secundario'} aria-pressed={aba === 'mes'} onClick={() => setAba('mes')}>
              Mês
            </button>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-2 md:grid-cols-5">
          {[
            ['XP', retro.xp.toLocaleString('pt-BR')],
            ['Minutos', retro.minutos],
            ['Lições', retro.licoes],
            ['Cursos', formatarBRL(retro.gastosCursosBRL)],
            ['IA', formatarUSD(retro.gastosTokensUSD)],
          ].map(([r, v]) => (
            <div key={r} className="rounded-xl bg-slate-50 p-2 text-center dark:bg-slate-800">
              <dt className="ajuda">{r}</dt>
              <dd className="text-lg font-extrabold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="ajuda">
          Gasto total com cursos: {formatarBRL(gastoCursosTotal)} · IA neste mês: {formatarUSD(totalDoMes(progresso.gastosTokens, mes))} (≈ {formatarBRL(totalDoMes(progresso.gastosTokens, mes) * config.cotacaoDolar)})
        </p>
      </section>

      <section className="cartao grid gap-2" aria-labelledby="liga">
        <h2 id="liga" className="text-xl font-extrabold">
          🏆 Liga semanal: {liga.liga}
        </h2>
        <p>
          Você nesta semana: <strong>{liga.atual} XP</strong> · você na semana passada: <strong>{liga.anterior} XP</strong>. {liga.venceu ? 'Você está vencendo você mesmo(a)! 💪' : 'Ainda dá tempo de virar o jogo!'}
        </p>
        <p className="ajuda">Quer competir com amigos? Exporte seu progresso em Configurações e troquem os arquivos, ou participe do ranking na Praça.</p>
      </section>

      <section className="cartao grid gap-3" aria-labelledby="diario">
        <h2 id="diario" className="text-xl font-extrabold">
          📓 Diário de aprendizados
        </h2>
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (nota.trim().length < 3) return;
            anotar(nota.trim());
            setNota('');
          }}
        >
          <label className="rotulo" htmlFor="nota-diario">
            O que você aprendeu hoje?
          </label>
          <textarea id="nota-diario" className="campo min-h-20" value={nota} onChange={(e) => setNota(e.target.value)} />
          <button type="submit" className="botao-primario justify-self-start">
            Anotar
          </button>
        </form>
        <ul className="grid gap-1">
          {[...progresso.diario]
            .reverse()
            .slice(0, 10)
            .map((d, i) => (
              <li key={`${d.data}-${i}`} className="text-sm">
                <span className="ajuda">{formatarData(d.data)}:</span> {d.texto}
              </li>
            ))}
        </ul>
      </section>

      <section className="cartao grid gap-3" aria-labelledby="lembretes">
        <h2 id="lembretes" className="text-xl font-extrabold">
          ⏰ Lembretes
        </h2>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="rotulo mb-1">Dias de estudo</legend>
          {DIAS.map((d, i) => (
            <label key={d} className="flex items-center gap-1">
              <input
                type="checkbox"
                className="size-5 accent-uva-600"
                checked={config.lembretes.dias.includes(i)}
                onChange={() => atualizarConfig({ lembretes: { ...config.lembretes, dias: config.lembretes.dias.includes(i) ? config.lembretes.dias.filter((x) => x !== i) : [...config.lembretes.dias, i].sort() } })}
              />
              {d}
            </label>
          ))}
        </fieldset>
        <label className="flex items-center gap-2">
          <span className="rotulo">Horário</span>
          <input type="time" className="campo w-32" value={config.lembretes.hora} onChange={(e) => atualizarConfig({ lembretes: { ...config.lembretes, hora: e.target.value } })} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="botao-primario"
            onClick={() =>
              baixarArquivo(
                'bugquest-plano-de-estudos.ics',
                gerarICS({ inicio: hoje, semanas: 12, dias: config.lembretes.dias, hora: config.lembretes.hora, minutos: Math.max(15, Math.round((perfil.horasPorSemana * 60) / Math.max(1, config.lembretes.dias.length))), titulo: 'Estudar BugQuest.IA 🐞' }),
                'text/calendar',
              )
            }
          >
            Baixar agenda (.ics)
          </button>
          <button type="button" className="botao-secundario" onClick={() => void ativarNotificacoes()}>
            {config.lembretes.ativo ? 'Notificações ativas ✓' : 'Ativar notificações do navegador'}
          </button>
        </div>
        <ol className="ajuda list-decimal pl-6">
          <li>Clique em “Baixar agenda (.ics)”.</li>
          <li>Abra o arquivo baixado: o Google Agenda, Outlook ou Calendário do celular perguntam se quer importar.</li>
          <li>Confirme. As sessões aparecem nos dias e horário escolhidos pelas próximas 12 semanas.</li>
        </ol>
      </section>

      <section className="cartao grid gap-2" aria-labelledby="carreira">
        <h2 id="carreira" className="text-xl font-extrabold">
          💼 Próximos passos de carreira
        </h2>
        <ul className="list-disc pl-6">
          {CARREIRA[temporadasFeitas].map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
