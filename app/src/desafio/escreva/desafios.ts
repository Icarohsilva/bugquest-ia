/**
 * "Escreva o teste": um desafio para cada bug testável (veja BUGS_TESTAVEIS na agenda).
 * A pessoa vê a regra e o começo do teste, nunca o bug.
 */
import type { IdSistemaTestavel } from '../../jogo/agenda';
import type { Passo } from './elementos';

export interface DesafioDeTeste {
  /** Posição da regra na lista de regras do sistema. */
  regra: number;
  /** Passos que já vêm escritos. Sozinhos, não podem entregar o caso que pega o bug. */
  comeco: Passo[];
  /** Um teste que passa na versão certa e falha na versão com bug. */
  solucao: Passo[];
}

const conta = (m: { idade?: string; nome?: string; email?: string; senha?: string; repetir?: string; termos?: boolean } = {}): Passo[] => [
  ['nome', m.nome ?? 'Ana Lima'],
  ['email', m.email ?? 'ana@site.com'],
  ['idade', m.idade ?? '30'],
  ['senha', m.senha ?? 'segredo12'],
  ['repetir', m.repetir ?? m.senha ?? 'segredo12'],
  ...(m.termos === false ? [] : ([['termos']] as Passo[])),
  ['criar'],
];
const cupom = (texto: string): Passo[] => [['cupom', texto], ['aplicar']];
const saque = (valor: string): Passo[] => [['saque', valor], ['sacar']];
const deposito = (valor: string): Passo[] => [['deposito', valor], ['depositar']];
const vezes = (n: number, passo: Passo): Passo[] => Array.from({ length: n }, () => passo);

export const DESAFIOS_DE_TESTE: Record<IdSistemaTestavel, Record<string, DesafioDeTeste>> = {
  cafeteria: {
    'linha-tres': { regra: 0, comeco: [['linha-cafe', 'R$ 10,00']], solucao: [['mais-cafe'], ['linha-cafe', 'R$ 15,00']] },
    minimo: { regra: 1, comeco: [['menos-cafe'], ['quantidade-cafe', '1']], solucao: [['menos-cafe'], ['menos-cafe'], ['quantidade-cafe', '1']] },
    'cupom-minusculo': { regra: 4, comeco: cupom('CAFE10'), solucao: [...cupom('cafe10'), ['aviso-cupom', 'Cupom aplicado']] },
    'cupom-qualquer': { regra: 5, comeco: cupom('CAFE10'), solucao: [...cupom('OUTRO'), ['aviso-cupom', 'Cupom inválido']] },
    desconto: { regra: 4, comeco: cupom('CAFE10'), solucao: [...cupom('CAFE10'), ['desconto', '- R$ 2,20']] },
    entrega: { regra: 6, comeco: [['mais-bolo'], ['subtotal', 'R$ 30,00']], solucao: [...vezes(3, ['mais-bolo']), ['mais-pao'], ['subtotal', 'R$ 50,00'], ['entrega', 'grátis']] },
    total: { regra: 7, comeco: cupom('CAFE10'), solucao: [...cupom('CAFE10'), ['total', 'R$ 25,80']] },
    contador: { regra: 2, comeco: [['mais-pao']], solucao: [['mais-pao'], ['carrinho', '5']] },
  },
  cadastro: {
    'nome-curto': { regra: 0, comeco: conta(), solucao: [...conta({ nome: 'Jo' }), ['aviso-nome', 'pelo menos 3 letras']] },
    'email-ponto': { regra: 1, comeco: conta(), solucao: [...conta({ email: 'ana@site' }), ['aviso-email', 'E-mail inválido']] },
    'idade-minima': { regra: 2, comeco: conta(), solucao: [...conta({ idade: '18' }), ['resultado', 'Conta criada']] },
    'idade-maxima': { regra: 2, comeco: conta(), solucao: [...conta({ idade: '100' }), ['aviso-idade', 'A idade vai de 18 a 99']] },
    'senha-curta': { regra: 3, comeco: conta(), solucao: [...conta({ senha: 'segred1' }), ['aviso-senha', 'Use 8 caracteres ou mais']] },
    repetir: { regra: 4, comeco: conta(), solucao: [...conta({ repetir: 'segredo99' }), ['aviso-repetir', 'As senhas não são iguais']] },
    termos: { regra: 5, comeco: conta(), solucao: [...conta({ termos: false }), ['aviso-termos', 'Aceite os termos']] },
    contador: { regra: 6, comeco: [['sobre', 'oi']], solucao: [['sobre', 'oi tudo'], ['contador', '7/50']] },
  },
  caixa: {
    limite: { regra: 1, comeco: saque('100'), solucao: [...saque('300'), ['mensagem', 'Saque feito']] },
    'saldo-negativo': { regra: 2, comeco: saque('100'), solucao: [...saque('300'), ...saque('200'), ['mensagem', 'Saldo insuficiente']] },
    multiplo: { regra: 1, comeco: saque('100'), solucao: [...saque('25'), ['mensagem', 'Use múltiplos de 10']] },
    notas: { regra: 3, comeco: saque('50'), solucao: [...saque('100'), ['notas', '1x R$ 100']] },
    'deposito-menor': { regra: 5, comeco: deposito('50'), solucao: [...deposito('50'), ['saldo', 'R$ 450,00']] },
    'extrato-ordem': { regra: 6, comeco: saque('100'), solucao: [...saque('100'), ...deposito('50'), ['extrato-topo', 'Depósito']] },
    'extrato-sinal': { regra: 6, comeco: saque('100'), solucao: [...saque('100'), ['extrato', 'Saque - R$ 100,00']] },
    tarifa: { regra: 4, comeco: saque('50'), solucao: [...saque('50'), ...saque('50'), ['tarifas', 'R$ 0,00']] },
  },
  cinema: {
    ocupado: { regra: 0, comeco: [['lugar', 'A1']], solucao: [['lugar', 'A3'], ['mensagem', 'já está ocupado']] },
    desmarcar: { regra: 1, comeco: [['lugar', 'A1'], ['lugares', 'A1']], solucao: [['lugar', 'A1'], ['lugar', 'A1'], ['livres', '19']] },
    'meia-valor': { regra: 5, comeco: [['lugar', 'A1']], solucao: [['lugar', 'A1'], ['mais-meia'], ['valor-meias', 'R$ 15,00']] },
    'meia-maximo': { regra: 5, comeco: [['lugar', 'A1']], solucao: [['lugar', 'A1'], ['mais-meia'], ['mais-meia'], ['quantidade-meias', '1']] },
    vip: { regra: 6, comeco: [['lugar', 'A1']], solucao: [['lugar', 'D1'], ['vip', 'R$ 10,00']] },
    taxa: { regra: 7, comeco: [['lugar', 'A1']], solucao: [['lugar', 'A1'], ['lugar', 'A2'], ['taxa', 'R$ 4,00']] },
    ordem: { regra: 3, comeco: [['lugar', 'A1']], solucao: [['lugar', 'B1'], ['lugar', 'A1'], ['lugares', 'A1, B1']] },
    limpar: { regra: 8, comeco: [['lugar', 'A1'], ['mais-meia']], solucao: [['lugar', 'A1'], ['mais-meia'], ['limpar'], ['quantidade-meias', '0']] },
  },
};
