import type { Apresentacao } from '../desafio/apresentacao';
import { URL_JOGO } from '../enderecos';
import type { Progresso } from '../estado/tipos';
import { conviteDoResultado, formatarTempo, type ResultadoBugDoDia } from './bugDoDia';
import type { Conquista } from './conquistas';
import { formatarData } from './datas';
import { nivelPorXP } from './niveis';

/** Cartões para postar (conquista e Bug do Dia): formato 4:5, o que o feed do LinkedIn mais mostra. */
export const LARGURA_CARTAO = 1080;
export const ALTURA_CARTAO = 1350;

export interface DadosCartao {
  titulo: string;
  emoji: string;
  /** O texto do cartão. Nas secretas, um convite no lugar de "como achar". */
  texto: string;
  secreta: boolean;
  nome: string;
  nivel: string;
  data?: string;
  ofensiva: number;
}

const CONVITE_SECRETA = 'Achou um dos bugs escondidos no BugQuest. Consegue achar também?';

export function dadosDoCartao(c: Conquista, nome: string, p: Progresso): DadosCartao {
  const xp = p.xp.reduce((s, e) => s + e.xp, 0);
  return {
    titulo: c.titulo,
    emoji: c.emoji,
    texto: c.secreta ? CONVITE_SECRETA : c.descricao,
    secreta: !!c.secreta,
    nome,
    nivel: nivelPorXP(xp).titulo,
    data: p.conquistas[c.id]?.slice(0, 10),
    ofensiva: p.ofensiva.atual,
  };
}

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const encurtar = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/** Quebra o texto em linhas de até `max` caracteres, sem cortar palavras. */
export function quebrarLinhas(texto: string, max: number, limite = 3): string[] {
  const linhas: string[] = [];
  for (const palavra of texto.split(/\s+/)) {
    const ultima = linhas.at(-1);
    if (ultima !== undefined && `${ultima} ${palavra}`.length <= max) linhas[linhas.length - 1] = `${ultima} ${palavra}`;
    else linhas.push(palavra);
  }
  if (linhas.length > limite) return [...linhas.slice(0, limite - 1), encurtar(linhas.slice(limite - 1).join(' '), max)];
  return linhas;
}

const FONTE = 'Nunito, Arial, sans-serif';
const enderecoCurto = URL_JOGO.replace(/^https:\/\//, '').replace(/\/$/, '');

const centrado = (texto: string, y: number, attrs: string) => `<text x="540" y="${y}" text-anchor="middle" ${attrs}>${escapar(texto)}</text>`;
const emLinhas = (ls: string[], y: number, passo: number, attrs: string) => ls.map((l, i) => centrado(l, y + i * passo, attrs)).join('\n  ');

/** Fundo, marca e rodapé, iguais em todos os cartões. `miolo` fica no quadro branco (y de 210 a 1110). */
function moldura({ rotulo, descricao, chamada, miolo }: { rotulo: string; descricao: string; chamada: string; miolo: string }): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA_CARTAO}" height="${ALTURA_CARTAO}" viewBox="0 0 ${LARGURA_CARTAO} ${ALTURA_CARTAO}" role="img" aria-label="${escapar(descricao)}">
  <defs>
    <linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4c1d95"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
  </defs>
  <rect width="${LARGURA_CARTAO}" height="${ALTURA_CARTAO}" fill="url(#fundo)"/>
  <circle cx="50" cy="170" r="12" fill="#a3e635"/><circle cx="1020" cy="150" r="18" fill="#a3e635"/><circle cx="1030" cy="1170" r="10" fill="#a3e635"/><circle cx="45" cy="1290" r="16" fill="#a3e635"/>
  <g transform="translate(330 70)">
    <circle cx="40" cy="40" r="36" fill="#a3e635"/><circle cx="28" cy="32" r="7" fill="#4c1d95"/><circle cx="54" cy="28" r="6" fill="#4c1d95"/><circle cx="48" cy="56" r="8" fill="#4c1d95"/>
  </g>
  <text x="430" y="128" font-family="${FONTE}" font-size="56" font-weight="800" fill="#ffffff">BugQuest.IA</text>
  <rect x="80" y="210" width="920" height="900" rx="48" fill="#ffffff"/>
  ${centrado(rotulo, 300, `font-family="${FONTE}" font-size="30" font-weight="800" letter-spacing="3" fill="#7c3aed"`)}
  ${miolo}
  ${centrado(chamada, 1200, `font-family="${FONTE}" font-size="34" fill="#ffffff"`)}
  ${centrado(`Jogue grátis: ${enderecoCurto}`, 1258, `font-family="${FONTE}" font-size="32" font-weight="800" fill="#a3e635"`)}
