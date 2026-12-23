/**
 * As telas dos 7 erros. Cada diferença mexe em pedaços que nenhuma outra toca: assim,
 * qualquer combinação funciona e cada toque só pode querer dizer uma coisa.
 * Nenhuma diferença é só de cor, para não depender de enxergar cores.
 */
import type { IdTela } from '../../jogo/agenda';
import type { TelaDosErros } from './tipos';

const ingresso: TelaDosErros = {
  id: 'ingresso',
  titulo: 'Ingresso do show',
  emoji: '🎫',
  fileiras: [
    [
      { id: 'evento', nome: 'Nome do evento', tipo: 'titulo', texto: 'Festival Lua Cheia' },
      { id: 'quantidade', nome: 'Quantidade', tipo: 'selo', texto: '2 ingressos' },
    ],
    [
      { id: 'icone-data', nome: 'Ícone da data', tipo: 'icone', texto: '📅', valor: 'calendário' },
      { id: 'data', nome: 'Data', tipo: 'texto', texto: 'Sáb, 14 de março' },
      { id: 'hora', nome: 'Hora', tipo: 'forte', texto: '20h30' },
    ],
    [
      { id: 'icone-local', nome: 'Ícone do local', tipo: 'icone', texto: '📍', valor: 'alfinete de mapa' },
      { id: 'local', nome: 'Local', tipo: 'texto', texto: 'Arena do Porto, portão C' },
    ],
    [
      { id: 'pista', nome: 'Setor 1', tipo: 'opcao', texto: 'Pista', ligado: true },
      { id: 'cadeira', nome: 'Setor 2', tipo: 'opcao', texto: 'Cadeira', ligado: false },
      { id: 'camarote', nome: 'Setor 3', tipo: 'opcao', texto: 'Camarote', ligado: false },
    ],
    [{ id: 'preco', nome: 'Preço', tipo: 'linha', texto: 'Ingressos (2x)', valor: 'R$ 180,00' }],
    [{ id: 'taxa', nome: 'Taxa', tipo: 'linha', texto: 'Taxa', valor: 'R$ 18,00' }],
    [{ id: 'total', nome: 'Total', tipo: 'linha', texto: 'Total', valor: 'R$ 198,00', destaque: true }],
    [
      { id: 'meia', nome: 'Caixa 1', tipo: 'caixa', texto: 'Meia-entrada', ligado: false },
      { id: 'envio', nome: 'Caixa 2', tipo: 'caixa', texto: 'Enviar por e-mail', ligado: true },
    ],
    [
      { id: 'cancelar', nome: 'Botão cancelar', tipo: 'botao', texto: 'Cancelar', ligado: true },
      { id: 'pagar', nome: 'Botão pagar', tipo: 'botao', texto: 'Pagar', ligado: true, destaque: true },
    ],
  ],
  diferencas: [
    { mudar: { evento: { texto: 'Festival Lua Nova' } } },
    { mudar: { quantidade: { texto: '3 ingressos' } } },
    { mudar: { 'icone-data': { texto: '⏰', valor: 'despertador' } } },
    { mudar: { data: { texto: 'Sáb, 14 de maio' } } },
    { mudar: { hora: { texto: '21h30' } } },
    { incluir: { id: 'vip', nome: 'Selo VIP', tipo: 'selo', texto: 'VIP' }, depoisDe: 'local' },
    { mudar: { local: { texto: 'Arena do Porto, portão G' } } },
    { mudar: { pista: { ligado: false }, cadeira: { ligado: true } } },
    { mudar: { preco: { valor: 'R$ 130,00' } } },
    { mudar: { taxa: { valor: 'R$ 81,00' } } },
    { mudar: { total: { valor: 'R$ 189,00' } } },
    { mudar: { meia: { ligado: true } } },
    { mudar: { envio: { texto: 'Enviar por SMS' } } },
    { trocar: ['cancelar', 'pagar'] },
  ],
};

