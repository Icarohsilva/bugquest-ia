import { describe, expect, it } from 'vitest';
import { BUGS_POR_SISTEMA, SISTEMAS_DO_DIA, type IdSistema } from '../../jogo/agenda';
import { SEM_BUGS, type Bugs } from '../tipos';
import { contarSobre, DADOS_VAZIOS, validarCadastro, type DadosCadastro } from './cadastro';
import { calcularConta, cupomValido, ITENS_INICIAIS, mudarQuantidade, valorDaEntrega, valorDaLinha } from './cafeteria';
import { CAIXA_INICIAL, depositar, sacar, separarNotas, verExtrato, verSaldo } from './caixa';
import { CINEMA_INICIAL, clicarLugar, limparCinema, mudarMeias, OCUPADOS_CINEMA, resumoCinema } from './cinema';
import { ESTRELA_INICIAL, jogarCasa, novoJogoEstrela, sortearCasas, type Casa } from './estrela';
import { SISTEMAS } from './index';
import { moverRobo, pecaEm, portaAberta, recomecarRobo, ROBO_INICIAL, type Direcao, type EstadoRobo } from './robo';

/** Para cada bug, uma checagem que devolve true quando o comportamento errado aparece. */
type Provas = Record<string, (b: Bugs) => boolean>;

const item = (quantidade: number) => ({ ...ITENS_INICIAIS[0], quantidade });
const bom: DadosCadastro = { ...DADOS_VAZIOS, nome: 'Ana Lima', email: 'ana@site.com', idade: '30', senha: 'segredo12', repetir: 'segredo12', termos: true };
const erro = (mudanca: Partial<DadosCadastro>, campo: keyof ReturnType<typeof validarCadastro>, b: Bugs) => validarCadastro({ ...bom, ...mudanca }, b)[campo] !== null;
const partida = (casas: Casa[], b: Bugs, inicio = ESTRELA_INICIAL) => casas.reduce((e, c) => jogarCasa(e, c, b), inicio);
const lugares = (ids: string[], b: Bugs) => ids.reduce((e, l) => clicarLugar(e, l, b), CINEMA_INICIAL);
const andar = (passos: Direcao[], b: Bugs, inicio = ROBO_INICIAL) => passos.reduce((e, p) => moverRobo(e, p, b), inicio);

