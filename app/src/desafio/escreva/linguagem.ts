/**
 * Lê um teste em estilo Playwright ou Cypress e devolve uma lista de comandos.
 * Entende só um conjunto pequeno de comandos e NUNCA executa o texto como código.
 */
export type Estilo = 'playwright' | 'cypress';

export interface Alvo {
  por: 'papel' | 'rotulo' | 'texto' | 'testid' | 'css' | 'contem';
  valor: string;
  /** `papel`: nome acessível. */
  nome?: string;
  exato?: boolean;
  /** `contem`: seletor CSS opcional de cy.contains(seletor, texto). */
  seletor?: string;
  /** Qual deles, quando há vários (-1 = último). */
  indice?: number;
}

export type Acao = 'clicar' | 'preencher' | 'digitar' | 'limpar' | 'marcar' | 'desmarcar';
export type Verificacao = 'visivel' | 'existe' | 'texto' | 'contem' | 'quantidade' | 'valor' | 'desligado' | 'ligado' | 'marcado';

export type Comando = { linha: number; alvo: Alvo } & ({ tipo: 'acao'; acao: Acao; valor?: string } | { tipo: 'verificar'; verificacao: Verificacao; nao: boolean; valor?: string | number });

export class ErroDeSintaxe extends Error {
  constructor(
    readonly linha: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

export const LIMITE_DE_LETRAS = 5000;

type Token = { linha: number } & ({ t: 'nome' | 'texto'; v: string } | { t: 'numero'; v: number } | { t: 'sinal'; v: string } | { t: 'fim'; v: '' });

/** Celulares trocam as aspas retas por curvas sozinhos. */
const FECHA: Record<string, string> = { "'": "'", '"': '"', '`': '`', '‘': '’', '’': '’', '“': '”', '”': '”' };

function separar(codigo: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let linha = 1;
  while (i < codigo.length) {
    const c = codigo[i];
    if (c === '\n') linha++;
    if (/\s/.test(c)) i++;
    else if (codigo.startsWith('//', i)) while (i < codigo.length && codigo[i] !== '\n') i++;
    else if (codigo.startsWith('/*', i)) {
      const fim = codigo.indexOf('*/', i + 2);
      if (fim < 0) throw new ErroDeSintaxe(linha, 'O comentário /* não foi fechado com */.');
      linha += codigo.slice(i, fim).split('\n').length - 1;
      i = fim + 2;
    } else if (c in FECHA) {
      let v = '';
      let j = i + 1;
      while (j < codigo.length && codigo[j] !== FECHA[c] && codigo[j] !== '\n') {
        if (codigo[j] === '\\' && j + 1 < codigo.length) j++;
        v += codigo[j++];
      }
      if (codigo[j] !== FECHA[c]) throw new ErroDeSintaxe(linha, 'Um texto entre aspas não foi fechado.');
      tokens.push({ t: 'texto', v, linha });
      i = j + 1;
    } else if (/\d/.test(c)) {
      const v = /^\d+(\.\d+)?/.exec(codigo.slice(i))![0];
      tokens.push({ t: 'numero', v: Number(v), linha });
      i += v.length;
    } else if (/[\p{L}_$]/u.test(c)) {
      const v = /^[\p{L}\p{N}_$]+/u.exec(codigo.slice(i))![0];
      tokens.push({ t: 'nome', v, linha });
      i += v.length;
    } else if ('.,;(){}:'.includes(c)) {
      tokens.push({ t: 'sinal', v: c, linha });
      i++;
    } else if (c === '/') throw new ErroDeSintaxe(linha, 'Expressão regular (/texto/) não funciona nesta simulação. Use um texto entre aspas.');
    else throw new ErroDeSintaxe(linha, `Não entendi o sinal "${c}".`);
  }
  tokens.push({ t: 'fim', v: '', linha });
  return tokens;
}

type Opcoes = Record<string, string | number | boolean>;
type Valor = string | number | boolean | Opcoes | Corrente;
interface Elo {
  nome: string;
  args: Valor[] | null;
  linha: number;
}
interface Corrente {
  elos: Elo[];
}
const ehCorrente = (v: Valor | undefined): v is Corrente => typeof v === 'object' && Array.isArray((v as Corrente).elos);

class Leitor {
  private i = 0;
  private readonly tokens: Token[];
  constructor(codigo: string) {
    this.tokens = separar(codigo);
  }
  get atual() {
    return this.tokens[this.i];
  }
  get acabou() {
    return this.atual.t === 'fim';
  }
  eh(v: string) {
    return this.atual.t === 'sinal' && this.atual.v === v;
  }
  pular(v: string) {
    if (!this.eh(v)) return false;
    this.i++;
    return true;
  }
  /** `falta`: o que dizer que faltou, quando não é o próprio sinal. */
  exigir(v: string, falta = v) {
    if (this.pular(v)) return;
    const { t, v: veio, linha } = this.atual;
    // Quem falta costuma estar no fim da linha anterior.
    throw new ErroDeSintaxe(t === 'fim' || !this.i ? linha : this.tokens[this.i - 1].linha, `Faltou "${falta}"${t === 'fim' ? ' no fim' : ` antes de "${veio}"`}.`);
  }
  nome(): Token & { v: string } {
    const a = this.atual;
    if (a.t !== 'nome') throw new ErroDeSintaxe(a.linha, a.t === 'fim' ? 'O comando ficou pela metade.' : `Não entendi "${a.v}" aqui.`);
    this.i++;
    return a;
  }
  valor(): Valor {
    const a = this.atual;
    if (a.t === 'texto' || a.t === 'numero') {
      this.i++;
      return a.v;
    }
    if (a.t === 'nome' && (a.v === 'true' || a.v === 'false')) {
      this.i++;
      return a.v === 'true';
    }
    if (this.pular('{')) {
      const o: Opcoes = {};
      while (!this.pular('}')) {
        const chave = this.nome();
        this.exigir(':');
        const v = this.valor();
        if (typeof v === 'object') throw new ErroDeSintaxe(chave.linha, `O valor de "${chave.v}" precisa ser um texto, um número, true ou false.`);
        o[chave.v] = v;
        if (!this.eh('}')) this.exigir(',', '}');
      }
      return o;
    }
    if (a.t === 'nome') return this.corrente();
    throw new ErroDeSintaxe(a.linha, a.t === 'fim' ? 'O comando ficou pela metade.' : `Não entendi "${a.v}" aqui. Textos vão entre aspas.`);
  }
  corrente(): Corrente {
    const elos: Elo[] = [];
    do {
      const n = this.nome();
      let args: Valor[] | null = null;
      if (this.pular('(')) {
        args = [];
        while (!this.pular(')')) {
          args.push(this.valor());
          if (!this.eh(')')) this.exigir(',', ')');
        }
      }
      elos.push({ nome: n.v, args, linha: n.linha });
    } while (this.pular('.'));
    return { elos };
  }
}

const texto = (e: Elo, i = 0): string => {
  const v = e.args?.[i];
  if (typeof v !== 'string') throw new ErroDeSintaxe(e.linha, `${e.nome}() precisa de um texto entre aspas.`);
  return v;
};
const numero = (e: Elo, i = 0): number => {
  const v = e.args?.[i];
  if (typeof v !== 'number') throw new ErroDeSintaxe(e.linha, `${e.nome}() precisa de um número, sem aspas.`);
  return v;
};
const opcoes = (e: Elo, i = 1): Opcoes => {
  const v = e.args?.[i];
  if (v === undefined) return {};
  if (typeof v !== 'object' || ehCorrente(v)) throw new ErroDeSintaxe(e.linha, `As opções de ${e.nome}() vão entre chaves, como { exact: true }.`);
  return v;
};
const chamado = (e: Elo) => {
  if (!e.args) throw new ErroDeSintaxe(e.linha, `Faltaram os parênteses em ${e.nome}().`);
  return e;
};
const desconhecido = (e: Elo, onde: string, aceitos: string[]) => new ErroDeSintaxe(e.linha, `${e.nome}() não existe ${onde} desta simulação. Aqui valem: ${aceitos.join(', ')}.`);

function indice(e: Elo): number | null {
  if (e.nome === 'first') return 0;
  if (e.nome === 'last') return -1;
  if (e.nome === 'nth' || e.nome === 'eq') return numero(e);
  return null;
}

// ---------------------------------------------------------------- Playwright

const LOCALIZADORES = ['getByRole', 'getByLabel', 'getByText', 'getByTestId', 'locator'];
const ACOES_PW: Record<string, Acao> = { click: 'clicar', fill: 'preencher', clear: 'limpar', check: 'marcar', uncheck: 'desmarcar' };
const EXPECTS: Record<string, [Verificacao, ('texto' | 'numero')?]> = {
  toBeVisible: ['visivel'],
  toHaveText: ['texto', 'texto'],
  toContainText: ['contem', 'texto'],
  toHaveValue: ['valor', 'texto'],
  toHaveCount: ['quantidade', 'numero'],
  toBeDisabled: ['desligado'],
  toBeEnabled: ['ligado'],
  toBeChecked: ['marcado'],
};

function localizar(e: Elo): Alvo {
  chamado(e);
  const exato = opcoes(e).exact === true;
  switch (e.nome) {
    case 'getByRole': {
      const { name } = opcoes(e);
      if (name !== undefined && typeof name !== 'string') throw new ErroDeSintaxe(e.linha, 'O name de getByRole() precisa ser um texto entre aspas.');
      return { por: 'papel', valor: texto(e), nome: name, exato };
    }
    case 'getByLabel':
      return { por: 'rotulo', valor: texto(e), exato };
    case 'getByText':
      return { por: 'texto', valor: texto(e), exato };
    case 'getByTestId':
      return { por: 'testid', valor: texto(e) };
    case 'locator':
      return { por: 'css', valor: texto(e) };
    default:
      throw desconhecido(e, 'no page', LOCALIZADORES);
  }
}

/** page.getBy...(...).first(): devolve o alvo e o que sobrou da corrente. */
function alvoDaPagina(c: Corrente): { alvo: Alvo; resto: Elo[] } {
  const [pagina, loc, ...resto] = c.elos;
  if (pagina.nome !== 'page' || pagina.args) throw new ErroDeSintaxe(pagina.linha, `Comece por page, como em page.getByLabel('Nome').`);
  if (!loc) throw new ErroDeSintaxe(pagina.linha, 'Faltou dizer qual elemento, como em page.getByLabel(\'Nome\').');
  const alvo = localizar(loc);
  const n = resto.length ? indice(resto[0]) : null;
  if (n !== null) {
    alvo.indice = n;
    resto.shift();
  }
  return { alvo, resto };
}

function lerPlaywright(l: Leitor): Comando[] {
  const { linha } = l.atual;
  const comAwait = l.atual.t === 'nome' && l.atual.v === 'await';
  if (comAwait) l.nome();
  const c = l.corrente();
  const primeiro = c.elos[0];
  if (primeiro.nome === 'cy') throw new ErroDeSintaxe(linha, 'Isto é Cypress. Troque para Cypress ou use os comandos de page.');
  if (!comAwait) throw new ErroDeSintaxe(linha, 'Faltou o await no começo. Sem ele, o Playwright não espera o comando terminar.');

  if (primeiro.nome === 'expect') {
    const dentro = chamado(primeiro).args![0];
    if (!ehCorrente(dentro)) throw new ErroDeSintaxe(linha, `Dentro do expect() vai um elemento, como expect(page.getByTestId('total')).`);
    const { alvo, resto: sobra } = alvoDaPagina(dentro);
    if (sobra.length) throw new ErroDeSintaxe(linha, `Dentro do expect() vai só o elemento, sem .${sobra[0].nome}().`);
    const elos = c.elos.slice(1);
    const nao = elos[0]?.nome === 'not' && !elos[0].args;
    if (nao) elos.shift();
    if (elos.length !== 1) throw new ErroDeSintaxe(linha, 'Depois do expect() vai uma verificação, como .toHaveText(\'...\').');
    const v = EXPECTS[elos[0].nome];
    if (!v) throw desconhecido(elos[0], 'no expect', Object.keys(EXPECTS));
    chamado(elos[0]);
    return [{ linha, tipo: 'verificar', alvo, nao, verificacao: v[0], valor: v[1] === 'texto' ? texto(elos[0]) : v[1] === 'numero' ? numero(elos[0]) : undefined }];
  }

  // A página já está aberta: abrir de novo não muda nada.
  if (primeiro.nome === 'page' && c.elos[1]?.nome === 'goto') return [];
  const { alvo, resto } = alvoDaPagina(c);
  if (!resto.length) throw new ErroDeSintaxe(linha, 'Falta dizer o que fazer com o elemento, como .click(), ou conferir com expect().');
  if (resto.length > 1) throw new ErroDeSintaxe(linha, `Uma ação por linha: separe o .${resto[1].nome}().`);
  const acao = Object.hasOwn(ACOES_PW, resto[0].nome) ? ACOES_PW[resto[0].nome] : null;
  if (!acao) throw desconhecido(resto[0], 'nas ações', Object.keys(ACOES_PW));
  chamado(resto[0]);
  return [{ linha, tipo: 'acao', alvo, acao, valor: acao === 'preencher' ? texto(resto[0]) : undefined }];
}

// ------------------------------------------------------------------- Cypress

const ACOES_CY: Record<string, Acao> = { click: 'clicar', type: 'digitar', clear: 'limpar', check: 'marcar', uncheck: 'desmarcar' };
const SHOULDS: Record<string, [Verificacao, ('texto' | 'numero')?]> = {
  'be.visible': ['visivel'],
  exist: ['existe'],
  'have.text': ['texto', 'texto'],
  'contain.text': ['contem', 'texto'],
  contain: ['contem', 'texto'],
  'have.value': ['valor', 'texto'],
  'have.length': ['quantidade', 'numero'],
  'be.disabled': ['desligado'],
  'be.enabled': ['ligado'],
  'be.checked': ['marcado'],
};

function lerCypress(l: Leitor): Comando[] {
  const { linha } = l.atual;
  const c = l.corrente();
  const [cy, inicio, ...resto] = c.elos;
  if (cy.nome === 'await' || cy.nome === 'page' || cy.nome === 'expect') throw new ErroDeSintaxe(linha, 'Isto é Playwright. Troque para Playwright ou use os comandos de cy.');
  if (cy.nome !== 'cy' || cy.args) throw new ErroDeSintaxe(linha, `Comece por cy, como em cy.contains('Aplicar').`);
  if (!inicio) throw new ErroDeSintaxe(linha, 'Faltou o comando depois de cy, como cy.get(...) ou cy.contains(...).');
  chamado(inicio);
  if (inicio.nome === 'visit') return [];
  let alvo: Alvo;
  if (inicio.nome === 'get') alvo = { por: 'css', valor: texto(inicio) };
  else if (inicio.nome === 'contains') alvo = typeof inicio.args![1] === 'string' ? { por: 'contem', seletor: texto(inicio), valor: texto(inicio, 1) } : { por: 'contem', valor: texto(inicio) };
  else throw desconhecido(inicio, 'no cy', ['get', 'contains']);

  const comandos: Comando[] = [];
  for (const e of resto) {
    chamado(e);
    const n = indice(e);
    if (n !== null) {
      alvo = { ...alvo, indice: n };
      continue;
    }
    if (e.nome === 'should' || e.nome === 'and') {
      const nome = texto(e);
      const nao = nome.startsWith('not.');
      const chave = nao ? nome.slice(4) : nome;
      if (!Object.hasOwn(SHOULDS, chave)) throw new ErroDeSintaxe(e.linha, `'${nome}' não existe no should() desta simulação. Aqui valem: ${Object.keys(SHOULDS).join(', ')}.`);
      const [verificacao, tipo] = SHOULDS[chave];
      if (tipo && e.args![1] === undefined) throw new ErroDeSintaxe(e.linha, `should('${nome}') precisa de um segundo valor, como should('${nome}', ${tipo === 'texto' ? "'...'" : '1'}).`);
      comandos.push({ linha: e.linha, tipo: 'verificar', alvo, nao, verificacao, valor: tipo === 'texto' ? texto(e, 1) : tipo === 'numero' ? numero(e, 1) : undefined });
      continue;
    }
    const acao = Object.hasOwn(ACOES_CY, e.nome) ? ACOES_CY[e.nome] : null;
    if (!acao) throw desconhecido(e, 'depois do cy', [...Object.keys(ACOES_CY), 'should', 'first', 'last', 'eq']);
    const valor = acao === 'digitar' ? texto(e) : undefined;
    if (valor === '') throw new ErroDeSintaxe(e.linha, 'O type() não aceita texto vazio. Para esvaziar o campo, use clear().');
    if (valor?.includes('{')) throw new ErroDeSintaxe(e.linha, 'Teclas especiais, como {enter}, não funcionam nesta simulação. Clique no botão.');
    comandos.push({ linha: e.linha, tipo: 'acao', alvo, acao, valor });
  }
  // cy.contains('x') sozinho já falha quando não acha nada.
  return comandos.length ? comandos : [{ linha, tipo: 'verificar', alvo, nao: false, verificacao: 'existe' }];
}

/** Lança `ErroDeSintaxe` quando não entende. */
export function lerTeste(codigo: string, estilo: Estilo): Comando[] {
  if (codigo.length > LIMITE_DE_LETRAS) throw new ErroDeSintaxe(1, 'O teste ficou grande demais.');
  const embrulho = /^[ \t]*(test|it|describe)\s*[(.]/m.exec(codigo);
  if (embrulho) throw new ErroDeSintaxe(codigo.slice(0, embrulho.index).split('\n').length, `Escreva só as linhas de dentro do teste: o ${embrulho[1]}(...) já está pronto.`);
  const l = new Leitor(codigo);
  const comandos: Comando[] = [];
  while (!l.acabou) {
    if (l.pular(';')) continue;
    const { linha } = l.atual;
    comandos.push(...(estilo === 'playwright' ? lerPlaywright(l) : lerCypress(l)));
    if (!l.pular(';') && !l.acabou && l.atual.linha === linha) throw new ErroDeSintaxe(linha, `Não entendi "${l.atual.v}" no fim da linha.`);
  }
  if (!comandos.some((c) => c.tipo === 'verificar')) throw new ErroDeSintaxe(l.atual.linha, `Seu teste não confere nada. Falta ${estilo === 'playwright' ? 'um expect()' : 'um should()'}.`);
  return comandos;
}
