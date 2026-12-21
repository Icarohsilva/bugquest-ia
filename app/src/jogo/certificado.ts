import type { Certificado } from '../schemas';
import { formatarData } from './datas';
import { jsonEstavel, sha256 } from './hash';

export const FRASE_OBRIGATORIA = 'Certificado de conclusão de trilha comunitária, sem valor de pós-graduação';
export const ORGANIZACAO = 'Comunidade BugQuest.IA';
export const URL_REPOSITORIO = 'https://github.com/Icarohsilva/bugquest-ia';
export const URL_VERIFICACAO = 'https://icarohsilva.github.io/bugquest-ia/verificar.html';

export async function criarCertificado(dados: Omit<Certificado, 'id' | 'hashProgresso'>, progresso: unknown): Promise<Certificado> {
  const hashProgresso = await sha256(jsonEstavel(progresso));
  const base = await sha256(jsonEstavel({ ...dados, hashProgresso }));
  return { ...dados, hashProgresso, id: `BQ-${base.slice(0, 12).toUpperCase()}` };
}

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Certificado em SVG (1600x1131, proporção A4 deitada). Base para PNG e PDF. */
export function svgCertificado(c: Certificado, corDestaque = '#7c3aed'): string {
  const nota = typeof c.nota === 'number' ? ` · Nota ${c.nota.toFixed(1).replace('.', ',')}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1131" viewBox="0 0 1600 1131" role="img" aria-label="Certificado BugQuest.IA de ${escapar(c.nome)}">
  <rect width="1600" height="1131" fill="#fffdf7"/>
  <rect x="40" y="40" width="1520" height="1051" rx="28" fill="none" stroke="${corDestaque}" stroke-width="10"/>
  <rect x="70" y="70" width="1460" height="991" rx="18" fill="none" stroke="#a3e635" stroke-width="4" stroke-dasharray="14 10"/>
  <g transform="translate(110 110)">
    <circle cx="60" cy="60" r="56" fill="${corDestaque}"/>
    <circle cx="40" cy="45" r="10" fill="#a3e635"/><circle cx="78" cy="38" r="8" fill="#a3e635"/><circle cx="70" cy="80" r="11" fill="#a3e635"/>
    <circle cx="112" cy="104" r="22" fill="none" stroke="#1f2937" stroke-width="8"/>
  </g>
  <text x="260" y="175" font-family="Nunito, Arial, sans-serif" font-size="52" font-weight="800" fill="#1f2937">BugQuest.IA</text>
  <text x="260" y="220" font-family="Nunito, Arial, sans-serif" font-size="26" fill="#4b5563">Trilha comunitária de Testes de Software com IA</text>
  <text x="800" y="390" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="34" fill="#4b5563">Certificamos que</text>
  <text x="800" y="480" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="72" font-weight="800" fill="${corDestaque}">${escapar(c.nome)}</text>
  <text x="800" y="560" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="34" fill="#1f2937">concluiu ${c.tipo === 'trilha' ? 'a trilha completa' : c.tipo === 'temporada' ? 'a temporada' : 'a etapa'}</text>
  <text x="800" y="630" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="44" font-weight="700" fill="#1f2937">${escapar(c.titulo)}</text>
  <text x="800" y="700" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="30" fill="#4b5563">Carga horária estimada: ${c.cargaHoras} h · ${escapar(formatarData(c.data))}${nota}</text>
  <text x="800" y="850" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="26" font-weight="700" fill="#b45309">${FRASE_OBRIGATORIA}.</text>
  <text x="800" y="895" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="24" fill="#4b5563">Emitido por ${ORGANIZACAO} · Sem reconhecimento do MEC</text>
  <text x="120" y="1010" font-family="ui-monospace, Menlo, monospace" font-size="22" fill="#374151">ID de verificação: ${c.id}</text>
  <text x="120" y="1042" font-family="ui-monospace, Menlo, monospace" font-size="16" fill="#6b7280">Hash do progresso: ${c.hashProgresso}</text>
  <text x="1480" y="1010" text-anchor="end" font-family="Nunito, Arial, sans-serif" font-size="22" fill="#374151">Verifique em icarohsilva.github.io/bugquest-ia</text>
</svg>`;
}

/** Link de "Adicionar ao perfil" do LinkedIn (seção Licenças e certificados). */
export function urlLinkedIn(c: Certificado): string {
  const [ano, mes] = c.data.split('-');
  const p = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: `BugQuest.IA: ${c.titulo} (trilha comunitária)`,
    organizationName: ORGANIZACAO,
    issueYear: ano,
    issueMonth: String(Number(mes)),
    certUrl: `${URL_VERIFICACAO}?id=${c.id}`,
    certId: c.id,
  });
  return `https://www.linkedin.com/profile/add?${p.toString()}`;
}

export function textoPost(c: Certificado): string {
  const oque = c.tipo === 'trilha' ? 'a trilha completa' : c.tipo === 'temporada' ? `a ${c.titulo}` : `a ${c.titulo}`;
  return [
    `Concluí ${oque} da trilha gratuita de Testes de Software com IA do BugQuest.IA! 🐞🔍`,
    '',
    `Foram cerca de ${c.cargaHoras} horas de estudo, com lições práticas e uma avaliação corrigida com rubrica pública.`,
    'É uma trilha comunitária e open source (não é pós-graduação), feita para quem quer aprender QA com IA sem gastar uma fortuna.',
    '',
    `Quer aprender também? ${URL_REPOSITORIO}`,
    `Verificação: ${URL_VERIFICACAO}?id=${c.id}`,
    '',
    '#QA #TestesDeSoftware #QualidadeDeSoftware #IA #BugQuestIA',
  ].join('\n');
}
