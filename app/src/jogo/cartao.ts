import { URL_JOGO } from '../config';
import type { Progresso } from '../estado/tipos';
import type { Conquista } from './conquistas';
import { formatarData } from './datas';
import { nivelPorXP } from './niveis';

/** Cartão de conquista para postar: formato 4:5, o que o feed do LinkedIn mais mostra. */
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

export function svgCartaoConquista(d: DadosCartao): string {
  const rotulo = d.secreta ? 'CONQUISTA SECRETA DESBLOQUEADA' : 'CONQUISTA DESBLOQUEADA';
  const titulo = quebrarLinhas(d.titulo, 24, 2);
  const texto = quebrarLinhas(d.texto, 36, 3);
  const yTitulo = 745;
  const yTexto = yTitulo + titulo.length * 70 + 10;
  const rodape = [d.data && formatarData(d.data), d.ofensiva > 0 && `${d.ofensiva} ${d.ofensiva === 1 ? 'dia' : 'dias'} de ofensiva`].filter(Boolean).join(' · ');
  const linhas = (ls: string[], y: number, passo: number, attrs: string) => ls.map((l, i) => `<text x="540" y="${y + i * passo}" text-anchor="middle" ${attrs}>${escapar(l)}</text>`).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA_CARTAO}" height="${ALTURA_CARTAO}" viewBox="0 0 ${LARGURA_CARTAO} ${ALTURA_CARTAO}" role="img" aria-label="${escapar(`${rotulo}: ${d.titulo}`)}">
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
  <text x="540" y="300" text-anchor="middle" font-family="${FONTE}" font-size="30" font-weight="800" letter-spacing="3" fill="#7c3aed">${rotulo}</text>
  <circle cx="540" cy="490" r="140" fill="#ecfccb" stroke="#a3e635" stroke-width="10"/>
  <text x="540" y="545" text-anchor="middle" font-size="150">${escapar(d.emoji)}</text>
  ${linhas(titulo, yTitulo, 70, `font-family="${FONTE}" font-size="62" font-weight="800" fill="#1f2937"`)}
  ${linhas(texto, yTexto, 46, `font-family="${FONTE}" font-size="36" fill="#4b5563"`)}
  <line x1="200" y1="975" x2="880" y2="975" stroke="#e5e7eb" stroke-width="3"/>
  <text x="540" y="1032" text-anchor="middle" font-family="${FONTE}" font-size="34" font-weight="800" fill="#1f2937">${escapar(encurtar(d.nome, 28))} · ${escapar(d.nivel)}</text>
  <text x="540" y="1078" text-anchor="middle" font-family="${FONTE}" font-size="28" fill="#6b7280">${escapar(rodape)}</text>
  <text x="540" y="1200" text-anchor="middle" font-family="${FONTE}" font-size="34" fill="#ffffff">Trilha gratuita de Testes de Software com IA</text>
  <text x="540" y="1258" text-anchor="middle" font-family="${FONTE}" font-size="32" font-weight="800" fill="#a3e635">Jogue grátis: ${enderecoCurto}</text>
</svg>`;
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
