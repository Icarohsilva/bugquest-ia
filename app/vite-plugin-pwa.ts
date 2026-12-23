import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const FONTE_SW = fileURLToPath(new URL('./src/pwa/sw.js', import.meta.url));

/** Só servem para prévias e para a loja do navegador: não ocupam espaço no aparelho. */
const FORA_DO_APARELHO = /^(sw\.js|manifest\.webmanifest|og\.png|index\.html|telas\/.*)$/;

export const MANIFESTO = {
  id: './',
  name: 'BugQuest.IA: Testes de Software com IA',
  short_name: 'BugQuest',
  description: 'Aprenda Testes de Software com IA jogando: um Bug do Dia por dia, 18 ilhas e modo relâmpago. Grátis e em português.',
  lang: 'pt-BR',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: '#f5f3ff',
  theme_color: '#6d28d9',
  categories: ['education', 'games'],
  icons: [
    { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icones/mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  screenshots: [
    { src: 'telas/mapa.png', sizes: '720x1480', type: 'image/png', form_factor: 'narrow', label: 'Mapa com as ilhas da trilha' },
    { src: 'telas/relampago.png', sizes: '720x1480', type: 'image/png', form_factor: 'narrow', label: 'Modo relâmpago: 60 segundos de verdadeiro ou falso' },
  ],
  shortcuts: [
    { name: 'Bug do Dia', url: './#/bug-do-dia', icons: [{ src: 'icones/icone-192.png', sizes: '192x192' }] },
    { name: 'Modo relâmpago', url: './#/relampago', icons: [{ src: 'icones/icone-192.png', sizes: '192x192' }] },
  ],
};

/** Monta o service worker para os arquivos de uma pasta de build. A versão muda quando qualquer arquivo muda. */
export function montarServiceWorker(pasta: string): string {
  const arquivos = readdirSync(pasta, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => relative(pasta, join(f.parentPath, f.name)).replaceAll('\\', '/'))
    .filter((f) => !FORA_DO_APARELHO.test(f))
    .sort();
  const fonte = readFileSync(FONTE_SW, 'utf8');
  const versao = createHash('sha256').update(fonte).update(readFileSync(join(pasta, 'index.html')));
  for (const f of arquivos) versao.update(f).update(readFileSync(join(pasta, f)));
  return `const VERSAO = '${versao.digest('hex').slice(0, 12)}';\nconst ARQUIVOS = ${JSON.stringify(['./', ...arquivos])};\n${fonte}`;
}

/** Deixa a versão web instalável e pronta para abrir sem internet. No jogo local (npm run dev) não faz nada. */
export function pluginPwa(ligado: boolean): Plugin {
  let base = '/';
  let raiz = '';
  return {
    name: 'bugquest-pwa',
    apply: 'build',
    configResolved(c) {
      base = c.base;
      raiz = c.root;
    },
    transformIndexHtml() {
      if (!ligado) return [];
      return [
        { tag: 'link', attrs: { rel: 'manifest', href: `${base}manifest.webmanifest` }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${base}icones/apple-180.png` }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: MANIFESTO.short_name }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#020617', media: '(prefers-color-scheme: dark)' }, injectTo: 'head' },
      ];
    },
    writeBundle(opcoes) {
      if (!ligado) return;
      const pasta = opcoes.dir ?? join(raiz, 'dist');
      writeFileSync(join(pasta, 'manifest.webmanifest'), JSON.stringify(MANIFESTO));
      writeFileSync(join(pasta, 'sw.js'), montarServiceWorker(pasta));
    },
  };
}
