/** Instalação, versão nova e conexão da versão web. Fica fora do progresso salvo: é estado do aparelho. */
import { useSyncExternalStore } from 'react';
import { MODO_WEB } from '../config';

interface ConviteDoNavegador extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type FormaDeInstalar = 'instalado' | 'botao' | 'iphone' | 'android' | 'computador';

export function formaDeInstalar(a: { agente: string; toques: number; comoApp: boolean; temConvite: boolean }): FormaDeInstalar {
  if (a.comoApp) return 'instalado';
  if (a.temConvite) return 'botao';
  // O iPad se apresenta como Mac, mas tem tela de toque.
  if (/iPhone|iPad|iPod/.test(a.agente) || (/Macintosh/.test(a.agente) && a.toques > 1)) return 'iphone';
  return /Android/.test(a.agente) ? 'android' : 'computador';
}

interface EstadoPwa {
  forma: FormaDeInstalar;
  versaoNova: boolean;
  semInternet: boolean;
}

let convite: ConviteDoNavegador | null = null;
let instalouAgora = false;
let estado: EstadoPwa = { forma: 'computador', versaoNova: false, semInternet: false };
const ouvintes = new Set<() => void>();

function mudar(m: Partial<EstadoPwa> = {}) {
  const comoApp = instalouAgora || !!window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  estado = { ...estado, forma: formaDeInstalar({ agente: navigator.userAgent, toques: navigator.maxTouchPoints, comoApp, temConvite: !!convite }), semInternet: navigator.onLine === false, ...m };
  for (const avisar of ouvintes) avisar();
}

export const usePwa = (): EstadoPwa =>
  useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar);
      return () => ouvintes.delete(avisar);
    },
    () => estado,
  );

/** Abre o convite do navegador. Ele só pode ser usado uma vez. */
export async function instalar(): Promise<boolean> {
  const atual = convite;
  if (!atual) return false;
  const { outcome } = await atual.prompt();
  convite = null;
  mudar();
  return outcome === 'accepted';
}

/** Chamado uma vez, antes de desenhar a tela: o convite do navegador pode chegar cedo. */
export function iniciarPwa() {
  if (!MODO_WEB) return;
  mudar();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    convite = e as ConviteDoNavegador;
    mudar();
  });
  window.addEventListener('appinstalled', () => {
    convite = null;
    instalouAgora = true;
    mudar();
  });
  window.addEventListener('online', () => mudar());
  window.addEventListener('offline', () => mudar());
  // Pede ao navegador para não apagar o progresso quando faltar espaço.
  if (estado.forma === 'instalado') void navigator.storage?.persist?.().catch(() => false);
  if (!('serviceWorker' in navigator)) return;

  const minhaEntrada = new URL(import.meta.url).pathname;
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.tipo === 'versao-pronta' && !e.data.arquivos.includes(minhaEntrada)) mudar({ versaoNova: true });
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then((r) => {
        // O app instalado pode ficar dias aberto: procura versão nova sempre que a pessoa volta.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void r.update().catch(() => undefined);
        });
      })
      .catch(() => undefined); // Sem service worker, o jogo funciona como antes.
  });
}