</svg>`;
}

export function svgCartaoConquista(d: DadosCartao): string {
  const rotulo = d.secreta ? 'CONQUISTA SECRETA DESBLOQUEADA' : 'CONQUISTA DESBLOQUEADA';
  const titulo = quebrarLinhas(d.titulo, 24, 2);
  const yTitulo = 745;
  const rodape = [d.data && formatarData(d.data), d.ofensiva > 0 && `${d.ofensiva} ${d.ofensiva === 1 ? 'dia' : 'dias'} de ofensiva`].filter(Boolean).join(' · ');
  return moldura({
    rotulo,
    descricao: `${rotulo}: ${d.titulo}`,
    chamada: 'Trilha gratuita de Testes de Software com IA',
    miolo: `<circle cx="540" cy="490" r="140" fill="#ecfccb" stroke="#a3e635" stroke-width="10"/>
  ${centrado(d.emoji, 545, 'font-size="150"')}
  ${emLinhas(titulo, yTitulo, 70, `font-family="${FONTE}" font-size="62" font-weight="800" fill="#1f2937"`)}
  ${emLinhas(quebrarLinhas(d.texto, 36, 3), yTitulo + titulo.length * 70 + 10, 46, `font-family="${FONTE}" font-size="36" fill="#4b5563"`)}
  <line x1="200" y1="975" x2="880" y2="975" stroke="#e5e7eb" stroke-width="3"/>
  ${centrado(`${encurtar(d.nome, 28)} · ${d.nivel}`, 1032, `font-family="${FONTE}" font-size="34" font-weight="800" fill="#1f2937"`)}
  ${centrado(rodape, 1078, `font-family="${FONTE}" font-size="28" fill="#6b7280"`)}`,
  });
}

/** Quadrados do placar. */
const LADO = 84;
const PASSO = LADO + 16;

/** Cartão com o resultado do Bug do Dia. Mostra o desafio, nunca as respostas. */
export function svgCartaoResultado(r: ResultadoBugDoDia, dia: string, desafio: Apresentacao): string {
  const n = r.respostas.length;
  const placar = `${r.respostas.filter(Boolean).length}/${n}${r.tempoMs ? ` em ${formatarTempo(r.tempoMs)}` : ''}`;
  const { ranking } = r;
  const posicao = ranking?.estado === 'dentro' && ranking.posicao ? `${ranking.apelido} · ${ranking.posicao}º de ${ranking.jogadores ?? ranking.posicao} no ranking` : '';
  const x0 = 540 - (n * PASSO - 16) / 2;
  // Certo e errado têm desenho próprio, além da cor.
  const quadrados = r.respostas
    .map((certo, i) => {
      const x = x0 + i * PASSO;
      const traco = certo ? `M${x + 22} 832 l14 16 l27 -32` : `M${x + 26} 814 l32 32 m0 -32 l-32 32`;
      return `<rect x="${x}" y="788" width="${LADO}" height="${LADO}" rx="18" fill="${certo ? '#4d7c0f' : '#be123c'}"/><path d="${traco}" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('\n  ');
  return moldura({
    rotulo: `BUG DO DIA #${r.numero}`,
    descricao: `Bug do Dia #${r.numero}, ${desafio.formato} ${desafio.tema}: ${placar}. ${posicao}`,
    chamada: conviteDoResultado(r),
    miolo: `<circle cx="540" cy="465" r="125" fill="#ecfccb" stroke="#a3e635" stroke-width="10"/>
  ${centrado(desafio.emoji, 513, 'font-size="130"')}
  ${centrado(desafio.formato, 675, `font-family="${FONTE}" font-size="60" font-weight="800" fill="#1f2937"`)}
  ${centrado(desafio.tema, 735, `font-family="${FONTE}" font-size="38" fill="#4b5563"`)}
  ${quadrados}
  ${centrado(placar, 965, `font-family="${FONTE}" font-size="74" font-weight="800" fill="#1f2937"`)}
  ${centrado(posicao, 1025, `font-family="${FONTE}" font-size="34" font-weight="800" fill="#7c3aed"`)}
  ${centrado(formatarData(dia), 1075, `font-family="${FONTE}" font-size="28" fill="#6b7280"`)}`,
  });
}