const PROVAS: Record<IdSistema, Provas> = {
  cafeteria: {
    'linha-tres': (b) => valorDaLinha(item(3), b) !== 1500,
    minimo: (b) => mudarQuantidade([item(1)], 'cafe', -1, b)[0].quantidade < 1,
    maximo: (b) => mudarQuantidade([item(10)], 'cafe', 1, b)[0].quantidade > 10,
    subtotal: (b) => {
      const c = calcularConta(ITENS_INICIAIS, false, b);
      return c.subtotal !== c.linhas.reduce((s, v) => s + v, 0);
    },
    'cupom-minusculo': (b) => !cupomValido('cafe10', b),
    'cupom-qualquer': (b) => cupomValido('OUTRO', b),
    desconto: (b) => {
      const c = calcularConta(ITENS_INICIAIS, true, b);
      return c.desconto !== c.subtotal * 0.1;
    },
    entrega: (b) => valorDaEntrega(5000, b) !== 0,
    total: (b) => {
      const c = calcularConta(ITENS_INICIAIS, true, b);
      return c.total !== c.subtotal - c.desconto + c.entrega;
    },
    contador: (b) => calcularConta(ITENS_INICIAIS, false, b).unidades !== 4,
  },
  cadastro: {
    'nome-curto': (b) => !erro({ nome: 'Jo' }, 'nome', b),
    'nome-espacos': (b) => !erro({ nome: '    ' }, 'nome', b),
    'email-ponto': (b) => !erro({ email: 'ana@site' }, 'email', b),
    'idade-minima': (b) => erro({ idade: '18' }, 'idade', b),
    'idade-maxima': (b) => !erro({ idade: '100' }, 'idade', b),
    'senha-numero': (b) => !erro({ senha: 'segredinho' }, 'senha', b),
    'senha-curta': (b) => !erro({ senha: 'abcdef1' }, 'senha', b),
    repetir: (b) => !erro({ repetir: 'outra' }, 'repetir', b),
    termos: (b) => !erro({ termos: false }, 'termos', b),
    contador: (b) => contarSobre('oi tudo', b) !== 7,
  },
  estrela: {
    'estrela-valor': (b) => partida(['estrela'], b).pontos !== 50,
    'bomba-pontos': (b) => partida(['azul', 'bomba'], b).pontos !== 10,
    'bomba-vidas': (b) => partida(['bomba'], b).vidas !== 2,
    'vazia-vida': (b) => partida(['vazia'], b).vidas !== 3,
    'bomba-sequencia': (b) => partida(['azul', 'bomba'], b).sequencia !== 0,
    bonus: (b) => partida(['azul', 'azul', 'azul'], b).pontos !== 50,
    jogadas: (b) => partida(Array(7).fill('azul'), b).acabou,
    'sem-vidas': (b) => {
      const e = partida(['bomba', 'bomba', 'bomba'], b);
      return e.vidas === 0 && !e.acabou;
    },
    recorde: (b) => {
      const boa = partida(Array(8).fill('azul'), b);
      return partida(Array(8).fill('vazia'), b, { ...ESTRELA_INICIAL, recorde: boa.recorde }).recorde < boa.recorde;
    },
    'novo-jogo': (b) => novoJogoEstrela(partida(['azul'], b), b).pontos !== 0,
  },
  caixa: {
    limite: (b) => sacar(CAIXA_INICIAL, 300, b).saques === 0,
    'saldo-negativo': (b) => sacar({ ...CAIXA_INICIAL, saldo: 100 }, 200, b).saques === 1,
    multiplo: (b) => sacar(CAIXA_INICIAL, 25, b).saques === 1,
    notas: (b) => separarNotas(100, b).reduce((s, n) => s + n.quantidade, 0) !== 1,
    'deposito-menor': (b) => depositar(CAIXA_INICIAL, 50, b).saldo !== 450,
    'deposito-zero': (b) => depositar(CAIXA_INICIAL, 0, b).lancamentos.length === 1,
    'extrato-ordem': (b) => !verExtrato(depositar(sacar(CAIXA_INICIAL, 10, b), 20, b), b)[0].startsWith('Depósito'),
    'extrato-sinal': (b) => verExtrato(sacar(CAIXA_INICIAL, 10, b), b)[0].includes('+'),
    tarifa: (b) => sacar(sacar(CAIXA_INICIAL, 10, b), 10, b).tarifas !== 0,
    esconder: (b) => verSaldo({ ...CAIXA_INICIAL, escondido: true }, b).includes('400'),
  },
  robo: {
    // (1,0) -> direita é parede
    parede: (b) => andar(['baixo', 'direita'], b).coluna === 1,
    borda: (b) => andar(['baixo', 'esquerda'], b).coluna === 4,
    // Para cima, na primeira linha, sempre bate.
    bater: (b) => andar(['cima'], b).energia !== 10,
    'bateria-valor': (b) => andar(['direita'], b, { ...ROBO_INICIAL, energia: 4 }).energia !== 8,
    'bateria-fica': (b) => pecaEm(andar(['direita'], b), 0, 1) === 'b',
    'energia-maxima': (b) => andar(['direita'], b).energia > 10,
    porta: (b) => portaAberta({ ...ROBO_INICIAL, diamantes: 2 }, b),
    recomecar: (b) => recomecarRobo({ ...ROBO_INICIAL, energia: 4 }, b).energia !== 10,
    passos: (b) => andar(['baixo'], b).passos !== 1,
    'sem-energia': (b) => andar(['baixo'], b, { ...ROBO_INICIAL, energia: 0 }).linha === 1,
  },
  cinema: {
    ocupado: (b) => lugares([OCUPADOS_CINEMA[0]], b).escolhidos.length === 1,
    desmarcar: (b) => lugares(['A1', 'A1'], b).escolhidos.length === 1,
    maximo: (b) => lugares(['A1', 'A2', 'A4', 'A5', 'A6', 'B1'], b).escolhidos.length > 5,
    'meia-valor': (b) => resumoCinema(mudarMeias(lugares(['A1'], b), 1, b), b).valorMeias !== 15,
    'meia-maximo': (b) => mudarMeias({ ...CINEMA_INICIAL, meias: 0 }, 1, b).meias > 0,
    vip: (b) => resumoCinema(lugares(['D1'], b), b).vip !== 10,
    taxa: (b) => resumoCinema(lugares(['A1', 'A2', 'B1'], b), b).taxa !== 6,
    ordem: (b) => resumoCinema(lugares(['B1', 'A1'], b), b).lista[0] !== 'A1',
    livres: (b) => resumoCinema(CINEMA_INICIAL, b).livres !== 19,
    limpar: (b) => limparCinema(mudarMeias(lugares(['A1'], b), 1, b), b).meias !== 0,
  },
};