const pedido: TelaDosErros = {
  id: 'pedido',
  titulo: 'Pedido a caminho',
  emoji: '🍕',
  fileiras: [
    [
      { id: 'numero', nome: 'Número do pedido', tipo: 'titulo', texto: 'Pedido 4821' },
      { id: 'situacao', nome: 'Situação', tipo: 'selo', texto: 'A caminho' },
    ],
    [{ id: 'andamento', nome: 'Andamento', tipo: 'barra', texto: 'Andamento', n: 60 }],
    [
      { id: 'pago', nome: 'Etapa 1', tipo: 'caixa', texto: 'Pago', ligado: true },
      { id: 'pronto', nome: 'Etapa 2', tipo: 'caixa', texto: 'Pronto', ligado: true },
      { id: 'entregue', nome: 'Etapa 3', tipo: 'caixa', texto: 'Entregue', ligado: false },
    ],
    [
      { id: 'veiculo', nome: 'Ícone do veículo', tipo: 'icone', texto: '🛵', valor: 'moto' },
      { id: 'entregador', nome: 'Quem entrega', tipo: 'texto', texto: 'Rita chega em' },
      { id: 'tempo', nome: 'Tempo de espera', tipo: 'forte', texto: '12 min' },
    ],
    [
      { id: 'icone-casa', nome: 'Ícone do endereço', tipo: 'icone', texto: '🏠', valor: 'casa' },
      { id: 'endereco', nome: 'Endereço', tipo: 'texto', texto: 'Rua das Acácias, 75' },
    ],
    [{ id: 'pizza', nome: 'Item 1', tipo: 'linha', texto: '2 pizzas grandes', valor: 'R$ 96,00' }],
    [{ id: 'suco', nome: 'Item 2', tipo: 'linha', texto: '1 suco de uva', valor: 'R$ 12,00' }],
    [{ id: 'frete', nome: 'Entrega', tipo: 'linha', texto: 'Entrega', valor: 'Grátis' }],
    [{ id: 'recado', nome: 'Recado', tipo: 'campo', texto: 'Recado', valor: 'Sem cebola' }],
    [
      { id: 'ajuda', nome: 'Botão ajuda', tipo: 'botao', texto: 'Ajuda', ligado: true },
      { id: 'ligar', nome: 'Botão ligar', tipo: 'botao', texto: 'Ligar', ligado: true, destaque: true },
    ],
  ],
  diferencas: [
    { mudar: { numero: { texto: 'Pedido 4812' } } },
    { mudar: { situacao: { texto: 'Atrasado' } } },
    { mudar: { andamento: { n: 40 } } },
    { mudar: { pronto: { ligado: false } } },
    { mudar: { entregue: { ligado: true } } },
    { mudar: { veiculo: { texto: '🚗', valor: 'carro' } } },
    { mudar: { tempo: { texto: '21 min' } } },
    { mudar: { endereco: { texto: 'Rua das Acácias, 57' } } },
    { trocar: ['pizza', 'suco'] },
    { mudar: { frete: { valor: 'R$ 5,00' } } },
    { mudar: { recado: { valor: 'Com cebola' } } },
    { incluir: { id: 'avaliar', nome: 'Botão avaliar', tipo: 'botao', texto: 'Avaliar', ligado: true }, depoisDe: 'ajuda' },
    { mudar: { entregador: { texto: 'Rute chega em' } } },
    { mudar: { ligar: { ligado: false } } },
  ],
};

const clima: TelaDosErros = {
  id: 'clima',
  titulo: 'Previsão do tempo',
  emoji: '⛅',
  fileiras: [
    [
      { id: 'cidade', nome: 'Cidade', tipo: 'titulo', texto: 'Tempo em Vila Aurora' },
      { id: 'dia', nome: 'Dia', tipo: 'selo', texto: 'Hoje' },
    ],
    [
      { id: 'ceu', nome: 'Ícone do céu', tipo: 'icone', texto: '⛅', valor: 'sol entre nuvens' },
      { id: 'graus', nome: 'Temperatura', tipo: 'forte', texto: '24 °C' },
      { id: 'descricao', nome: 'Descrição do céu', tipo: 'texto', texto: 'Parcialmente nublado' },
    ],
    [
      { id: 'minima', nome: 'Mínima', tipo: 'texto', texto: 'Mín. 17 °C' },
      { id: 'maxima', nome: 'Máxima', tipo: 'texto', texto: 'Máx. 28 °C' },
    ],
    [{ id: 'chuva', nome: 'Chuva', tipo: 'linha', texto: 'Chance de chuva', valor: '30%' }],
    [{ id: 'vento', nome: 'Vento', tipo: 'linha', texto: 'Vento', valor: '12 km/h' }],
    [{ id: 'umidade', nome: 'Umidade', tipo: 'linha', texto: 'Umidade', valor: '65%' }],
    [
      { id: 'aba-hoje', nome: 'Aba 1', tipo: 'opcao', texto: 'Hoje', ligado: true },
      { id: 'aba-amanha', nome: 'Aba 2', tipo: 'opcao', texto: 'Amanhã', ligado: false },
      { id: 'aba-semana', nome: 'Aba 3', tipo: 'opcao', texto: '7 dias', ligado: false },
    ],
    [{ id: 'avisar', nome: 'Aviso de chuva', tipo: 'caixa', texto: 'Avisar se for chover', ligado: true }],
    [
      { id: 'nascer', nome: 'Nascer do sol', tipo: 'texto', texto: 'Sol nasce 6h12' },
      { id: 'por', nome: 'Pôr do sol', tipo: 'texto', texto: 'Sol se põe 18h25' },
    ],
    [
      { id: 'trocar', nome: 'Botão trocar cidade', tipo: 'botao', texto: 'Trocar cidade', ligado: true },
      { id: 'atualizar', nome: 'Botão atualizar', tipo: 'botao', texto: 'Atualizar', ligado: true, destaque: true },
    ],
  ],
  diferencas: [
    { mudar: { cidade: { texto: 'Tempo em Vila Aroura' } } },
    { mudar: { dia: { texto: 'Ontem' } } },
    { mudar: { ceu: { texto: '⛈️', valor: 'tempestade' } } },
    { mudar: { graus: { texto: '24 °F' } } },
    { mudar: { descricao: { texto: 'Totalmente nublado' } } },
    { trocar: ['minima', 'maxima'] },
    { mudar: { chuva: { valor: '3%' } } },
    { mudar: { vento: { valor: '12 m/h' } } },
    { incluir: { id: 'alerta', nome: 'Selo de alerta', tipo: 'selo', texto: 'Alerta' }, depoisDe: 'umidade' },
    { mudar: { 'aba-hoje': { ligado: false }, 'aba-amanha': { ligado: true } } },
    { mudar: { avisar: { ligado: false } } },
    { mudar: { nascer: { texto: 'Sol nasce 6h21' } } },
    { mudar: { por: { texto: 'Sol se põe 8h25' } } },
    { mudar: { atualizar: { texto: 'Atualisar' } } },
  ],
};

