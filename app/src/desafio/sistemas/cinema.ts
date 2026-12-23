import type { Bugs, Sistema } from '../tipos';

export const cinema: Sistema = {
  id: 'cinema',
  titulo: 'Bilheteria do cinema',
  emoji: '🎬',
  resumo: 'Escolha lugares, peça meia-entrada e confira o preço.',
  regras: [
    'Lugar ocupado (✖) não pode ser escolhido.',
    'Clicar de novo num lugar escolhido desmarca.',
    'No máximo 5 lugares por compra.',
    'Os lugares aparecem em ordem: fila e depois número (A1, A2, B1).',
    '"Livres" conta só os lugares que não estão ocupados nem escolhidos.',
    'Inteira custa R$ 30,00 e meia, R$ 15,00. Não dá para ter mais meias do que lugares.',
    'Cada lugar da fila D tem adicional VIP de R$ 10,00.',
    'A taxa é de R$ 2,00 por lugar.',
    'Limpar desmarca os lugares e zera as meias.',
  ],
  bugs: [
    { id: 'ocupado', alvo: 'sala', frase: 'Deixa escolher um lugar ocupado', explicacao: 'Lugares com ✖ já foram vendidos e deveriam estar bloqueados.' },
    { id: 'desmarcar', alvo: 'sala', frase: 'Clicar de novo não desmarca o lugar', explicacao: 'O segundo clique deveria soltar o lugar.' },
    { id: 'maximo', alvo: 'sala', frase: 'Deixa escolher mais de 5 lugares', explicacao: 'O 6º lugar deveria ser recusado.' },
    { id: 'meia-valor', alvo: 'ingressos', frase: 'A meia não custa R$ 15,00', explicacao: 'A meia saía por R$ 20,00.' },
    { id: 'meia-maximo', alvo: 'meias', frase: 'O + deixa pedir mais meias do que lugares', explicacao: 'Com 1 lugar, só cabe 1 meia.' },
    { id: 'vip', alvo: 'vip', frase: 'A fila D não cobra o adicional VIP', explicacao: 'Cada lugar da fila D deveria somar R$ 10,00.' },
    { id: 'taxa', alvo: 'taxa', frase: 'A taxa é cobrada uma vez só, e não por lugar', explicacao: 'Com 3 lugares, a taxa deveria ser R$ 6,00.' },
    { id: 'ordem', alvo: 'escolhidos', frase: 'Os lugares aparecem na ordem dos cliques', explicacao: 'A lista deveria seguir fila e número. Só aparece escolhendo fora de ordem.' },
    { id: 'livres', alvo: 'livres', frase: 'O total de livres conta também os ocupados', explicacao: 'Lugares ocupados não deveriam entrar na conta.' },
    { id: 'limpar', alvo: 'meias', frase: 'Limpar não zera as meias', explicacao: 'Limpar desmarcava os lugares, mas as meias ficavam.' },
  ],
};

export const FILAS_CINEMA = ['A', 'B', 'C', 'D'];
export const LUGARES_POR_FILA = 6;
export const OCUPADOS_CINEMA = ['A3', 'B4', 'B5', 'C1', 'D6'];
export const TODOS_LUGARES = FILAS_CINEMA.flatMap((f) => Array.from({ length: LUGARES_POR_FILA }, (_, i) => `${f}${i + 1}`));

export interface EstadoCinema {
  escolhidos: string[];
  meias: number;
  mensagem: string;
}

export const CINEMA_INICIAL: EstadoCinema = { escolhidos: [], meias: 0, mensagem: '' };

export function clicarLugar(e: EstadoCinema, lugar: string, bugs: Bugs): EstadoCinema {
  if (e.escolhidos.includes(lugar)) {
    if (bugs.has('desmarcar')) return { ...e, mensagem: '' };
    const escolhidos = e.escolhidos.filter((l) => l !== lugar);
    return { escolhidos, meias: Math.min(e.meias, escolhidos.length), mensagem: '' };
  }
  if (OCUPADOS_CINEMA.includes(lugar) && !bugs.has('ocupado')) return { ...e, mensagem: `${lugar} já está ocupado.` };
  if (e.escolhidos.length >= 5 && !bugs.has('maximo')) return { ...e, mensagem: 'No máximo 5 lugares por compra.' };
  return { ...e, escolhidos: [...e.escolhidos, lugar], mensagem: '' };
}

export function mudarMeias(e: EstadoCinema, passo: 1 | -1, bugs: Bugs): EstadoCinema {
  const maximo = bugs.has('meia-maximo') ? 99 : e.escolhidos.length;
  // Só o + respeita o máximo: assim o − continua funcionando se as meias já passaram dele.
  const meias = passo === 1 ? (e.meias < maximo ? e.meias + 1 : e.meias) : Math.max(0, e.meias - 1);
  return { ...e, meias, mensagem: '' };
}

export function limparCinema(e: EstadoCinema, bugs: Bugs): EstadoCinema {
  return { ...CINEMA_INICIAL, meias: bugs.has('limpar') ? e.meias : 0 };
}

export function resumoCinema(e: EstadoCinema, bugs: Bugs) {
  const lugares = e.escolhidos.length;
  const inteiras = Math.max(0, lugares - e.meias);
  const valorMeias = e.meias * (bugs.has('meia-valor') ? 20 : 15);
  const vip = bugs.has('vip') ? 0 : e.escolhidos.filter((l) => l.startsWith('D')).length * 10;
  const taxa = bugs.has('taxa') ? (lugares ? 2 : 0) : lugares * 2;
  const tomados = new Set([...e.escolhidos, ...(bugs.has('livres') ? [] : OCUPADOS_CINEMA)]);
  return {
    lista: bugs.has('ordem') ? e.escolhidos : [...e.escolhidos].sort(),
    livres: TODOS_LUGARES.length - tomados.size,
    inteiras,
    valorInteiras: inteiras * 30,
    valorMeias,
    vip,
    taxa,
    total: inteiras * 30 + valorMeias + vip + taxa,
  };
}
