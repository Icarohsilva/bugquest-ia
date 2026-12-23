import { cpSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';
import { montarServiceWorker } from '../vite-plugin-pwa';
import { BASE } from './montar';

const TIPOS: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

interface Site {
  url: string;
  pasta: string;
  publicar: (pasta: string) => void;
  desligar: () => Promise<void>;
}

const test = base.extend<{ site: Site }>({
  site: async ({ context }, usar) => {
    // Nenhum teste fala com o ranking de verdade.
    await context.route(/supabase\.co/, (r) => r.abort());
    const original = process.env.BUGQUEST_PASTA_WEB!;
    let pasta = original;
    const servidor = createServer((req, res) => {
      const caminho = new URL(req.url!, 'http://x').pathname;
      const nome = caminho === BASE ? 'index.html' : caminho.slice(BASE.length);
      try {
        const corpo = readFileSync(join(pasta, nome));
        res.writeHead(200, { 'Content-Type': TIPOS[extname(nome)] ?? 'application/octet-stream' }).end(corpo);
      } catch {
        res.writeHead(404).end();
      }
    });
    await new Promise<void>((ok) => servidor.listen(0, 'localhost', ok));
    const desligar = () =>
      new Promise<void>((ok) => {
        servidor.close(() => ok());
        servidor.closeAllConnections();
      });
    await usar({ url: `http://localhost:${(servidor.address() as AddressInfo).port}${BASE}`, pasta: original, publicar: (p) => (pasta = p), desligar });
    await desligar();
  },
});

/** Espera o jogo terminar de se guardar no aparelho. */
const guardado = (page: Page) => page.waitForFunction(() => !!navigator.serviceWorker.controller);

async function cadastrar(page: Page, url: string) {
  await page.goto(url);
  await page.getByLabel('Seu nome (vai no certificado)').fill('Ana');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Começar minha primeira lição' }).click();
  await page.goto(`${url}#/`);
  await expect(page.getByRole('heading', { name: /Olá, Ana/ })).toBeVisible();
}

/** O Chromium dos testes não oferece instalação sozinho: imita o convite do navegador. */
const convidar = (page: Page, outcome: 'accepted' | 'dismissed') =>
  page.evaluate((resposta) => {
    const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: () => Promise.resolve({ outcome: resposta }) });
    window.dispatchEvent(e);
  }, outcome);

test('depois da primeira visita, o jogo inteiro abre sem internet', async ({ page, site, context }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await cadastrar(page, site.url);
  await guardado(page);
  await site.desligar();
  await context.setOffline(true);

  await page.reload();
  await expect(page.getByRole('heading', { name: /Olá, Ana/ })).toBeVisible();
  await expect(page.getByText('📴 Sem internet')).toBeVisible();

  await page.goto(`${site.url}#/bug-do-dia`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto(`${site.url}#/relampago`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // O gerador de PDF vem num arquivo separado, que só é pedido na hora de usar.
  const pdf = readdirSync(join(site.pasta, 'assets')).find((f) => f.startsWith('jspdf'))!;
  expect(await page.evaluate((u) => fetch(u).then((r) => r.ok), `${site.url}assets/${pdf}`)).toBe(true);
  expect(erros).toEqual([]);
});

test('versão nova: quem está com a antiga aberta recebe o aviso e atualiza quando quiser', async ({ page, site }) => {
  await cadastrar(page, site.url);
  await guardado(page);
  await expect(page.getByText('Tem versão nova do jogo.')).toHaveCount(0);

  const nova = mkdtempSync(join(tmpdir(), 'bugquest-web-nova-'));
  try {
    cpSync(site.pasta, nova, { recursive: true });
    const html = readFileSync(join(nova, 'index.html'), 'utf8');
    const entrada = /src="[^"]*assets\/([^"]+\.js)"/.exec(html)![1];
    renameSync(join(nova, 'assets', entrada), join(nova, 'assets', 'entrada-nova.js'));
    writeFileSync(join(nova, 'index.html'), html.replace(entrada, 'entrada-nova.js'));
    writeFileSync(join(nova, 'sw.js'), montarServiceWorker(nova));
    site.publicar(nova);

    // O jogo procura versão nova quando a pessoa volta para ele.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.getByText('Tem versão nova do jogo.')).toBeVisible();
    await page.getByRole('button', { name: 'Atualizar agora' }).click();
    await expect(page.locator('script[src*="entrada-nova.js"]')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: /Olá, Ana/ })).toBeVisible();
    await expect(page.getByText('Tem versão nova do jogo.')).toHaveCount(0);

    await site.desligar();
    await page.reload();
    await expect(page.getByRole('heading', { name: /Olá, Ana/ })).toBeVisible();
  } finally {
    rmSync(nova, { recursive: true, force: true });
  }
});

test('o manifesto e os ícones estão certos para o navegador oferecer a instalação', async ({ page, site, request }) => {
  await page.goto(site.url);
  const endereco = new URL((await page.locator('link[rel="manifest"]').getAttribute('href'))!, site.url);
  const m = await (await request.get(endereco.href)).json();
  expect(new URL(m.start_url, endereco).pathname).toBe(BASE);
  expect(m.display).toBe('standalone');
  const imagens = [...m.icons, ...m.screenshots] as { src: string; sizes: string }[];
  for (const i of imagens) {
    const png = await (await request.get(new URL(i.src, endereco).href)).body();
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, i.src).toBe(i.sizes);
  }
  const cdp = await page.context().newCDPSession(page);
  const { errors } = await cdp.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  // As janelas de teste são anônimas, e nelas o navegador nunca instala nada.
  expect(installabilityErrors.map((e) => e.errorId).filter((e) => e !== 'in-incognito')).toEqual([]);
});