/** Cartão que convida para o desafio de um dia: os quadrados ainda são "?". */
export function svgCartaoConvite(c: { numero: number; dia: string; total: number; minutos: number; chamada: string; desafio: Apresentacao }): string {
  const { formato, tema, emoji } = c.desafio;
  const x0 = 540 - (c.total * PASSO - 16) / 2;
  const quadrados = Array.from({ length: c.total }, (_, i) => {
    const x = x0 + i * PASSO;
    return `<rect x="${x}" y="788" width="${LADO}" height="${LADO}" rx="18" fill="#6d28d9"/><text x="${x + LADO / 2}" y="849" text-anchor="middle" font-family="${FONTE}" font-size="54" font-weight="800" fill="#ffffff">?</text>`;
  }).join('\n  ');
  return moldura({
    rotulo: `BUG DO DIA #${c.numero}`,
    descricao: `Bug do Dia #${c.numero}: ${formato} ${tema}. ${c.chamada}`,
    chamada: c.chamada,
    miolo: `<circle cx="540" cy="465" r="125" fill="#ecfccb" stroke="#a3e635" stroke-width="10"/>
  ${centrado(emoji, 513, 'font-size="130"')}
  ${centrado(formato, 675, `font-family="${FONTE}" font-size="68" font-weight="800" fill="#1f2937"`)}
  ${centrado(tema || 'Testes de software', 738, `font-family="${FONTE}" font-size="40" fill="#4b5563"`)}
  ${quadrados}
  ${centrado(`Uns ${c.minutos} minutos, com ranking`, 955, `font-family="${FONTE}" font-size="46" font-weight="800" fill="#1f2937"`)}
  ${centrado('Grátis, no navegador e sem cadastro', 1012, `font-family="${FONTE}" font-size="36" fill="#4b5563"`)}
  ${centrado(formatarData(c.dia), 1070, `font-family="${FONTE}" font-size="28" fill="#6b7280"`)}`,
  });
}

export function textoPostConquista(d: DadosCartao): string {
  const abertura = d.secreta
    ? `Achei um dos bugs escondidos no BugQuest.IA e desbloqueei a conquista secreta "${d.titulo}" ${d.emoji}`
    : `Desbloqueei a conquista "${d.titulo}" ${d.emoji} no BugQuest.IA!`;
  return [
    abertura,
    '',
    d.secreta ? 'Testar também é procurar onde ninguém olhou. Consegue achar também?' : d.texto,
    '',
    'É um jogo gratuito e open source para aprender Testes de Software com IA, uma lição de cada vez, direto no navegador.',
    `Jogue também: ${URL_JOGO}`,
    '',
    '#QA #TestesDeSoftware #QualidadeDeSoftware #IA #BugQuestIA',
  ].join('\n');
}
