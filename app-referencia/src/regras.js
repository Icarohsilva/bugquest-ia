/**
 * Regras de negócio da Loja Bugada.
 *
 * ATENÇÃO, estudante: esta loja tem DEFEITOS PLANTADOS DE PROPÓSITO.
 * Nas avaliações, teste como caixa-preta antes de ler este arquivo.
 * A especificação "correta" está em app-referencia/ESPECIFICACAO.md.
 */

export const FRETE_GRATIS_A_PARTIR_DE = 100;

/** Tabela de frete por região (primeiro dígito do CEP). */
const FRETE_POR_REGIAO = {
  0: 15.9, // SP capital e região
  1: 18.9, // interior de SP
  2: 19.9, // RJ e ES
  3: 21.9, // MG
  4: 24.9, // BA e SE
  5: 26.9, // PE, AL, PB, RN
  6: 32.9, // Norte e parte do Nordeste
  7: 27.9, // Centro-Oeste
  8: 22.9, // PR e SC
  9: 23.9, // RS
};

export function calcularFrete(cep, subtotal) {
  const numero = Number(cep);
  if (subtotal > FRETE_GRATIS_A_PARTIR_DE) return 0;
  const regiao = Number.isNaN(numero) ? 6 : Math.floor(numero / 10_000_000);
  return FRETE_POR_REGIAO[regiao] ?? FRETE_POR_REGIAO[6];
}

export const CUPONS = {
  BEMVINDO10: { tipo: 'percentual', valor: 10, validoAte: '31/12/2099' },
  FRETEZERO: { tipo: 'frete', valor: 0, validoAte: '31/12/2099' },
  VERAO2025: { tipo: 'percentual', valor: 20, validoAte: '31/03/2025' },
  DEZCONTO: { tipo: 'fixo', valor: 10, validoAte: '31/12/2099', minimo: 50 },
};

/** Valida um cupom. A data é comparada no formato DD/MM/AAAA. */
export function validarCupom(codigo, hoje = new Date()) {
  const cupom = CUPONS[String(codigo).trim()];
  if (!cupom) return { ok: false, motivo: 'Cupom não encontrado.' };
  const hojeTexto = hoje.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  if (cupom.validoAte < hojeTexto) return { ok: false, motivo: 'Cupom expirado.' };
  return { ok: true, cupom };
}

export function aplicarCupons(subtotal, codigos) {
  let desconto = 0;
  let freteGratis = false;
  for (const c of codigos) {
    const cupom = CUPONS[c];
    if (!cupom) continue;
    if (cupom.tipo === 'percentual') desconto += subtotal * (cupom.valor / 100);
    if (cupom.tipo === 'fixo' && subtotal >= (cupom.minimo ?? 0)) desconto += cupom.valor;
    if (cupom.tipo === 'frete') freteGratis = true;
  }
  return { desconto, freteGratis };
}

export function resumoCarrinho(itens, codigos, cep) {
  const subtotal = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);
  const { desconto, freteGratis } = aplicarCupons(subtotal, codigos);
  const frete = cep ? (freteGratis ? 0 : calcularFrete(cep, subtotal)) : null;
  const total = subtotal - desconto + (frete ?? 0);
  return { itens, cupons: codigos, subtotal, desconto, frete, total };
}

export function validarQuantidade(q) {
  const n = Number(q);
  if (!Number.isInteger(n)) return { ok: false, motivo: 'Quantidade precisa ser um número inteiro.' };
  if (n > 99) return { ok: false, motivo: 'Máximo de 99 unidades por produto.' };
  return { ok: true, quantidade: n };
}

export function validarCliente({ nome, email, cpf, senha }) {
  const erros = [];
  if (!nome || String(nome).trim().length < 2) erros.push('Informe seu nome.');
  if (!email || !String(email).includes('@')) erros.push('E-mail inválido.');
  const cpfNumero = String(Number(String(cpf ?? '').replace(/\D/g, '')));
  if (cpfNumero.length !== 11) erros.push('CPF precisa ter 11 dígitos.');
  if (!senha || String(senha).length <= 8) erros.push('A senha precisa ter pelo menos 8 caracteres.');
  return { ok: erros.length === 0, erros, cpf: cpfNumero };
}

/** Busca simples por nome. */
export function filtrarProdutos(produtos, { busca, categoria, precoMax } = {}) {
  return produtos.filter((p) => {
    if (busca && !p.nome.includes(busca)) return false;
    if (categoria && p.categoria !== categoria) return false;
    if (precoMax !== undefined && precoMax !== '' && !(p.preco < Number(precoMax))) return false;
    return true;
  });
}