test('convite no mapa: instala pelo botão, aceita "agora não" e continua em Configurações', async ({ page, site }) => {
  page.on('console', (m) => console.log('  [pagina]', m.text()));
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (v: unknown, k?: IDBValidKey) {
      const c = typeof v === 'string' ? JSON.parse(v).state?.config?.instalarDispensado : '?';
      const n = Math.round(performance.now());
      console.log(`put ${n} dispensado=${c}`);
      this.transaction.addEventListener('complete', () => console.log(`gravou ${n}`));
      this.transaction.addEventListener('abort', () => console.log(`ABORTOU ${n} ${this.transaction.error}`));
      return put.call(this, v, k);
    };
    addEventListener('pagehide', () => console.log(`saindo ${Math.round(performance.now())}`));
    addEventListener('beforeinstallprompt', (e) => console.log(`convite do navegador real=${e.isTrusted}`));
    addEventListener('click', (e) => console.log(`clique ${Math.round(performance.now())} ${(e.target as HTMLElement).innerText}`), true);
  });
  const estado = (onde: string) => page.evaluate(() => new Promise<string>((r) => { const o = indexedDB.open('keyval-store'); o.onsuccess = () => { const g = o.result.transaction('keyval').objectStore('keyval').get('bugquest-ia'); g.onsuccess = () => r(`dispensado=${JSON.parse(g.result).state.config.instalarDispensado} convites=${document.querySelectorAll('#instalar-mapa').length} sw=${!!navigator.serviceWorker.controller}`); }; })).then((x) => console.log('  >>', onde, x));
  await cadastrar(page, site.url);
  await page.getByRole('button', { name: 'Ver como instalar' }).click();
  await expect(page.getByText(/Adicionar à tela inicial/)).toBeVisible();
  expect((await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).include('section[aria-labelledby="instalar-mapa"]').analyze()).violations).toEqual([]);

  await convidar(page, 'dismissed');
  await estado('antes do clique');
  await page.getByRole('button', { name: 'Agora não' }).click();
  await expect(page.getByRole('heading', { name: /Instale o BugQuest/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Olá, Ana/ })).toBeVisible();
  await estado('depois de recarregar');
  await page.waitForTimeout(500);
  await estado('500 ms depois');
  await expect(page.getByRole('heading', { name: /Instale o BugQuest/ })).toHaveCount(0);

  await page.goto(`${site.url}#/config`);
  await convidar(page, 'accepted');
  await page.getByRole('button', { name: 'Instalar', exact: true }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(page.getByText(/já instalou o BugQuest/)).toBeVisible();
});
