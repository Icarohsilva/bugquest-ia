/** Roda os comandos lidos por linguagem.ts na tela de um mini sistema, como o Playwright e o Cypress fariam. */
import type { Alvo, Comando } from './linguagem';

export type Execucao =
  | { passou: true }
  /** `tipo`: a conferência não bateu, ou o elemento não existe (ou há mais de um). */
  | { passou: false; tipo: 'verificacao' | 'elemento'; linha: number; motivo: string };

/** Espaços iguais, e sinais difíceis de digitar viram os do teclado (− vira -, × vira x). */
export const normalizar = (t: string) => t.replace(/\s+/g, ' ').replace(/[−–]/g, '-').replace(/×/g, 'x').trim();

const bate = (tem: string, quer: string, exato?: boolean) => {
  const a = normalizar(tem);
  const b = normalizar(quer);
  return exato ? a === b : a.toLowerCase().includes(b.toLowerCase());
};

/** Texto que entra no nome acessível: pula o que está escondido do leitor de tela. */
function textoAcessivel(el: Element): string {
  return [...el.childNodes].map((n) => (n instanceof Element ? (n.getAttribute('aria-hidden') === 'true' ? '' : (n.getAttribute('aria-label') ?? textoAcessivel(n))) : (n.textContent ?? ''))).join('');
}

const temRotulo = (el: Element): el is HTMLInputElement => 'labels' in el;

function rotulos(el: Element): string[] {
  const aria = el.getAttribute('aria-label');
  if (aria !== null) return [aria];
  return temRotulo(el) && el.labels ? [...el.labels].map((l) => l.textContent ?? '') : [];
}

const NOME_PELO_CONTEUDO = new Set(['button', 'link', 'heading', 'checkbox']);

function papelDe(el: Element): string | null {
  const declarado = el.getAttribute('role');
  if (declarado) return declarado;
  switch (el.tagName) {
    case 'BUTTON':
      return 'button';
    case 'A':
      return el.hasAttribute('href') ? 'link' : null;
    case 'INPUT':
      return (el as HTMLInputElement).type === 'checkbox' ? 'checkbox' : 'textbox';
    case 'UL':
    case 'OL':
      return 'list';
    case 'LI':
      return 'listitem';
    case 'P':
      return 'paragraph';
    default:
      return /^H[1-6]$/.test(el.tagName) ? 'heading' : null;
  }
}

const nomeAcessivel = (el: Element, papel: string) => rotulos(el)[0] ?? (NOME_PELO_CONTEUDO.has(papel) ? textoAcessivel(el) : '');

/** Os elementos menores que contêm o texto: quem tem um filho que também contém fica de fora. */
const menores = (els: Element[], tem: (el: Element) => boolean) => els.filter((el) => tem(el) && ![...el.children].some(tem));

export function procurar(raiz: Element, alvo: Alvo): Element[] {
  const todos = [...raiz.querySelectorAll('*')];
  let achados: Element[];
  switch (alvo.por) {
    case 'papel':
      achados = todos.filter((el) => papelDe(el) === alvo.valor && (alvo.nome === undefined || bate(nomeAcessivel(el, alvo.valor), alvo.nome, alvo.exato)));
      break;
    case 'rotulo':
      achados = todos.filter((el) => rotulos(el).some((r) => bate(r, alvo.valor, alvo.exato)));
      break;
    case 'testid':
      achados = todos.filter((el) => el.getAttribute('data-testid') === alvo.valor);
      break;
    case 'texto':
      achados = menores(todos, (el) => bate(el.textContent ?? '', alvo.valor, alvo.exato));
      break;
    case 'contem': {
      const tem = (el: Element) => normalizar(el.textContent ?? '').includes(normalizar(alvo.valor));
      // O Cypress devolve só o primeiro, e prefere o botão ou o link em volta do texto.
      const [primeiro] = alvo.seletor ? porCss(raiz, alvo.seletor).filter(tem) : menores(todos, tem);
      const emVolta = !alvo.seletor && primeiro?.closest('button, a, label');
      achados = primeiro ? [emVolta && raiz.contains(emVolta) ? emVolta : primeiro] : [];
      break;
    }
    case 'css':
      achados = porCss(raiz, alvo.valor);
      break;
  }
  if (alvo.indice === undefined) return achados;
  const um = achados.at(alvo.indice);
  return um ? [um] : [];
}

function porCss(raiz: Element, seletor: string): Element[] {
  try {
    return [...raiz.querySelectorAll(seletor)];
  } catch {
    return [];
  }
}

export function descreverAlvo(a: Alvo): string {
  if (a.por === 'papel') return `${a.valor}${a.nome === undefined ? '' : ` "${a.nome}"`}`;
  return `"${a.valor}"`;
}

