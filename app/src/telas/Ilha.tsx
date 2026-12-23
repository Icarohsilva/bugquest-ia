import { useState, type CSSProperties } from 'react';
import { AtualizarFontes } from '../componentes/AtualizarFontes';
import { ChefaoArte } from '../componentes/ChefaoArte';
import { GerarReforco } from '../componentes/GerarReforco';
import { Giscus } from '../componentes/Giscus';
import { Mascote } from '../componentes/Mascote';
import { grade, pesquisasComunidade } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { conteudoDaIlha, ilhaDesbloqueada, ilhasConcluidas, licoesFeitas, melhorAvaliacao, reforcoDaIlha, resultadoAtual, useConteudoLocal } from '../estado/seletores';
import { CHEFOES } from '../jogo/chefao';
import { formatarData } from '../jogo/datas';
import { formatarBRL } from '../ia/custo';
import { caminho } from '../rotas';

export function TelaIlha({ ilha }: { ilha: number }) {
  const progresso = useJogo((s) => s.progresso);
  const config = useJogo((s) => s.config);
  const alternarFonte = useJogo((s) => s.alternarFonteConcluida);
  const registrarGastoCurso = useJogo((s) => s.registrarGastoCurso);
  const acharSegredo = useJogo((s) => s.acharSegredo);
  const locais = useConteudoLocal((s) => s.ilhas);
  const locaisReforco = useConteudoLocal((s) => s.reforcos);
  const [atualizando, setAtualizando] = useState(false);
  const info = grade.ilhas.find((i) => i.numero === ilha);
  if (!info) return null;
  const temporada = grade.temporadas.find((t) => t.numero === info.temporada);
  const conteudo = conteudoDaIlha(ilha, progresso, locais);
  const reforco = reforcoDaIlha(ilha, progresso, locaisReforco);
  const liberada = ilhaDesbloqueada(ilha, progresso);
  const feitas = licoesFeitas(progresso, conteudo);
  const concluida = ilhasConcluidas(progresso).includes(ilha);
  const melhor = melhorAvaliacao(progresso, ilha);
  const chefao = CHEFOES[ilha];
  const batalha = progresso.chefoes[ilha];
  const licoesProntas = !!conteudo && feitas === conteudo.licoes.length;
  const gastoIlha = progresso.gastosCursos.filter((g) => g.ilha === ilha).reduce((s, g) => s + g.valorBRL, 0);
  const dicas = pesquisasComunidade.filter((p) => p.ilha === ilha);
  const fontesComunidade = dicas.flatMap((d) => d.fontes).filter((f) => (f.utilidade ?? 0) >= 4);

  return (
    <div className="grid gap-6">
      <a href="#/" className="link justify-self-start">
        ← Voltar para a trilha
      </a>
      <header className="cartao grid gap-3" style={{ borderColor: temporada?.cor }}>
        <p className="text-sm font-extrabold tracking-wide uppercase" style={{ color: temporada?.cor }}>
          Temporada {info.temporada} · Ilha {ilha} · mês sugerido {info.mesSugerido} · ~{info.cargaHoras} h
        </p>
        <h1 className="titulo-tela">
          <span aria-hidden="true">{info.emoji}</span> {info.titulo}
        </h1>
        <p>{info.descricao}</p>
        <details>
          <summary className="cursor-pointer font-bold">Objetivos da ilha</summary>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {info.objetivos.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </details>
        {conteudo && (
          <p className="ajuda">
            Conteúdo {conteudo.origem === 'comunidade' ? 'escrito pela comunidade' : `gerado por IA (${conteudo.modelo ?? 'modelo não informado'})`} · versão {conteudo.versao} · {formatarData(conteudo.geradoEm.slice(0, 10))}
          </p>
        )}
        {conteudo && conteudo.novidades.length > 0 && (
          <div className="rounded-2xl bg-sky-50 p-3 text-sm dark:bg-sky-950/40">
            <strong>Novidades do tema:</strong>
            <ul className="list-disc pl-5">
              {conteudo.novidades.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
      </header>

      {!liberada ? (
        <div className="cartao flex items-center gap-4">
          <Mascote humor="pensando" tamanho={80} />
          <p>
            Esta ilha abre quando você for aprovado(a) na avaliação prática da Ilha {ilha - 1} (nota mínima 6,0). Sem prazo: vá no seu ritmo!
          </p>
        </div>
      ) : !conteudo ? (
        <div className="cartao" role="alert">
          <p>O conteúdo desta ilha não foi encontrado. Atualize o jogo com git pull.</p>
        </div>
      ) : (
        <>
          <section aria-labelledby="licoes">
            <h2 id="licoes" className="mb-3 text-xl font-extrabold">
              Lições ({feitas}/{conteudo.licoes.length})
            </h2>
            <ol className="grid gap-3">
              {conteudo.licoes.map((l, i) => {
                const r = progresso.licoes[`${ilha}:${l.id}`];
                const anteriorFeita = i === 0 || progresso.licoes[`${ilha}:${conteudo.licoes[i - 1].id}`];
                const deslocamento = [0, 2.5, 3.5, 2.5, 0, -2.5, -3.5, -2.5][i % 8];
                return (
                  <li key={l.id} className="flex justify-center sm:translate-x-(--zigue)" style={{ '--zigue': `${deslocamento}rem` } as CSSProperties}>
                    <a
                      href={anteriorFeita ? caminho({ tela: 'licao', ilha, licao: l.id }) : undefined}
                      aria-disabled={!anteriorFeita}
                      className={`flex w-full max-w-md items-center gap-3 rounded-3xl border-2 border-b-8 p-3 ${r ? 'border-limao-500 bg-limao-300/30' : anteriorFeita ? 'border-uva-400 bg-white hover:-translate-y-0.5 dark:bg-slate-900' : 'cursor-not-allowed border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-900/50'}`}
                    >
                      <span className={`flex size-12 shrink-0 items-center justify-center rounded-full text-xl font-extrabold text-white ${r ? 'bg-limao-500' : anteriorFeita ? 'bg-uva-600' : 'bg-slate-400'}`} aria-hidden="true">
                        {r ? (r.perfeita ? '💎' : '✓') : anteriorFeita ? l.numero : '🔒'}
                      </span>
                      <span className="flex-1">
                        <span className="block font-extrabold">
                          Lição {l.numero}: {l.titulo}
                        </span>
                        <span className="sr-only">{r ? 'Concluída. ' : anteriorFeita ? 'Disponível. ' : 'Faça a lição anterior primeiro. '}</span>
                        <span className="ajuda">
                          {l.duracaoMin} min · {l.exercicios.length} exercícios{r ? ` · ${Math.round(r.melhorPontuacao * 100)}%` : ''}
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={`cartao flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left ${batalha?.vencidoEm ? 'border-limao-500' : licoesProntas ? 'border-rose-400' : ''}`} aria-labelledby="chefao">
            <ChefaoArte chefao={chefao} humor={batalha?.vencidoEm ? 'derrotado' : 'bravo'} tamanho={112} className={`shrink-0 ${licoesProntas ? '' : 'opacity-60 grayscale'}`} />
            <div className="grid min-w-0 flex-1 justify-items-center gap-2 sm:justify-items-start">
              <h2 id="chefao" className="text-xl font-extrabold">
                ⚔️ Chefão da ilha: {chefao.nome}
              </h2>
              <p>
                {batalha?.vencidoEm
                  ? `Você venceu em ${formatarData(batalha.vencidoEm)}. ${batalha.semErros ? 'Já teve vitória sem nenhum erro! ' : ''}A revanche traz outras perguntas.`
                  : 'Cada acerto tira vida do chefão. É opcional e não gasta suas vidas.'}
              </p>
              {licoesProntas ? (
                <a href={caminho({ tela: 'chefao', ilha })} className={batalha?.vencidoEm ? 'botao-secundario' : 'botao-perigo'}>
                  {batalha?.vencidoEm ? 'Lutar de novo' : 'Enfrentar o chefão'}
                </a>
              ) : (
                <p className="ajuda font-bold">
                  🔒 Conclua as lições para enfrentar ({feitas}/{conteudo.licoes.length})
                </p>
              )}
            </div>
          </section>

          <section className="grid gap-3" aria-labelledby="reforco">
            <h2 id="reforco" className="text-xl font-extrabold">
              💪 Reforço com IA
            </h2>
            {reforco && (
              <ul className="grid gap-3">
                {reforco.licoes.map((l) => {
                  const r = resultadoAtual(progresso.licoes[`${ilha}:${l.id}`], reforco.geradoEm);
                  return (
                    <li key={l.id}>
                      <a
                        href={caminho({ tela: 'licao', ilha, licao: l.id })}
                        className={`flex w-full max-w-md items-center gap-3 rounded-3xl border-2 border-b-8 p-3 ${r ? 'border-limao-500 bg-limao-300/30' : 'border-uva-400 bg-white hover:-translate-y-0.5 dark:bg-slate-900'}`}
                      >
                        <span className={`flex size-12 shrink-0 items-center justify-center rounded-full text-xl font-extrabold text-white ${r ? 'bg-limao-500' : 'bg-uva-600'}`} aria-hidden="true">
                          {r ? (r.perfeita ? '💎' : '✓') : '💪'}
                        </span>
                        <span className="flex-1">
                          <span className="block font-extrabold">{l.titulo}</span>
                          <span className="sr-only">{r ? 'Concluída. ' : 'Disponível. '}</span>
                          <span className="ajuda">
                            {l.duracaoMin} min · {l.exercicios.length} exercícios{r ? ` · ${Math.round(r.melhorPontuacao * 100)}%` : ''}
                          </span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
            <GerarReforco ilha={ilha} />
          </section>

          <section className="cartao grid gap-3" aria-labelledby="aval">
            <h2 id="aval" className="text-xl font-extrabold">
              🎯 Avaliação prática
            </h2>
            {concluida && melhor ? (
              <p>
                Aprovado(a) com nota <strong>{melhor.nota.toFixed(1).replace('.', ',')}</strong>! Seu certificado está em{' '}
                <a className="link" href="#/certificados">
                  Certificados
                </a>
                .
              </p>
            ) : (
              <p>Um estudo de caso sobre a Loja Bugada, corrigido pela IA com a rubrica pública. Nota mínima: 6,0.</p>
            )}
            {licoesProntas ? (
              <a href={caminho({ tela: 'avaliacao', ilha })} className="botao-primario justify-self-start">
                {concluida ? 'Ver avaliação' : 'Fazer avaliação'}
              </a>
            ) : (
              <p className="botao-secundario justify-self-start">
                🔒 Conclua as lições para liberar ({feitas}/{conteudo.licoes.length})
              </p>
            )}
            {progresso.diagnosticos[ilha] && (
              <div className="rounded-2xl bg-uva-50 p-3 dark:bg-uva-900/30">
                <strong>Diagnóstico do mentor:</strong> {progresso.diagnosticos[ilha]}
              </div>
            )}
          </section>

          <section className="cartao grid gap-3" aria-labelledby="curadoria">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="curadoria" className="text-xl font-extrabold">
                📚 Curadoria de fontes externas
              </h2>
              <span className="ajuda">
                Orçamento: {formatarBRL(config.orcamentoPorIlha)} · gasto nesta ilha: {formatarBRL(gastoIlha)}
              </span>
            </div>
            <p className="ajuda">⚠️ Preços mudam com frequência. Confira na plataforma antes de pagar. Certificados externos não têm relação com o BugQuest.IA.</p>
            {conteudo.fontes.length === 0 && <p className="ajuda">Ainda não há fontes verificadas para esta ilha. Use “Atualizar esta ilha” ou contribua com uma fonte (veja o CONTRIBUTING.md).</p>}
            <ul className="grid gap-3">
              {conteudo.fontes.map((f) => {
                const feita = progresso.fontesConcluidas.includes(f.id);
                return (
                  <li key={f.id} className="rounded-2xl border-2 border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex flex-wrap items-start gap-2">
                      <a className="link flex-1" href={f.url} target="_blank" rel="noreferrer">
                        {f.titulo}
                      </a>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${f.precoBRL === 0 ? 'bg-limao-300 text-slate-900' : 'bg-amber-200 text-amber-900'}`}>{f.precoBRL === 0 ? 'Grátis' : formatarBRL(f.precoBRL)}</span>
                      {f.temCertificado && <span className="rounded-full bg-uva-100 px-2 py-0.5 text-xs font-bold text-uva-800">Com certificado</span>}
                    </div>
                    <p className="ajuda">
                      {f.plataforma} · {f.idioma} · {f.duracao} · verificado em {formatarData(f.verificadoEm)}
                    </p>
                    <p className="text-sm">{f.motivo}</p>
                    {f.precoObservacao && <p className="ajuda">{f.precoObservacao}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-4">
                      <label className="flex items-center gap-2 text-sm font-bold">
                        <input type="checkbox" className="size-5 accent-limao-500" checked={feita} onChange={() => alternarFonte(f.id)} />
                        Concluí
                      </label>
                      {f.precoBRL > 0 && (
                        <label className="flex items-center gap-2 text-sm">
                          Quanto paguei (R$)
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            className="campo w-28"
                            defaultValue={progresso.gastosCursos.find((g) => g.ilha === ilha && g.fonte === f.id)?.valorBRL ?? ''}
                            onBlur={(e) => {
                              const v = Number(e.target.value) || 0;
                              // Valor-limite: gasto negativo não existe (e vale um segredo).
                              if (v < 0) {
                                acharSegredo('segredo-limite');
                                e.target.value = '';
                                return;
                              }
                              registrarGastoCurso(ilha, f.id, v);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {atualizando ? (
              <AtualizarFontes ilha={ilha} aoTerminar={() => setAtualizando(false)} />
            ) : (
              <button type="button" className="botao-secundario justify-self-start" onClick={() => setAtualizando(true)}>
                Atualizar esta ilha
              </button>
            )}
          </section>

          <section className="cartao grid gap-2" aria-labelledby="dicas">
            <h2 id="dicas" className="text-xl font-extrabold">
              🤝 Dicas da comunidade
            </h2>
            {dicas.length === 0 ? (
              <p className="ajuda">Ninguém deixou dicas para esta ilha ainda. Que tal ser a primeira pessoa? Veja “Conhecimento compartilhado” no README.</p>
            ) : (
              <>
                {fontesComunidade.length > 0 && (
                  <ul className="list-disc pl-6">
                    {fontesComunidade.slice(0, 5).map((f) => (
                      <li key={f.url}>
                        <a className="link" href={f.url} target="_blank" rel="noreferrer">
                          {f.titulo}
                        </a>{' '}
                        ({f.utilidade}/5)
                      </li>
                    ))}
                  </ul>
                )}
                {dicas
                  .filter((d) => d.notas)
                  .slice(0, 5)
                  .map((d) => (
                    <blockquote key={`${d.usuario}-${d.data}`} className="border-l-4 border-uva-300 pl-3 text-sm">
                      “{d.notas}” <span className="ajuda">· @{d.usuario}</span>
                    </blockquote>
                  ))}
              </>
            )}
          </section>
          <Giscus termo={`Ilha ${ilha}: ${info.titulo}`} />
        </>
      )}
    </div>
  );
}
