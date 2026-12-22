import { useMemo, useState } from 'react';
import { Confete } from '../componentes/Confete';
import { Mascote } from '../componentes/Mascote';
import { grade, rubricas } from '../conteudo/repositorio';
import { lerArquivoLocal, salvarArquivoLocal, baixarArquivo } from '../estado/armazenamento';
import { emitirCertificadosPendentes } from '../estado/certificar';
import { AvisoWeb } from '../componentes/AvisoWeb';
import { useJogo } from '../estado/loja';
import { conteudoDaIlha, licoesFeitas, useConteudoLocal } from '../estado/seletores';
import { custoUSD } from '../ia/custo';
import { criarProvedor } from '../ia/provedores';
import { corrigirEntrega, montarTextoEntrega } from '../ia/servicos';
import { TEMPLATES } from '../ia/templates';
import { enunciadoDoAluno, hashDaEntrega, MAX_TENTATIVAS_DIA, montarResultado, tentativasHoje } from '../jogo/avaliacao';
import { somVitoria } from '../jogo/sons';
import { CorrecaoIASchema, formatarErros, type ResultadoAvaliacao } from '../schemas';

const EXTENSOES_TEXTO = ['.md', '.feature', '.ts', '.js', '.py', '.txt', '.json', '.yaml', '.yml', '.java', '.cs'];
const LIMITE_ARQUIVO = 1024 * 1024;