const visivel = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const desligado = (el: Element) => el.matches(':disabled');

function escreverNo(el: HTMLInputElement, valor: string) {
  // O React só percebe a mudança se ela passar pelo setter original do navegador.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, valor);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

class Falha extends Error {
  constructor(
    readonly tipo: 'verificacao' | 'elemento',
    mensagem: string,
  ) {
    super(mensagem);
  }
}

function unico(raiz: Element, alvo: Alvo): Element {
  const els = procurar(raiz, alvo);
  if (!els.length) throw new Falha('elemento', `Não achei ${descreverAlvo(alvo)} na tela.`);
  if (els.length > 1) throw new Falha('elemento', `Achei ${els.length} elementos para ${descreverAlvo(alvo)}. Escolha um só.`);
  return els[0];
}

function rodarComando(raiz: Element, c: Comando, ehVisivel: (el: Element) => boolean, marcar: (el: Element) => void) {
  if (c.tipo === 'acao') {
    const el = unico(raiz, c.alvo);
    marcar(el);
    if (desligado(el)) throw new Falha('elemento', `${descreverAlvo(c.alvo)} está desligado.`);
    if (c.acao === 'clicar') return (el as HTMLElement).click();
    if (!(el instanceof HTMLInputElement)) throw new Falha('elemento', `${descreverAlvo(c.alvo)} não é um campo.`);
    const caixa = el.type === 'checkbox';
    if (c.acao === 'marcar' || c.acao === 'desmarcar') {
      if (!caixa) throw new Falha('elemento', `${descreverAlvo(c.alvo)} não é uma caixa de marcar.`);
      if (el.checked !== (c.acao === 'marcar')) el.click();
      return;
    }
    if (caixa) throw new Falha('elemento', `${descreverAlvo(c.alvo)} é uma caixa de marcar: use check().`);
    return escreverNo(el, c.acao === 'limpar' ? '' : c.acao === 'digitar' ? el.value + c.valor : c.valor!);
  }

  const els = procurar(raiz, c.alvo);
  const nome = descreverAlvo(c.alvo);
  const conferir = (ok: boolean, esperado: string, veio: string) => {
    if (ok === c.nao) throw new Falha('verificacao', `Esperava ${c.nao ? 'que não fosse ' : ''}${esperado}, e veio ${veio}.`);
  };
  if (c.verificacao === 'quantidade') return conferir(els.length === c.valor, `${c.valor}`, `${els.length}`);
  if (c.verificacao === 'existe') return conferir(els.length > 0, `${nome} na tela`, els.length ? 'o elemento' : 'nada');
  if (c.verificacao === 'visivel' && !els.length) return conferir(false, `${nome} visível`, 'nada');
  const el = unico(raiz, c.alvo);
  marcar(el);
  const tem = normalizar(el.textContent ?? '');
  const quer = normalizar(String(c.valor ?? ''));
  switch (c.verificacao) {
    case 'visivel':
      return conferir(ehVisivel(el), `${nome} visível`, ehVisivel(el) ? 'visível' : 'escondido');
    case 'texto':
      return conferir(tem === quer, `"${quer}"`, `"${tem}"`);
    case 'contem':
      return conferir(tem.includes(quer), `um texto com "${quer}"`, `"${tem}"`);
    case 'valor': {
      const v = el instanceof HTMLInputElement ? el.value : '';
      return conferir(v === String(c.valor), `"${c.valor}"`, `"${v}"`);
    }
    case 'desligado':
    case 'ligado':
      return conferir(desligado(el) === (c.verificacao === 'desligado'), `${nome} ${c.verificacao}`, desligado(el) ? 'desligado' : 'ligado');
    case 'marcado':
      return conferir(el instanceof HTMLInputElement && el.checked, `${nome} com a caixa marcada`, 'outra situação');
  }
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface ComoRodar {
  /** Pausa entre os comandos, para dar para ver o teste acontecendo. */
  pausaMs?: number;
  aoMarcar?: (el: Element) => void;
  /** Trocado nos testes: o jsdom não desenha a página. */
  ehVisivel?: (el: Element) => boolean;
}

export async function rodarTeste(raiz: Element, comandos: Comando[], { pausaMs = 0, aoMarcar = () => {}, ehVisivel = visivel }: ComoRodar = {}): Promise<Execucao> {
  for (const c of comandos) {
    try {
      rodarComando(raiz, c, ehVisivel, aoMarcar);
    } catch (e) {
      if (!(e instanceof Falha)) throw e;
      return { passou: false, tipo: e.tipo, linha: c.linha, motivo: e.message };
    }
    await esperar(pausaMs);
  }
  return { passou: true };
}
