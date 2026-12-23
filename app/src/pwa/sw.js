/**
 * Service worker da versão web: guarda o jogo no aparelho para ele abrir sem internet.
 * O build (vite-plugin-pwa.ts) põe antes deste texto a VERSAO e os ARQUIVOS (endereços relativos).
 * Não guarda nem envia dados do aluno, e não mexe em pedidos para outros sites.
 */
/* global VERSAO, ARQUIVOS */
const PREFIXO = 'bugquest-';
const CACHE = PREFIXO + VERSAO;
const RAIZ = new URL('./', self.location.href);
const guardados = new Set(ARQUIVOS.map((a) => new URL(a, RAIZ).pathname));
/** Com a internet muito lenta, abre a cópia guardada. */
const ESPERA_MS = 4000;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      // Os arquivos de assets/ têm o conteúdo no nome; os outros precisam vir frescos.
      .then((c) => c.addAll(ARQUIVOS.map((a) => new Request(new URL(a, RAIZ), { cache: a.startsWith('assets/') ? 'default' : 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      // Mantém a versão anterior: uma aba aberta nela ainda pode pedir arquivos antigos.
      const nossos = (await caches.keys()).filter((n) => n.startsWith(PREFIXO) && n !== CACHE);
      await Promise.all(nossos.slice(0, -1).map((n) => caches.delete(n)));
      await self.clients.claim();
      for (const aba of await self.clients.matchAll()) aba.postMessage({ tipo: 'versao-pronta', arquivos: [...guardados] });
    })(),
  );
});

async function doCache(pedido) {
  const achado = await (await caches.open(CACHE)).match(pedido);
  if (achado) return achado;
  for (const nome of await caches.keys()) {
    const antigo = nome.startsWith(PREFIXO) && (await (await caches.open(nome)).match(pedido));
    if (antigo) return antigo;
  }
  return undefined;
}

/** Com internet, abre sempre a versão publicada; sem internet, a guardada. */
async function pagina(pedido) {
  const corte = new AbortController();
  const relogio = setTimeout(() => corte.abort(), ESPERA_MS);
  try {
    const r = await fetch(pedido, { signal: corte.signal });
    if (r.ok) return r;
    return (await doCache(RAIZ.href)) ?? r;
  } catch (erro) {
    const copia = await doCache(RAIZ.href);
    if (copia) return copia;
    throw erro;
  } finally {
    clearTimeout(relogio);
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== RAIZ.origin) return;
  if (e.request.mode === 'navigate') {
    if (url.pathname === RAIZ.pathname) e.respondWith(pagina(e.request));
  } else if (guardados.has(url.pathname) || url.pathname.startsWith(`${RAIZ.pathname}assets/`)) {
    e.respondWith(doCache(e.request).then((r) => r ?? fetch(e.request)));
  }
});
