import { useState } from 'react';
import { Mascote } from '../componentes/Mascote';
import { useJogo } from '../estado/loja';
import type { Configuracoes, IdProvedor, ModoIA, NivelDeclarado } from '../estado/tipos';
import { diaLocal } from '../jogo/datas';
import { PERGUNTAS_NIVELAMENTO, sugestaoPorNivelamento } from '../jogo/nivelamento';
import { MODELOS_ANTHROPIC } from '../ia/custo';
import { PROVEDORES } from '../ia/provedores';
import { ilhasBase } from '../conteudo/repositorio';
import { ir } from '../rotas';
import { MODO_WEB } from '../config';
import { diaBrasilia, numeroDoBug } from '../jogo/agenda';

const OBJETIVOS = ['Conseguir meu primeiro emprego em QA', 'Virar QA de automação', 'Usar IA no meu trabalho de QA', 'Chegar a QA Sênior / Lead', 'Migrar de outra área para QA'];
const TOTAL = 5;

export function Onboarding() {
  const concluir = useJogo((s) => s.concluirOnboarding);
  const primeira = ilhasBase[1]?.licoes[0];
  // Quem já fez a primeira lição antes do cadastro vai direto para a trilha.
  const jaFezPrimeira = useJogo((s) => !!primeira && !!s.progresso.licoes[`1:${primeira.id}`]);
  const [passo, setPasso] = useState(1);
  const [nome, setNome] = useState('');
  const [apelido, setApelido] = useState('');
  const [nivel, setNivel] = useState<NivelDeclarado>('iniciante');
  const [teste, setTeste] = useState<number[] | null>(null);
  const [horas, setHoras] = useState(4);
  const [dataMeta, setDataMeta] = useState('');
  const [objetivo, setObjetivo] = useState(OBJETIVOS[0]);
  const [orcamento, setOrcamento] = useState(0);
  const [idioma, setIdioma] = useState<Configuracoes['idiomaFontes']>('pt-BR-en');
  const [semCertificado, setSemCertificado] = useState(true);
  const [modoIA, setModoIA] = useState<ModoIA>('depois');
  const [provedor, setProvedor] = useState<IdProvedor>('anthropic');
  const [modelo, setModelo] = useState(MODELOS_ANTHROPIC[0].id);
  const [chave, setChave] = useState('');

  const acertosTeste = teste ? teste.filter((r, i) => r === PERGUNTAS_NIVELAMENTO[i].correta).length : 0;
  const testeCompleto = teste?.every((r) => r >= 0) ?? false;
  const podeAvancar = passo !== 1 || nome.trim().length >= 2;

  function finalizar() {
    const id = crypto.randomUUID();
    const nivelamento = teste && testeCompleto ? { acertos: acertosTeste, total: PERGUNTAS_NIVELAMENTO.length, data: diaLocal() } : undefined;
    concluir(
      {
        id,
        nome: nome.trim(),
        apelido: apelido.trim() || nome.trim().split(' ')[0],
        nivelDeclarado: nivelamento ? sugestaoPorNivelamento(acertosTeste).nivel : nivel,
        nivelamento,
        horasPorSemana: horas,
        dataMeta: dataMeta || undefined,
        objetivo,
        criadoEm: new Date().toISOString(),
      },
      { orcamentoPorIlha: orcamento, idiomaFontes: idioma, aceitaSemCertificado: semCertificado, modoIA, provedor, modelo: provedor === 'anthropic' ? modelo : modelo === MODELOS_ANTHROPIC[0].id ? '' : modelo },
      { chaves: chave.trim() ? { [provedor]: chave.trim() } : {} },
    );
    ir(primeira && !jaFezPrimeira ? { tela: 'licao', ilha: 1, licao: primeira.id } : { tela: 'mapa' });
  }

  return (
    <main id="conteudo" className="mx-auto grid max-w-2xl gap-6 px-4 py-8">
      <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" role="progressbar" aria-label="Progresso do cadastro" aria-valuenow={passo} aria-valuemin={1} aria-valuemax={TOTAL}>
        <div className="h-full rounded-full bg-uva-600 transition-all" style={{ width: `${(passo / TOTAL) * 100}%` }} />
      </div>
      <p className="ajuda">
        Passo {passo} de {TOTAL}
      </p>

      {passo === 1 && (
        <section className="grid gap-5" aria-labelledby="t1">
          <div className="flex items-center gap-4">
            <Mascote humor="festa" tamanho={110} />
            <div>
              <h1 id="t1" className="titulo-tela">
                Oi! Eu sou o Bugo 🐞🔍
              </h1>
              <p>Vou te acompanhar numa trilha de 12 meses (no seu ritmo) para aprender Testes de Software com IA, de graça.</p>
            </div>
          </div>
          <a href="#/bug-do-dia" className="flex items-center gap-3 rounded-2xl border-2 border-b-4 border-rose-400 bg-rose-50 p-4 transition hover:-translate-y-0.5 dark:bg-rose-950/40">
            <span className="text-3xl" aria-hidden="true">
              🐞
            </span>
            <span>
              <strong className="block">Quer provar antes? Jogue o Bug do Dia #{numeroDoBug(diaBrasilia())}</strong>
              <span className="ajuda">Um desafio novo por dia, em 2 minutos e sem cadastro. Depois é só voltar aqui.</span>
            </span>
          </a>
          {primeira &&
            (jaFezPrimeira ? (
              <p className="rounded-2xl border-2 border-limao-400 bg-limao-100 p-4 font-semibold text-slate-900">✅ Você já fez a primeira lição. Falta só o cadastro para guardar o seu progresso.</p>
            ) : (
              <a href={`#/licao/1/${primeira.id}`} className="flex items-center gap-3 rounded-2xl border-2 border-b-4 border-uva-300 bg-uva-50 p-4 transition hover:-translate-y-0.5 dark:bg-violet-950/40">
                <span className="text-3xl" aria-hidden="true">
                  📘
                </span>
                <span>
                  <strong className="block">Ou experimente a primeira lição: {primeira.titulo}</strong>
                  <span className="ajuda">Uns {primeira.duracaoMin} minutos, sem cadastro. O que você fizer fica guardado.</span>
                </span>
              </a>
            ))}
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            <strong>Combinado importante:</strong> o BugQuest.IA é uma <strong>trilha comunitária</strong> de estudos. Não é pós-graduação nem curso reconhecido pelo MEC. O certificado é de conclusão de trilha comunitária.
          </div>
          <div>
            <label htmlFor="nome" className="rotulo">
              Seu nome (vai no certificado)
            </label>
            <input id="nome" className="campo" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" required />
          </div>
          <div>
            <label htmlFor="apelido" className="rotulo">
              Como quer ser chamado(a)? <span className="ajuda">(opcional)</span>
            </label>
            <input id="apelido" className="campo" value={apelido} onChange={(e) => setApelido(e.target.value)} autoComplete="nickname" />
          </div>
          <p className="ajuda">🔒 Seus dados ficam só {MODO_WEB ? 'neste navegador' : 'no seu computador'}. Não há telemetria. Só o ranking do Bug do Dia e as ligas da semana são online, e você escolhe se quer entrar.</p>
        </section>
      )}

      {passo === 2 && (
        <section className="grid gap-5" aria-labelledby="t2">
          <h1 id="t2" className="titulo-tela">
            Qual é o seu nível em QA hoje?
          </h1>
          <fieldset className="grid gap-3">
            <legend className="sr-only">Nível</legend>
            {(
              [
                ['iniciante', 'Iniciante', 'Estou começando ou mudando de área.'],
                ['intermediario', 'Intermediário', 'Já trabalho ou estudei testes.'],
                ['avancado', 'Avançado', 'Tenho experiência e quero me atualizar com IA.'],
              ] as const
            ).map(([v, t, d]) => (
              <label key={v} className={`opcao flex cursor-pointer items-start gap-3 ${nivel === v ? 'opcao-selecionada' : ''}`}>
                <input type="radio" name="nivel" className="mt-1 size-5 accent-uva-600" checked={nivel === v} onChange={() => setNivel(v)} />
                <span>
                  <strong>{t}</strong>
                  <span className="ajuda block">{d}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {!teste ? (
            <button type="button" className="botao-secundario" onClick={() => setTeste(PERGUNTAS_NIVELAMENTO.map(() => -1))}>
              Fazer teste rápido de nivelamento (5 perguntas, opcional)
            </button>
          ) : (
            <div className="cartao grid gap-4">
              {PERGUNTAS_NIVELAMENTO.map((p, i) => (
                <fieldset key={p.pergunta} className="grid gap-2">
                  <legend className="mb-1 font-bold">
                    {i + 1}. {p.pergunta}
                  </legend>
                  {p.opcoes.map((o, j) => (
                    <label key={o} className="flex items-center gap-2">
                      <input type="radio" name={`nv-${i}`} className="accent-uva-600" checked={teste[i] === j} onChange={() => setTeste(teste.map((r, k) => (k === i ? j : r)))} />
                      {o}
                    </label>
                  ))}
                </fieldset>
              ))}
              {testeCompleto && (
                <p className="rounded-2xl bg-limao-300/40 p-3" role="status">
                  Você acertou {acertosTeste} de {PERGUNTAS_NIVELAMENTO.length}. {sugestaoPorNivelamento(acertosTeste).mensagem}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {passo === 3 && (
        <section className="grid gap-5" aria-labelledby="t3">
          <h1 id="t3" className="titulo-tela">
            Seu ritmo e seu objetivo
          </h1>
          <div>
            <label htmlFor="horas" className="rotulo">
              Horas por semana para estudar: <strong>{horas} h</strong>
            </label>
            <input id="horas" type="range" min={1} max={20} value={horas} onChange={(e) => setHoras(Number(e.target.value))} className="w-full accent-uva-600" />
            <p className="ajuda">O ritmo sugerido de 12 meses pede cerca de 9 horas por semana. Com menos horas tudo bem: o mentor recalcula o plano.</p>
          </div>
          <div>
            <label htmlFor="meta" className="rotulo">
              Data-meta para terminar <span className="ajuda">(opcional)</span>
            </label>
            <input id="meta" type="date" className="campo" value={dataMeta} min={diaLocal()} onChange={(e) => setDataMeta(e.target.value)} />
          </div>
          <div>
            <label htmlFor="objetivo" className="rotulo">
              Seu objetivo de carreira
            </label>
            <select id="objetivo" className="campo" value={objetivo} onChange={(e) => setObjetivo(e.target.value)}>
              {OBJETIVOS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </div>
        </section>
      )}

      {passo === 4 && (
        <section className="grid gap-5" aria-labelledby="t4">
          <h1 id="t4" className="titulo-tela">
            Quanto você quer investir em cursos?
          </h1>
          <div>
            <label htmlFor="orc" className="rotulo">
              Orçamento por ilha: <strong>{orcamento === 0 ? 'R$ 0 (só conteúdo gratuito)' : `até R$ ${orcamento}`}</strong>
            </label>
            <input id="orc" type="range" min={0} max={100} step={5} value={orcamento} onChange={(e) => setOrcamento(Number(e.target.value))} className="w-full accent-uva-600" />
            <p className="ajuda">O Curador usa esse valor sempre que você chega numa ilha nova. Dá para mudar quando quiser em Configurações. O custo da IA é contado à parte.</p>
          </div>
          <fieldset className="grid gap-2">
            <legend className="rotulo">Idioma das fontes</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name="idioma" className="accent-uva-600" checked={idioma === 'pt-BR'} onChange={() => setIdioma('pt-BR')} /> Só português
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="idioma" className="accent-uva-600" checked={idioma === 'pt-BR-en'} onChange={() => setIdioma('pt-BR-en')} /> Português e inglês
            </label>
          </fieldset>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-5 accent-uva-600" checked={semCertificado} onChange={(e) => setSemCertificado(e.target.checked)} />
            Aceito conteúdo de qualidade mesmo sem certificado
          </label>
        </section>
      )}

      {passo === 5 && (
        <section className="grid gap-5" aria-labelledby="t5">
          <h1 id="t5" className="titulo-tela">
            Como você quer usar a IA?
          </h1>
          <p className="ajuda">A Ilha 1 funciona sem IA nenhuma. A IA entra para corrigir a avaliação prática, criar lições de reforço e atualizar as fontes.</p>
          <fieldset className="grid gap-3">
            <legend className="sr-only">Modo de IA</legend>
            {(
              [
                ['chave-propria', 'Modo A: chave própria, dentro do jogo', 'Cole uma chave de API (Anthropic, OpenAI, Gemini) ou use o Ollama, grátis, no seu computador.'],
                ['claude-code', 'Modo B: pelo Claude Code (ou outra IA de código)', MODO_WEB ? 'Só na versão instalada no computador: você roda comandos como /reforco e /avaliar no Claude Code e o jogo lê os arquivos.' : 'Sem chave no jogo: você roda comandos como /reforco e /avaliar no Claude Code e o jogo lê os arquivos.'],
                ['depois', 'Decidir depois', 'Comece pela Ilha 1 agora e escolha quando chegar na avaliação.'],
              ] as const
            ).map(([v, t, d]) => (
              <label key={v} className={`opcao flex cursor-pointer items-start gap-3 ${modoIA === v ? 'opcao-selecionada' : ''}`}>
                <input type="radio" name="modo" className="mt-1 size-5 accent-uva-600" checked={modoIA === v} disabled={MODO_WEB && v === 'claude-code'} onChange={() => setModoIA(v)} />
                <span>
                  <strong>{t}</strong>
                  <span className="ajuda block">{d}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {modoIA === 'chave-propria' && (
            <div className="cartao grid gap-3">
              <div>
                <label htmlFor="prov" className="rotulo">
                  Provedor
                </label>
                <select id="prov" className="campo" value={provedor} onChange={(e) => setProvedor(e.target.value as IdProvedor)}>
                  {PROVEDORES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>
              {provedor === 'anthropic' ? (
                <div>
                  <label htmlFor="modelo" className="rotulo">
                    Modelo
                  </label>
                  <select id="modelo" className="campo" value={modelo} onChange={(e) => setModelo(e.target.value)}>
                    {MODELOS_ANTHROPIC.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label htmlFor="modelo-livre" className="rotulo">
                    Nome do modelo
                  </label>
                  <input id="modelo-livre" className="campo" value={modelo === MODELOS_ANTHROPIC[0].id ? '' : modelo} onChange={(e) => setModelo(e.target.value)} placeholder={provedor === 'ollama' ? 'o nome que aparece em "ollama list"' : 'conforme a documentação do provedor'} />
                </div>
              )}
              {provedor !== 'ollama' && (
                <div>
                  <label htmlFor="chave" className="rotulo">
                    Chave de API
                  </label>
                  <input id="chave" type="password" className="campo" value={chave} onChange={(e) => setChave(e.target.value)} autoComplete="off" spellCheck={false} />
                  <p className="ajuda mt-1">
                    🔒 A chave fica só neste navegador e vai direto para o provedor. Onde conseguir:{' '}
                    <a className="link" href={PROVEDORES.find((p) => p.id === provedor)?.ondeObterChave} target="_blank" rel="noreferrer">
                      página de chaves do provedor
                    </a>
                    .
                  </p>
                </div>
              )}
            </div>
          )}
          {modoIA === 'claude-code' && (
            <p className="cartao ajuda">
              Perfeito! Quando terminar a Ilha 1, abra esta pasta no Claude Code e rode <code>/avaliar 1</code>. O passo a passo completo está no README, seção “Modo B”.
            </p>
          )}
        </section>
      )}

      <div className="flex justify-between gap-3">
        {passo > 1 ? (
          <button type="button" className="botao-secundario" onClick={() => setPasso((p) => p - 1)}>
            Voltar
          </button>
        ) : (
          <span />
        )}
        {passo < TOTAL ? (
          <button type="button" className="botao-primario" disabled={!podeAvancar} onClick={() => setPasso((p) => p + 1)}>
            Continuar
          </button>
        ) : (
          <button type="button" className="botao-sucesso" onClick={finalizar}>
            {jaFezPrimeira ? 'Ir para a trilha' : 'Começar minha primeira lição'}
          </button>
        )}
      </div>
    </main>
  );
}
