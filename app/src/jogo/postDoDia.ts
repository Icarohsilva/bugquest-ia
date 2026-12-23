/** Texto e imagem para divulgar o Bug do Dia de qualquer data, sem contar nenhuma resposta. */
import { apresentar, nomeDoDesafio } from '../desafio/apresentacao';
import { SISTEMAS } from '../desafio/sistemas';
import { URL_BUG_DO_DIA } from '../enderecos';
import { desafioDoDia, diaBrasilia, formatoDoDia, INICIO_BUG_DO_DIA, numeroDoBug, type DesafioSorteado, type FormatoDoDia } from './agenda';
import { conviteDoResultado } from './bugDoDia';
import { svgCartaoConvite } from './cartao';
import { somarDias } from './datas';

/** Frases de abertura. Trocam a cada dia do mesmo formato, para o feed não ficar repetido. */
const ABERTURAS: Record<FormatoDoDia, string[]> = {
  perguntas: ['5 perguntas rápidas sobre testes de software. A última esconde um bug. 🐞', 'Segunda pede aquecimento: 5 perguntas de QA contra o relógio. ⚡', 'Quantas das 5 você acerta antes de o café esfriar? ☕'],
  'ache-os-bugs': ['Este sistema parece pronto. Só que tem 3 bugs escondidos nele. 🐞', '3 bugs, um cronômetro e você. Quanto tempo leva para achar todos? ⏱️', 'Na demonstração, tudo funcionou. Agora é a sua vez de testar. 👀', 'Você deixaria este sistema ir para produção? Tem 3 bugs nele. 🐞'],
  'sete-erros': ['O combinado era um. A tela ficou outra. Você acha os 7 erros? 👀', '7 diferenças entre a especificação e a tela pronta. Quantas você vê? 🔎', 'Alguém entregou a tela sem conferir a especificação. Confere para a gente? 📐'],
  'escreva-o-teste': ['Seu teste passa. Mas ele pega o bug? 🧪', 'Teste que nunca falha não protege ninguém. O seu falha na hora certa? 🧪', 'Hoje o desafio é escrever um teste de verdade, em Playwright ou Cypress. 🧪'],
};

function comoFunciona(d: DesafioSorteado): string {
  switch (d.formato) {
    case 'perguntas':
      return 'São 5 perguntas, as mesmas para todo mundo. Quatro aquecem, e a última é um "ache o bug".';
    case 'ache-os-bugs':
      return `${SISTEMAS[d.sistema].resumo} Compare com as regras e aponte o que está errado.`;
    case 'sete-erros':
      return 'Compare o combinado com a tela que ficou pronta e toque em tudo que saiu diferente.';
    case 'escreva-o-teste':
      return 'Alguém quebrou uma regra do sistema. Complete um teste que passe na versão certa e falhe na versão com bug. Não programa? Os botões escrevem o código por você.';
  }
}

/** Quantos dias deste formato já passaram: é o que faz a abertura trocar. */
function vezDoFormato(dia: string, formato: FormatoDoDia): number {
  let n = 0;
  for (let d = INICIO_BUG_DO_DIA; d < dia; d = somarDias(d, 1)) if (formatoDoDia(d) === formato) n++;
  return n;
}

export interface PostDoDia {
  texto: string;
  svg: string;
}

export function postDoDia(dia: string): PostDoDia {
  const desafio = desafioDoDia(dia);
  const numero = numeroDoBug(dia);
  const aberturas = ABERTURAS[desafio.formato];
  const escreva = desafio.formato === 'escreva-o-teste';
  const minutos = escreva ? 3 : 2;
  const texto = [
    aberturas[vezDoFormato(dia, desafio.formato) % aberturas.length],
    '',
    `${apresentar(desafio).emoji} Bug do Dia #${numero} · ${nomeDoDesafio(desafio)}`,
    '',
    comoFunciona(desafio),
    '',
    `⏱️ Uns ${minutos} minutos, direto no navegador`,
    '🏆 Com um apelido, seu tempo entra no ranking do dia (se você quiser)',
    '🆓 Grátis, open source e sem cadastro',
    '',
    `▶ Jogue o de hoje: ${URL_BUG_DO_DIA}`,
    '',
    'Conta seu tempo nos comentários, mas sem entregar as respostas 👇',
    '',
    `#BugQuestIA #QA #TestesDeSoftware${escreva ? ' #Playwright #Cypress' : ''}`,
  ].join('\n');
  const chamada = conviteDoResultado({ formato: desafio.formato, respostas: Array<boolean>(desafio.total).fill(false) });
  return { texto, svg: svgCartaoConvite({ numero, dia, total: desafio.total, minutos, chamada, desafio: apresentar(desafio) }) };
}

export const DIAS_MAXIMO = 31;

/**
 * Lê o que veio depois de `npm run post-do-dia --`: uma ou mais datas e, se quiser,
 * `--dias N` para N dias seguidos a partir de cada uma. Sem data, é hoje.
 */
export function diasDoPedido(args: string[], hoje: string = diaBrasilia()): { dias: string[] } | { erro: string } {
  const datas: string[] = [];
  let quantos = 1;
  for (let i = 0; i < args.length; i++) {
    const [nome, junto] = args[i].split('=');
    if (nome === '--dias') {
      quantos = Number(junto ?? args[++i]);
      if (!Number.isInteger(quantos) || quantos < 1 || quantos > DIAS_MAXIMO) return { erro: `--dias precisa ser um número de 1 a ${DIAS_MAXIMO}.` };
      continue;
    }
    const data = args[i];
    // somarDias refaz a data: 2026-02-30 viraria 2026-03-02.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || somarDias(data, 0) !== data) return { erro: `Não entendi "${data}". Escreva a data assim: 2026-12-30.` };
    if (data < INICIO_BUG_DO_DIA) return { erro: `O Bug do Dia começou em ${INICIO_BUG_DO_DIA}. Escolha essa data ou uma depois.` };
    datas.push(data);
  }
  const dias = (datas.length ? datas : [hoje]).flatMap((d) => Array.from({ length: quantos }, (_, i) => somarDias(d, i)));
  return { dias: [...new Set(dias)].sort() };
}