export function TelaAvaliacao({ ilha }: { ilha: number }) {
  const { perfil, config, segredos, progresso } = useJogo();
  const registrarAvaliacao = useJogo((s) => s.registrarAvaliacao);
  const registrarTentativa = useJogo((s) => s.registrarTentativaAvaliacao);
  const salvarEntrega = useJogo((s) => s.salvarEntrega);
  const registrarGasto = useJogo((s) => s.registrarGastoTokens);
  const locais = useConteudoLocal((s) => s.ilhas);
  const conteudo = conteudoDaIlha(ilha, progresso, locais);
  const rascunho = progresso.entregas[ilha];
  const [texto, setTexto] = useState(rascunho?.texto ?? '');
  const [link, setLink] = useState(rascunho?.link ?? '');
  const [arquivos, setArquivos] = useState<{ nome: string; conteudo: string }[]>(rascunho?.arquivos ?? []);
  const [decisoes, setDecisoes] = useState<string[]>(rascunho?.respostasDecisao ?? []);
  const [estado, setEstado] = useState<'editando' | 'corrigindo' | 'aguardando-claude' | 'resultado'>('editando');
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState<ResultadoAvaliacao | null>(null);

  const enunciado = useMemo(() => (conteudo && perfil ? enunciadoDoAluno(conteudo.avaliacao, `${perfil.id}:${ilha}`) : null), [conteudo, perfil, ilha]);
  if (!conteudo || !perfil || !enunciado) {
    return (
      <p className="cartao">
        Esta ilha ainda não tem conteúdo.{' '}
        <a className="link" href={`#/ilha/${ilha}`}>
          Voltar para a ilha
        </a>
      </p>
    );
  }
  const rubrica = rubricas[enunciado.rubrica] ?? rubricas.padrao;
  const usadas = tentativasHoje(progresso.tentativas, ilha);
  const restantes = Math.max(0, MAX_TENTATIVAS_DIA - usadas);
  const liberada = licoesFeitas(progresso, conteudo) === conteudo.licoes.length;
  const n = String(ilha).padStart(2, '0');
  const info = grade.ilhas.find((i) => i.numero === ilha);
  const tentativaNumero = progresso.avaliacoes.filter((a) => a.ilha === ilha).length + 1;
  const decisoesOk = enunciado.perguntasDecisao.every((_, i) => (decisoes[i] ?? '').trim().length >= 40);
  const temEntrega = texto.trim().length >= 200 || arquivos.length > 0 || /^https:\/\//.test(link.trim());
  const pronto = temEntrega && decisoesOk && restantes > 0 && liberada;

  async function lerArquivos(lista: FileList | null) {
    if (!lista) return;
    const novos: { nome: string; conteudo: string }[] = [];
    for (const f of Array.from(lista)) {
      const nome = f.name.toLowerCase();
      if (f.size > LIMITE_ARQUIVO) {
        setErro(`"${f.name}" passa de 1 MB. Envie uma versão menor ou cole o texto.`);
        continue;
      }
      if (EXTENSOES_TEXTO.some((e) => nome.endsWith(e))) novos.push({ nome: f.name, conteudo: await f.text() });
      else if (nome.endsWith('.pdf') || /\.(png|jpe?g|gif|webp)$/.test(nome))
        novos.push({ nome: f.name, conteudo: `[Arquivo ${nome.endsWith('.pdf') ? 'PDF' : 'de imagem'} anexado: ${f.name}. O conteúdo binário não é lido automaticamente. Descreva no texto da entrega o que ele mostra.]` });
      else setErro(`Formato de "${f.name}" não suportado. Use .md, .feature, .ts, .py, .pdf, imagem, link ou texto.`);
    }
    setArquivos((a) => [...a, ...novos]);
  }

  async function prepararEntrega() {
    const respostasDecisao = enunciado!.perguntasDecisao.map((_, i) => decisoes[i] ?? '');
    const hash = await hashDaEntrega({ ilha, texto, arquivos, link, respostasDecisao });
    const entrega = { ilha, texto, arquivos, link, respostasDecisao, hashEntrega: hash, criadaEm: new Date().toISOString() };
    salvarEntrega(entrega);
    return entrega;
  }

  async function finalizar(r: ResultadoAvaliacao) {
    registrarAvaliacao(r);
    setResultado(r);
    setEstado('resultado');
    if (r.aprovado) {
      if (config.sons) somVitoria();
      await emitirCertificadosPendentes();
    }
  }

  async function corrigirComIA() {
    setErro('');
    setEstado('corrigindo');
    try {
      const entrega = await prepararEntrega();
      registrarTentativa(ilha);
      const provedor = criarProvedor({ provedor: config.provedor, modelo: config.modelo, chave: segredos.chaves[config.provedor], urlOllama: config.urlOllama });
      const { dados, respostas } = await corrigirEntrega({
        provedor,
        templates: TEMPLATES,
        rubrica,
        enunciado: enunciado!,
        entrega: montarTextoEntrega(entrega),
        respostasDecisao: enunciado!.perguntasDecisao.map((p, i) => ({ pergunta: p, resposta: entrega.respostasDecisao[i] })),
      });
      respostas.forEach((r) => registrarGasto({ data: new Date().toISOString(), operacao: 'avaliacao', provedor: config.provedor, modelo: r.modelo, tokensEntrada: r.tokensEntrada, tokensSaida: r.tokensSaida, custoUSD: custoUSD(config.provedor, r.modelo, r.tokensEntrada, r.tokensSaida) ?? 0 }));
      await finalizar(montarResultado({ rubrica, correcao: dados, ilha, tentativa: tentativaNumero, hashEntrega: entrega.hashEntrega, corrigidoPor: `${config.provedor}:${provedor.modelo}` }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
      setEstado('editando');
    }
  }

  async function exportarParaClaude() {
    const entrega = await prepararEntrega();
    const pacote = JSON.stringify({ enunciado, rubrica, entrega, tentativa: tentativaNumero }, null, 2);
    const ok = await salvarArquivoLocal(`avaliacoes/ilha-${n}-entrega.json`, pacote);
    if (!ok) baixarArquivo(`ilha-${n}-entrega.json`, pacote);
    setEstado('aguardando-claude');
  }

  async function importarResultado(textoJson: string | null) {
    setErro('');
    if (!textoJson) {
      setErro(`Ainda não encontrei meu-progresso/avaliacoes/ilha-${n}-resultado.json. Rode /avaliar ${ilha} no Claude Code e tente de novo.`);
      return;
    }
    try {
      const v = CorrecaoIASchema.safeParse(JSON.parse(textoJson));
      if (!v.success) {
        setErro(`O arquivo de resultado não está no formato esperado:\n${formatarErros(v.error).join('\n')}`);
        return;
      }
      const entrega = progresso.entregas[ilha] ?? (await prepararEntrega());
      registrarTentativa(ilha);
      await finalizar(montarResultado({ rubrica, correcao: v.data, ilha, tentativa: tentativaNumero, hashEntrega: entrega.hashEntrega, corrigidoPor: 'claude-code' }));
    } catch {
      setErro('O arquivo não é um JSON válido.');
    }
  }

  if (estado === 'resultado' && resultado) {
    return (
      <div className="grid gap-4">
        {resultado.aprovado && <Confete />}
        <div className="cartao grid justify-items-center gap-2 text-center">
          <Mascote humor={resultado.aprovado ? 'festa' : 'pensando'} tamanho={110} />
          <h1 className="titulo-tela">{resultado.aprovado ? 'Aprovado(a)! 🎉' : 'Quase lá!'}</h1>
          <p className="text-5xl font-extrabold text-uva-700 dark:text-uva-300">{resultado.nota.toFixed(1).replace('.', ',')}</p>
          <p className="ajuda">Nota mínima: {rubrica.notaMinima.toFixed(1).replace('.', ',')} · tentativa {resultado.tentativa}</p>
        </div>
        <div className="cartao grid gap-3">
          <h2 className="text-lg font-extrabold">Notas por critério</h2>
          <ul className="grid gap-2">
            {rubrica.criterios.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2">
                <span>
                  {c.nome} <span className="ajuda">(peso {c.peso})</span>
                </span>
                <strong>{(resultado.notasPorCriterio[c.id] ?? 0).toFixed(1).replace('.', ',')}</strong>
              </li>
            ))}
          </ul>
          <h2 className="text-lg font-extrabold">💪 Pontos fortes</h2>
          <ul className="list-disc pl-6">
            {resultado.pontosFortes.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <h2 className="text-lg font-extrabold">🔧 Para melhorar</h2>
          <ul className="list-disc pl-6">
            {resultado.melhorar.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <h2 className="text-lg font-extrabold">🚀 Desafio extra</h2>
          <p>{resultado.desafioExtra}</p>
          {resultado.diagnostico && (
            <>
              <h2 className="text-lg font-extrabold">🧭 Diagnóstico</h2>
              <p>{resultado.diagnostico}</p>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          {resultado.aprovado ? (
            <a className="botao-primario" href="#/certificados">
              Ver meu certificado
            </a>
          ) : (
            <button type="button" className="botao-primario" onClick={() => setEstado('editando')}>
              Melhorar e reenviar
            </button>
          )}
          <a className="botao-secundario" href="#/">
            Voltar para a trilha
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <a href={`#/ilha/${ilha}`} className="link justify-self-start">
        ← Voltar para a ilha
      </a>
      <header className="cartao grid gap-2">
        <p className="text-sm font-extrabold tracking-wide text-uva-600 uppercase">
          Avaliação prática · Ilha {ilha}: {info?.titulo}
        </p>
        <h1 className="titulo-tela">{enunciado.titulo}</h1>
        <p className="whitespace-pre-line">{enunciado.contexto}</p>
        <p className="ajuda">Seu enunciado tem partes sorteadas só para você. Tentativas restantes hoje: {restantes} de {MAX_TENTATIVAS_DIA}.</p>
      </header>

      <AvisoWeb tipo="avaliacao" />

      {!liberada && <p className="cartao">Conclua todas as lições da ilha para liberar a avaliação.</p>}

      <section className="cartao grid gap-3" aria-labelledby="req">
        <h2 id="req" className="text-lg font-extrabold">
          O que fazer
        </h2>
        <ol className="list-decimal space-y-1 pl-6">
          {enunciado.requisitos.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
        {enunciado.restricoes.length > 0 && (
          <>
            <h3 className="font-extrabold">Restrições</h3>
            <ul className="list-disc pl-6">
              {enunciado.restricoes.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </>
        )}
        <h3 className="font-extrabold">Entregáveis</h3>
        <ul className="list-disc pl-6">
          {enunciado.entregaveis.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <h3 className="font-extrabold">Critérios de aceite</h3>
        <ul className="list-disc pl-6">
          {enunciado.criteriosAceite.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <details>
          <summary className="cursor-pointer font-bold">Rubrica pública (como a nota é calculada)</summary>
          <ul className="mt-2 grid gap-2">
            {rubrica.criterios.map((c) => (
              <li key={c.id}>
                <strong>
                  {c.nome} ({c.peso}%)
                </strong>
                : {c.descricao}
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="cartao grid gap-3" aria-labelledby="entrega">
        <h2 id="entrega" className="text-lg font-extrabold">
          Sua entrega
        </h2>
        <label className="rotulo" htmlFor="texto-entrega">
          Texto da entrega (cole aqui seu documento, ou explique o que está nos arquivos)
        </label>
        <textarea id="texto-entrega" className="campo min-h-60 font-mono text-sm" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <p className="ajuda">{texto.trim().length} caracteres (mínimo 200, se não enviar arquivo ou link).</p>
        <label className="rotulo" htmlFor="arquivos">
          Arquivos (.md, .feature, .ts, .py, .pdf ou imagem, até 1 MB cada)
        </label>
        <input id="arquivos" type="file" multiple className="campo" accept=".md,.feature,.ts,.js,.py,.txt,.json,.yaml,.yml,.pdf,image/*" onChange={(e) => void lerArquivos(e.target.files)} />
        {arquivos.length > 0 && (
          <ul className="grid gap-1">
            {arquivos.map((a, i) => (
              <li key={`${a.nome}-${i}`} className="flex items-center gap-2 text-sm">
                📎 {a.nome}
                <button type="button" className="link" onClick={() => setArquivos((l) => l.filter((_, j) => j !== i))} aria-label={`Remover ${a.nome}`}>
                  remover
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className="rotulo" htmlFor="link-entrega">
          Link (opcional, ex.: repositório no GitHub)
        </label>
        <input id="link-entrega" type="url" className="campo" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} />
      </section>

      <section className="cartao grid gap-3" aria-labelledby="decisoes">
        <h2 id="decisoes" className="text-lg font-extrabold">
          Explique suas decisões
        </h2>
        <p className="ajuda">Responda com suas palavras (mínimo 40 caracteres cada). Isso mostra que a entrega é sua e vale nota em “Uso crítico da IA” e “Comunicação”.</p>
        {enunciado.perguntasDecisao.map((p, i) => (
          <div key={p} className="grid gap-1">
            <label className="rotulo" htmlFor={`decisao-${i}`}>
              {i + 1}. {p}
            </label>
            <textarea
              id={`decisao-${i}`}
              className="campo min-h-24"
              value={decisoes[i] ?? ''}
              onChange={(e) =>
                setDecisoes((d) => {
                  const c = [...d];
                  c[i] = e.target.value;
                  return c;
                })
              }
            />
          </div>
        ))}
      </section>

      {erro && (
        <pre role="alert" className="cartao border-rose-300 text-sm whitespace-pre-wrap text-rose-800 dark:text-rose-200">
          {erro}
        </pre>
      )}

      {estado === 'corrigindo' ? (
        <div className="cartao flex items-center gap-3" role="status">
          <Mascote humor="pensando" tamanho={64} className="animate-bounce" />
          <p className="font-bold">A banca está lendo sua entrega com a rubrica…</p>
        </div>
      ) : estado === 'aguardando-claude' ? (
        <div className="cartao grid gap-3">
          <h2 className="text-lg font-extrabold">Correção pelo Claude Code (Modo B)</h2>
          <ol className="list-decimal space-y-1 pl-6">
            <li>
              Sua entrega foi salva em <code>meu-progresso/avaliacoes/ilha-{n}-entrega.json</code> (se o navegador baixou o arquivo, mova-o para essa pasta).
            </li>
            <li>
              No terminal, dentro da pasta do projeto, rode <code>claude</code> e digite <code>/avaliar {ilha}</code>.
            </li>
            <li>
              Quando ele disser que criou <code>ilha-{n}-resultado.json</code>, clique no botão abaixo.
            </li>
          </ol>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="botao-primario" onClick={() => void lerArquivoLocal(`avaliacoes/ilha-${n}-resultado.json`).then(importarResultado)}>
              Carregar resultado
            </button>
            <label className="botao-secundario cursor-pointer">
              Escolher arquivo de resultado
              <input type="file" accept=".json" className="sr-only" onChange={(e) => void e.target.files?.[0]?.text().then(importarResultado)} />
            </label>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {config.modoIA === 'chave-propria' ? (
            <button type="button" className="botao-primario" disabled={!pronto} onClick={() => void corrigirComIA()}>
              Enviar para correção
            </button>
          ) : (
            <button type="button" className="botao-primario" disabled={!pronto} onClick={() => void exportarParaClaude()}>
              Preparar entrega para o Claude Code
            </button>
          )}
          <button type="button" className="botao-secundario" onClick={() => void prepararEntrega()}>
            Salvar rascunho
          </button>
          {!pronto && restantes > 0 && liberada && <p className="ajuda self-center">Falta: {!temEntrega ? 'a entrega (texto, arquivo ou link)' : 'responder às perguntas de decisão'}.</p>}
          {restantes === 0 && <p className="ajuda self-center">Você usou as {MAX_TENTATIVAS_DIA} tentativas de hoje. Volte amanhã!</p>}
        </div>
      )}
    </div>
  );
}
