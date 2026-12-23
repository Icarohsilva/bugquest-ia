import type { Bugs, Sistema } from '../tipos';

export const caixa: Sistema = {
  id: 'caixa',
  titulo: 'Caixa eletrônico',
  emoji: '🏧',
  resumo: 'Saque, deposite e confira o saldo, as notas e o extrato.',
  regras: [
    'O saldo começa em R$ 400,00.',
    'Saque: só múltiplos de 10, de R$ 10 até R$ 300 por vez (300 pode).',
    'O saque, mais a tarifa, não pode passar do saldo.',
    'O caixa entrega o menor número possível de notas de 100, 50, 20 e 10.',
    'Os 2 primeiros saques são grátis. A partir do 3º, cada um tem tarifa de R$ 2,00.',
    'Depósito: qualquer valor inteiro maior que zero, somado por completo.',
    'O extrato mostra o mais recente em cima, com − nos saques e + nos depósitos.',
    'O botão 👁 esconde e mostra o saldo.',
  ],
  bugs: [
    { id: 'limite', alvo: 'saque', frase: 'Recusa um saque de exatos R$ 300', explicacao: 'O limite inclui o 300. Era o valor exato que falhava.' },
    { id: 'saldo-negativo', alvo: 'saque', frase: 'Deixa sacar mais do que o saldo', explicacao: 'O saque deveria ser recusado quando passa do saldo.' },
    { id: 'multiplo', alvo: 'saque', frase: 'Aceita um valor que não é múltiplo de 10', explicacao: 'Um saque de R$ 25 deveria ser recusado: não há notas para ele.' },
    { id: 'notas', alvo: 'notas', frase: 'Entrega mais notas do que precisa', explicacao: 'O caixa nunca usava a nota de 100. Para R$ 100, saíam duas de 50.' },
    { id: 'deposito-menor', alvo: 'saldo', frase: 'O depósito entra com valor menor', explicacao: 'O saldo subia R$ 1 a menos que o valor depositado.' },
    { id: 'deposito-zero', alvo: 'deposito', frase: 'Aceita depósito de valor zero', explicacao: 'O depósito precisa ser maior que zero.' },
    { id: 'extrato-ordem', alvo: 'extrato', frase: 'O extrato mostra o mais antigo em cima', explicacao: 'O lançamento mais recente deveria vir primeiro. Só dá para ver com dois lançamentos.' },
    { id: 'extrato-sinal', alvo: 'extrato', frase: 'O saque aparece com sinal de +', explicacao: 'Saques deveriam aparecer com −.' },
    { id: 'tarifa', alvo: 'tarifa', frase: 'A tarifa já é cobrada no 2º saque', explicacao: 'Os 2 primeiros saques são grátis. A tarifa só entra no 3º.' },
    { id: 'esconder', alvo: 'saldo', frase: 'O botão 👁 não esconde o saldo', explicacao: 'O botão mudava de estado, mas o valor continuava na tela.' },
  ],
};

export interface Lancamento {
  tipo: 'saque' | 'deposito';
  valor: number;
}

export interface EstadoCaixa {
  saldo: number;
  saques: number;
  tarifas: number;
  lancamentos: Lancamento[];
  notas: { nota: number; quantidade: number }[];
  mensagem: string;
  escondido: boolean;
}

export const CAIXA_INICIAL: EstadoCaixa = { saldo: 400, saques: 0, tarifas: 0, lancamentos: [], notas: [], mensagem: '', escondido: false };

export function separarNotas(valor: number, bugs: Bugs): EstadoCaixa['notas'] {
  let resto = valor;
  const notas: EstadoCaixa['notas'] = [];
  for (const nota of bugs.has('notas') ? [50, 20, 10] : [100, 50, 20, 10]) {
    const quantidade = Math.floor(resto / nota);
    if (quantidade > 0) notas.push({ nota, quantidade });
    resto -= quantidade * nota;
  }
  return notas;
}

const recusar = (e: EstadoCaixa, mensagem: string): EstadoCaixa => ({ ...e, mensagem, notas: [] });

export function sacar(e: EstadoCaixa, valor: number, bugs: Bugs): EstadoCaixa {
  if (!Number.isInteger(valor) || valor < 10) return recusar(e, '❌ O saque mínimo é R$ 10.');
  if (valor % 10 !== 0 && !bugs.has('multiplo')) return recusar(e, '❌ Use múltiplos de 10.');
  if (bugs.has('limite') ? valor >= 300 : valor > 300) return recusar(e, '❌ Valor acima do limite por saque.');
  const tarifa = e.saques >= (bugs.has('tarifa') ? 1 : 2) ? 2 : 0;
  if (valor + tarifa > e.saldo && !bugs.has('saldo-negativo')) return recusar(e, '❌ Saldo insuficiente.');
  return {
    ...e,
    saldo: e.saldo - valor - tarifa,
    saques: e.saques + 1,
    tarifas: e.tarifas + tarifa,
    lancamentos: [...e.lancamentos, { tipo: 'saque', valor }],
    notas: separarNotas(valor, bugs),
    mensagem: '✅ Saque feito.',
  };
}

export function depositar(e: EstadoCaixa, valor: number, bugs: Bugs): EstadoCaixa {
  const minimo = bugs.has('deposito-zero') ? 0 : 1;
  if (!Number.isInteger(valor) || valor < minimo) return recusar(e, '❌ Digite um valor inteiro maior que zero.');
  if (valor > 10_000) return recusar(e, '❌ Para testar aqui, use até R$ 10.000.');
  return {
    ...e,
    saldo: e.saldo + (bugs.has('deposito-menor') && valor > 0 ? valor - 1 : valor),
    lancamentos: [...e.lancamentos, { tipo: 'deposito', valor }],
    notas: [],
    mensagem: '✅ Depósito feito.',
  };
}

const reais = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

export function verExtrato(e: EstadoCaixa, bugs: Bugs): string[] {
  const linhas = e.lancamentos.map((l) => (l.tipo === 'deposito' ? `Depósito + ${reais(l.valor)}` : `Saque ${bugs.has('extrato-sinal') ? '+' : '−'} ${reais(l.valor)}`));
  return bugs.has('extrato-ordem') ? linhas : linhas.reverse();
}

export function verSaldo(e: EstadoCaixa, bugs: Bugs): string {
  return e.escondido && !bugs.has('esconder') ? 'R$ •••' : reais(e.saldo);
}