const podcast: TelaDosErros = {
  id: 'podcast',
  titulo: 'Tocador de podcast',
  emoji: '🎧',
  fileiras: [
    [
      { id: 'programa', nome: 'Programa', tipo: 'titulo', texto: 'Papo de Teste' },
      { id: 'episodio', nome: 'Episódio', tipo: 'selo', texto: 'Episódio 42' },
    ],
    [{ id: 'assunto', nome: 'Assunto', tipo: 'texto', texto: 'Por que o bug voltou?' }],
    [
      { id: 'nota', nome: 'Nota', tipo: 'estrelas', n: 4 },
      { id: 'avaliacoes', nome: 'Avaliações', tipo: 'texto', texto: '318 avaliações' },
    ],
    [{ id: 'tocado', nome: 'Quanto já tocou', tipo: 'barra', texto: 'Tocado', n: 35 }],
    [
      { id: 'voltar', nome: 'Botão voltar', tipo: 'botao', texto: '−15 s', ligado: true },
      { id: 'tocar', nome: 'Botão tocar', tipo: 'botao', texto: 'Tocar', ligado: true, destaque: true },
      { id: 'avancar', nome: 'Botão avançar', tipo: 'botao', texto: '+30 s', ligado: true },
    ],
    [
      { id: 'normal', nome: 'Velocidade 1', tipo: 'opcao', texto: '1x', ligado: true },
      { id: 'rapida', nome: 'Velocidade 2', tipo: 'opcao', texto: '1,5x', ligado: false },
      { id: 'dobro', nome: 'Velocidade 3', tipo: 'opcao', texto: '2x', ligado: false },
    ],
    [
      { id: 'baixado', nome: 'Caixa 1', tipo: 'caixa', texto: 'Baixado', ligado: true },
      { id: 'seguir', nome: 'Caixa 2', tipo: 'caixa', texto: 'Tocar o próximo', ligado: false },
    ],
    [{ id: 'proximo', nome: 'Próximo da fila', tipo: 'linha', texto: 'Episódio 43', valor: '28 min' }],
    [{ id: 'depois', nome: 'Último da fila', tipo: 'linha', texto: 'Episódio 44', valor: '31 min' }],
    [
      { id: 'favorito', nome: 'Ícone de favorito', tipo: 'icone', texto: '❤️', valor: 'coração inteiro' },
      { id: 'compartilhar', nome: 'Botão compartilhar', tipo: 'botao', texto: 'Compartilhar', ligado: true },
    ],
  ],
  diferencas: [
    { mudar: { programa: { texto: 'Papo de Texto' } } },
    { mudar: { episodio: { texto: 'Episódio 24' } } },
    { mudar: { assunto: { texto: 'Porque o bug voltou?' } } },
    { mudar: { nota: { n: 3 } } },
    { mudar: { avaliacoes: { texto: '381 avaliações' } } },
    { mudar: { tocado: { n: 53 } } },
    { trocar: ['voltar', 'avancar'] },
    { mudar: { tocar: { ligado: false } } },
    { mudar: { rapida: { texto: '1,2x' } } },
    { mudar: { baixado: { ligado: false } } },
    { mudar: { seguir: { ligado: true } } },
    { mudar: { proximo: { valor: '82 min' } } },
    { mudar: { favorito: { texto: '💔', valor: 'coração partido' } } },
    { incluir: { id: 'salvar', nome: 'Botão salvar', tipo: 'botao', texto: 'Salvar', ligado: true }, depoisDe: 'compartilhar' },
  ],
};

export const TELAS_DOS_ERROS: Record<IdTela, TelaDosErros> = { ingresso, pedido, clima, podcast };
