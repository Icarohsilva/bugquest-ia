import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { DESAFIOS_DE_TESTE } from '../desafio/escreva/desafios';
import { ELEMENTOS, escreverComeco, escreverLinha, inserirLinha, type Elemento } from '../desafio/escreva/elementos';
import { rodarTeste, type Execucao } from '../desafio/escreva/executor';
import { ErroDeSintaxe, lerTeste, LIMITE_DE_LETRAS, type Comando, type Estilo } from '../desafio/escreva/linguagem';
import { SISTEMAS } from '../desafio/sistemas';
import { TELAS } from '../desafio/telas';
import { SEM_BUGS } from '../desafio/tipos';
import { useJogo } from '../estado/loja';
import { PENALIDADE_MS, type DesafioSorteado } from '../jogo/agenda';
import type { PartidaDoDia } from '../jogo/bugDoDia';
import { somAcerto, somErro } from '../jogo/sons';
import { EditorDeTeste } from './EditorDeTeste';
import { BarraDeBaixo, BarraDeCima, ConfirmarDesistencia, type Aviso } from './BarrasDaPartida';

type Desafio = Extract<DesafioSorteado, { formato: 'escreva-o-teste' }>;

const ESTILOS: { id: Estilo; nome: string; abre: string; fecha: string }[] = [
  { id: 'playwright', nome: 'Playwright', abre: "test('segue a regra', async ({ page }) => {", fecha: '});' },
  { id: 'cypress', nome: 'Cypress', abre: "it('segue a regra', () => {", fecha: '});' },
];
const semMovimento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A pessoa completa um teste, e ele roda de verdade na tela do mini sistema: na versão certa e na versão com bug. */
export function EscrevaOTeste({ desafio, partida, comTempo, aoTerminar }: { desafio: Desafio; partida: PartidaDoDia; comTempo: boolean; aoTerminar: (achados: number[], erros: number) => void }) {
  const sistema = SISTEMAS[desafio.sistema];
  const [numero] = desafio.bugs;
  const bug = sistema.bugs[numero];
  const { regra, comeco } = DESAFIOS_DE_TESTE[desafio.sistema][bug.id];
  const Tela = TELAS[desafio.sistema];

  const sons = useJogo((s) => s.config.sons);
  const atualizar = useJogo((s) => s.atualizarPartidaDoDia);
  const estilo = partida.testes?.estilo ?? 'playwright';
  const inicial = escreverComeco(desafio.sistema, comeco, estilo);
  const codigo = partida.testes?.[estilo] ?? inicial;
  const { abre, fecha } = ESTILOS.find((e) => e.id === estilo)!;

  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [desistindo, setDesistindo] = useState(false);
  /** Mudar a chave recomeça o mini sistema do zero. */
  const [rodada, setRodada] = useState({ chave: 0, bugs: SEM_BUGS });
  const [rodando, setRodando] = useState<'certa' | 'bug' | null>(null);
  const terminou = useRef(false);
  const montado = useRef(true);
  const titulo = useRef<HTMLHeadingElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const secaoCodigo = useRef<HTMLElement>(null);
  const secaoSistema = useRef<HTMLElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  /** Última posição do cursor. Antes do primeiro toque no código, os botões escrevem no fim. */
  const cursor = useRef<number | null>(null);

  useEffect(() => {
    montado.current = true;
    titulo.current?.focus({ preventScroll: true });
    return () => {
      montado.current = false;
    };
  }, []);

  function terminar(numeros: number[]) {
    if (terminou.current) return;
    terminou.current = true;
    aoTerminar(numeros, partida.erros);
  }

  const irPara = (onde: 'codigo' | 'sistema') => (onde === 'codigo' ? secaoCodigo : secaoSistema).current?.scrollIntoView();
  const guardar = (texto: string) => atualizar({ testes: { ...partida.testes, estilo, [estilo]: texto } });

  function inserir(e: Elemento) {
    const campo = editor.current;
    if (!campo) return;
    const r = inserirLinha(codigo, Math.min(cursor.current ?? codigo.length, codigo.length), escreverLinha(e, estilo));
    if (r.codigo.length > LIMITE_DE_LETRAS) return;
    // O cursor só pode ir para o lugar certo depois que o texto novo está no campo.
    flushSync(() => guardar(r.codigo));
    campo.focus();
    campo.setSelectionRange(r.cursor, r.cursor);
    cursor.current = r.cursor;
  }

  /** Recomeça o sistema na versão pedida e roda o teste nele, à vista de quem joga. */
  async function rodarNa(versao: 'certa' | 'bug', comandos: Comando[]): Promise<Execucao | null> {
    flushSync(() => {
      setRodando(versao);
      setRodada((r) => ({ chave: r.chave + 1, bugs: versao === 'bug' ? new Set([bug.id]) : SEM_BUGS }));
    });
    const pausaMs = semMovimento() ? 0 : 120;
    await esperar(pausaMs);
    if (!palco.current) return null;
    let marcado: HTMLElement | null = null;
    const desmarcar = () => {
      if (marcado) marcado.style.outline = '';
    };
    const r = await rodarTeste(palco.current, comandos, {
      pausaMs,
      aoMarcar: (el) => {
        desmarcar();
        marcado = el as HTMLElement;
        marcado.style.outline = '3px solid #7c3aed';
      },
    });
    desmarcar();
    return montado.current ? r : null;
  }

  async function rodar() {
    if (rodando) return;
    setDesistindo(false);
    let comandos: Comando[];
    try {
      comandos = lerTeste(codigo, estilo);
    } catch (e) {
      if (!(e instanceof ErroDeSintaxe)) throw e;
      return setAviso({ bom: false, texto: `Linha ${e.linha}: ${e.message}` });
    }
    setAviso(null);
    // Para ver o teste acontecendo.
    irPara('sistema');
    const certa = await rodarNa('certa', comandos);
    if (!certa) return;
    if (!certa.passou) {
      setRodando(null);
      // Elemento não encontrado é erro de escrita: não custa tempo.
      return certa.tipo === 'elemento' ? falhar(`Linha ${certa.linha}: ${certa.motivo}`, false) : falhar(`Falhou na versão certa, na linha ${certa.linha}. ${certa.motivo}`, true);
    }
    const comBug = await rodarNa('bug', comandos);
    if (!comBug) return;
    if (!comBug.passou) {
      atualizar({ achados: [numero] });
      if (sons) somAcerto();
      return terminar([numero]);
    }
    setRodando(null);
    setRodada((r) => ({ chave: r.chave + 1, bugs: SEM_BUGS }));
    falhar('Passou nas duas versões: o bug escapou. Que caso ou valor ficou sem testar?', true);
  }

  function falhar(texto: string, custa: boolean) {
    if (custa) atualizar({ erros: Math.min(100, partida.erros + 1) });
    if (sons) somErro();
    setAviso({ bom: false, texto: `${texto}${custa && comTempo ? ` +${PENALIDADE_MS / 1000} s` : ''}` });
  }

  const fazer = ELEMENTOS[desafio.sistema].filter((e) => e.tipo !== 'texto');
  const conferir = ELEMENTOS[desafio.sistema].filter((e) => e.tipo === 'texto');
  return (
    <div className="grid grid-cols-1 gap-3 pb-44">
      <BarraDeCima partida={partida} comTempo={comTempo} total={1} oQue="bug" emoji="🐞">
        <span className="flex gap-3">
          <button type="button" className="link min-h-10" onClick={() => irPara('codigo')}>
            Código
          </button>
          <button type="button" className="link min-h-10" onClick={() => irPara('sistema')}>
            Sistema
          </button>
        </span>
      </BarraDeCima>
      <section className="cartao grid grid-cols-1 gap-2" aria-labelledby="escreva">
        <h1 id="escreva" ref={titulo} tabIndex={-1} className="text-lg font-extrabold outline-none">
          {sistema.emoji} Escreva um teste para esta regra
        </h1>
        <p className="rounded-2xl border-2 border-limao-400 p-3 font-bold">📋 {sistema.regras[regra]}</p>
        <p className="ajuda">Ele precisa passar na versão certa e falhar na versão com bug, que quebra esta regra.</p>
      </section>

      <section ref={secaoCodigo} className="cartao grid scroll-mt-20 grid-cols-1 gap-3" aria-labelledby="seu-teste">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="seu-teste" className="font-extrabold">
            🧪 Seu teste
          </h2>
          <div role="group" aria-label="Estilo do teste" className="flex gap-1">
            {ESTILOS.map((e) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={e.id === estilo}
                disabled={!!rodando}
                className={`min-h-10 rounded-xl border-2 px-3 font-bold ${e.id === estilo ? 'border-uva-700 bg-uva-700 text-white' : 'border-slate-300 dark:border-slate-600'}`}
                onClick={() => {
                  setAviso(null);
                  cursor.current = null;
                  atualizar({ testes: { ...partida.testes, estilo: e.id } });
                }}
              >
                {e.nome}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 rounded-2xl bg-slate-900 p-3 font-mono text-slate-100 focus-within:outline-3 focus-within:outline-uva-400">
          <span className="text-sm wrap-anywhere text-slate-300">{abre}</span>
          <EditorDeTeste
            ref={editor}
            aria-label="Código do teste"
            aria-describedby="simulacao"
            value={codigo}
            maxLength={LIMITE_DE_LETRAS}
            readOnly={!!rodando}
            onSelect={(e) => (cursor.current = e.currentTarget.selectionStart)}
            onChange={(e) => {
              cursor.current = e.target.selectionStart;
              guardar(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void rodar();
              }
            }}
          />
          <span className="text-sm text-slate-300">{fecha}</span>
        </div>
        <Paleta titulo="Fazer" elementos={fazer} desligada={!!rodando} aoEscolher={inserir} />
        <Paleta titulo="Conferir" elementos={conferir} desligada={!!rodando} aoEscolher={inserir} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="simulacao" className="ajuda">
            É uma simulação: ela entende os comandos mais comuns, e nada do que você escreve sai do navegador.
          </p>
          {codigo !== inicial && (
            <button type="button" className="link min-h-10" disabled={!!rodando} onClick={() => {
                cursor.current = null;
                guardar(inicial);
              }}>
              Voltar ao começo
            </button>
          )}
        </div>
      </section>

      <section ref={secaoSistema} className="cartao grid scroll-mt-20 grid-cols-1 gap-3" aria-labelledby="palco" aria-busy={!!rodando}>
        <div>
          <h2 id="palco" className="font-extrabold">
            {sistema.emoji} {sistema.titulo}
          </h2>
          <p className="ajuda">{rodando ? `▶ Rodando na versão ${rodando === 'certa' ? 'certa' : 'com bug'}…` : 'Esta é a versão certa. Mexa à vontade para ver o que ela mostra.'}</p>
        </div>
        <div ref={palco} data-palco inert={!!rodando}>
          <Tela key={rodada.chave} bugs={rodada.bugs} />
        </div>
      </section>

      <BarraDeBaixo aviso={desistindo ? null : aviso}>
        {desistindo ? (
          <ConfirmarDesistencia pergunta="Desistir? O bug e um teste que pega serão revelados." aoTerminar={() => terminar([])} aoContinuar={() => setDesistindo(false)} />
        ) : (
          <div className="flex items-center justify-between gap-3">
            <button type="button" className="botao-sucesso flex-1" disabled={!!rodando} onClick={() => void rodar()}>
              {rodando ? 'Rodando…' : '▶ Rodar o teste'}
            </button>
            <button type="button" className="link min-h-10 px-2" disabled={!!rodando} onClick={() => setDesistindo(true)}>
              Desistir
            </button>
          </div>
        )}
      </BarraDeBaixo>
    </div>
  );
}

/** Botões que escrevem uma linha de código, com o cursor no lugar do valor. */
function Paleta({ titulo, elementos, desligada, aoEscolher }: { titulo: string; elementos: Elemento[]; desligada: boolean; aoEscolher: (e: Elemento) => void }) {
  const verbo = { campo: '✏️', caixa: '☑️', botao: '👆', lugar: '👆', texto: '🔎' };
  const acao = { campo: 'Preencher', caixa: 'Marcar', botao: 'Clicar em', lugar: 'Clicar em', texto: 'Conferir' };
  return (
    <div role="group" aria-label={`${titulo}: botões que escrevem código`}>
      <p className="text-sm font-extrabold" aria-hidden="true">
        {titulo}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {elementos.map((e) => (
          <button
            key={e.id}
            type="button"
            disabled={desligada}
            className="min-h-9 rounded-lg border-2 border-slate-300 px-2 text-sm font-bold hover:bg-uva-50 dark:border-slate-600 dark:hover:bg-slate-800"
            onClick={() => aoEscolher(e)}
          >
            <span aria-hidden="true">{verbo[e.tipo]} </span>
            <span className="sr-only">{acao[e.tipo]} </span>
            {e.nome}
          </button>
        ))}
      </div>
    </div>
  );
}
