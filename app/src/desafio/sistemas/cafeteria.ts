import type { Bugs, Sistema } from '../tipos';

export const cafeteria: Sistema = {
  id: 'cafeteria',
  titulo: 'Carrinho da cafeteria',
  emoji: '☕',
  resumo: 'Mexa nas quantidades, use o cupom e confira a conta.',
  regras: [
    'Cada linha mostra o preço vezes a quantidade.',
    'A quantidade de cada item vai de 1 a 10.',
    'O número no carrinho 🛒 é a soma das unidades.',
    'O subtotal é a soma de todas as linhas.',
    'O cupom CAFE10 dá 10% de desconto no subtotal. Maiúsculas ou minúsculas, tanto faz.',
    'Qualquer outro cupom é recusado.',
    'A entrega custa R$ 6,00 e é grátis a partir de R$ 50,00 de subtotal (50,00 já vale).',
    'Total = subtotal − desconto + entrega.',
  ],
  bugs: [
    { id: 'linha-tres', alvo: 'itens', frase: 'A partir de 3 unidades, a linha cobra uma a menos', explicacao: 'A linha deveria ser preço × quantidade. Com 3 ou mais unidades, uma saía de graça.' },
    { id: 'minimo', alvo: 'itens', frase: 'A quantidade pode chegar a zero', explicacao: 'O mínimo é 1. Teste sempre um passo abaixo do limite.' },
    { id: 'maximo', alvo: 'itens', frase: 'A quantidade passa de 10', explicacao: 'O máximo é 10. Teste sempre um passo acima do limite.' },
    { id: 'subtotal', alvo: 'subtotal', frase: 'O subtotal deixa um item de fora', explicacao: 'O subtotal deveria somar todas as linhas, mas esquecia a última.' },
    { id: 'cupom-minusculo', alvo: 'cupom', frase: 'Recusa o cupom certo em letras minúsculas', explicacao: 'A regra aceita cafe10 e CAFE10. Só a versão em maiúsculas funcionava.' },
    { id: 'cupom-qualquer', alvo: 'cupom', frase: 'Aceita um cupom que não existe', explicacao: 'Só CAFE10 vale. Qualquer texto dava desconto.' },
    { id: 'desconto', alvo: 'desconto', frase: 'O desconto é maior que 10%', explicacao: 'O desconto deveria ser 10% do subtotal, mas saía 20%.' },
    { id: 'entrega', alvo: 'entrega', frase: 'Com subtotal de exatos R$ 50,00, a entrega ainda é cobrada', explicacao: 'A regra diz "a partir de R$ 50,00". O valor exato do limite é onde esse erro mora.' },
    { id: 'total', alvo: 'total', frase: 'O total não soma a entrega', explicacao: 'Total = subtotal − desconto + entrega. A entrega ficava de fora.' },
    { id: 'contador', alvo: 'carrinho', frase: 'O carrinho conta os tipos de item, e não as unidades', explicacao: 'Com 2 cafés, 1 bolo e 1 pão de queijo, o carrinho deveria mostrar 4.' },
  ],
};

export interface ItemCafeteria {
  id: string;
  nome: string;
  preco: number;
  quantidade: number;
}

export const ITENS_INICIAIS: ItemCafeteria[] = [
  { id: 'cafe', nome: 'Café', preco: 500, quantidade: 2 },
  { id: 'bolo', nome: 'Fatia de bolo', preco: 800, quantidade: 1 },
  { id: 'pao', nome: 'Pão de queijo', preco: 400, quantidade: 1 },
];

export function mudarQuantidade(itens: ItemCafeteria[], id: string, passo: 1 | -1, bugs: Bugs): ItemCafeteria[] {
  const min = bugs.has('minimo') ? 0 : 1;
  const max = bugs.has('maximo') ? 99 : 10;
  return itens.map((i) => (i.id === id ? { ...i, quantidade: Math.min(max, Math.max(min, i.quantidade + passo)) } : i));
}

export function valorDaLinha(item: ItemCafeteria, bugs: Bugs): number {
  const cobradas = bugs.has('linha-tres') && item.quantidade >= 3 ? item.quantidade - 1 : item.quantidade;
  return item.preco * cobradas;
}

export function cupomValido(texto: string, bugs: Bugs): boolean {
  const cupom = texto.trim();
  if (!cupom) return false;
  if (cupom.toUpperCase() === 'CAFE10') return cupom === 'CAFE10' || !bugs.has('cupom-minusculo');
  return bugs.has('cupom-qualquer');
}

export function valorDaEntrega(subtotal: number, bugs: Bugs): number {
  const gratis = bugs.has('entrega') ? subtotal > 5000 : subtotal >= 5000;
  return gratis ? 0 : 600;
}

export function calcularConta(itens: ItemCafeteria[], comCupom: boolean, bugs: Bugs) {
  const linhas = itens.map((i) => valorDaLinha(i, bugs));
  const subtotal = (bugs.has('subtotal') ? linhas.slice(0, -1) : linhas).reduce((s, v) => s + v, 0);
  const desconto = comCupom ? Math.round(subtotal * (bugs.has('desconto') ? 0.2 : 0.1)) : 0;
  const entrega = valorDaEntrega(subtotal, bugs);
  return {
    linhas,
    subtotal,
    desconto,
    entrega,
    total: subtotal - desconto + (bugs.has('total') ? 0 : entrega),
    unidades: bugs.has('contador') ? itens.length : itens.reduce((s, i) => s + i.quantidade, 0),
  };
}
