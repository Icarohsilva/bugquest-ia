/** Conversa com o servidor das ligas. Só envia algo de quem escolheu participar. */
import { URL_LIGAS } from '../config';
import { grade } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { semanaAtual, temporadaNaSemana, xpNaSemana, type VisaoDasLigas } from './ligas';
import { ErroRanking, pedir, sairDasLigas } from './ranking';

const MOTIVOS: Record<string, string> = {
  'fora-do-ar': 'As ligas estão fora do ar agora. Seu XP continua guardado aqui.',
  'outra-semana': 'O relógio deste aparelho está em outra semana. Acerte a data e a hora para entrar na disputa.',
};
export const motivoDaLiga = (e: unknown) => (e instanceof ErroRanking ? (MOTIVOS[e.codigo] ?? e.message) : MOTIVOS['fora-do-ar']);

// Um pedido por vez: um envio atrasado nunca recoloca na liga quem acabou de sair.
let fila: Promise<unknown> = Promise.resolve();
function emFila<T>(f: () => Promise<T>): Promise<T> {
  const r = fila.then(f, f);
  fila = r.catch(() => {});
  return r;
}

/** Envia apelido, temporada e XP da semana, se o servidor ainda não tiver este XP. */
export const enviarXpDaSemana = (): Promise<VisaoDasLigas | null> =>
  emFila(async () => {
    const { liga, xp: ganhos, avaliacoes } = useJogo.getState().progresso;
    const semana = semanaAtual();
    const xp = xpNaSemana(ganhos, semana);
    if (!liga || xp <= (liga.enviado?.semana === semana ? liga.enviado.xp : 0)) return null;
    const temporada = temporadaNaSemana(avaliacoes.filter((a) => a.aprovado), semana, grade);
    const visao = await pedir<VisaoDasLigas>({ acao: 'enviar', codigo: liga.codigo, semana, temporada, apelido: liga.apelido, xp }, URL_LIGAS);
    useJogo.getState().confirmarEnvioDaLiga(liga.codigo, { semana, xp });
    return visao;
  });

export const verLigas = (): Promise<VisaoDasLigas> => emFila(() => pedir<VisaoDasLigas>({ acao: 'ver', codigo: useJogo.getState().progresso.liga?.codigo }, URL_LIGAS));

/** Apaga tudo do servidor antes de esquecer o código. */
export const sairDaLiga = (): Promise<void> =>
  emFila(async () => {
    const codigo = useJogo.getState().progresso.liga?.codigo;
    if (codigo) await sairDasLigas(codigo);
    useJogo.getState().esquecerLiga();
  });