describe.each(SISTEMAS_DO_DIA)('sistema %s', (id) => {
  const sistema = SISTEMAS[id];
  const ids = sistema.bugs.map((b) => b.id);
  const aparecem = (b: Bugs) => ids.filter((bug) => PROVAS[id][bug](b));

  it('tem 10 bugs diferentes, com frases diferentes e uma prova para cada um', () => {
    expect(sistema.id).toBe(id);
    expect(ids).toHaveLength(BUGS_POR_SISTEMA);
    expect(new Set(ids).size).toBe(BUGS_POR_SISTEMA);
    expect(new Set(sistema.bugs.map((b) => b.frase)).size).toBe(BUGS_POR_SISTEMA);
    expect(Object.keys(PROVAS[id]).sort()).toEqual([...ids].sort());
  });

  it('segue todas as regras com os bugs desligados', () => {
    expect(aparecem(SEM_BUGS)).toEqual([]);
  });

  it('em qualquer trio, aparecem os 3 bugs ligados e nenhum outro', () => {
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++)
        for (let k = j + 1; k < ids.length; k++) {
          const trio = [ids[i], ids[j], ids[k]];
          expect(aparecem(new Set(trio)), trio.join(' + ')).toEqual(trio);
        }
  });
});

describe('detalhes dos sistemas', () => {
  it('o robô consegue pegar os 3 diamantes e chegar à porta com a energia que tem', () => {
    const chave = (e: EstadoRobo) => `${e.linha},${e.coluna},${e.energia},${e.pegos.join('|')}`;
    const vistos = new Set<string>();
    let fronteira: EstadoRobo[] = [ROBO_INICIAL];
    let venceu = false;
    while (fronteira.length && !venceu) {
      const proximos: EstadoRobo[] = [];
      for (const e of fronteira)
        for (const d of ['cima', 'baixo', 'esquerda', 'direita'] as const) {
          const n = moverRobo(e, d, SEM_BUGS);
          if (vistos.has(chave(n))) continue;
          vistos.add(chave(n));
          if (n.linha === 4 && n.coluna === 4 && portaAberta(n, SEM_BUGS)) venceu = true;
          proximos.push(n);
        }
      fronteira = proximos;
    }
    expect(venceu).toBe(true);
  });

  it('dá para chegar ao subtotal de exatos R$ 50,00 na cafeteria, com ou sem o bug da linha', () => {
    for (const b of [SEM_BUGS, new Set(['linha-tres'])]) {
      let achou = false;
      for (let c = 1; c <= 10; c++) for (let f = 1; f <= 10; f++) for (let p = 1; p <= 10; p++) if (calcularConta(ITENS_INICIAIS.map((i, n) => ({ ...i, quantidade: [c, f, p][n] })), false, b).subtotal === 5000) achou = true;
      expect(achou).toBe(true);
    }
  });

  it('o tabuleiro do Pega-Estrela sempre tem as mesmas peças', () => {
    expect(sortearCasas(Math.random).sort()).toEqual(['azul', 'azul', 'azul', 'bomba', 'bomba', 'estrela', 'vazia', 'vazia', 'vazia']);
  });
});
