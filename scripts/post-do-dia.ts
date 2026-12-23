/**
 * npm run post-do-dia                          -> post de hoje
 * npm run post-do-dia -- 2026-12-30            -> post de um dia
 * npm run post-do-dia -- 2026-12-28 --dias 7   -> a semana inteira
 *
 * Escreve posts/<data>.txt e posts/<data>.png, sem contar nenhuma resposta.
 * Nada é publicado nem enviado: os arquivos ficam só na sua máquina.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser } from '@playwright/test';
import { ALTURA_CARTAO, LARGURA_CARTAO } from '../app/src/jogo/cartao';
import { deDia } from '../app/src/jogo/datas';
import { diasDoPedido, postDoDia } from '../app/src/jogo/postDoDia';
import { RAIZ } from './repo';

/** Serve o navegador do Playwright ou, sem ele, o Chrome ou o Edge do computador. */
async function abrirNavegador(): Promise<Browser | null> {
  for (const channel of [undefined, 'chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Tenta o próximo.
    }
  }
  return null;
}

const pedido = diasDoPedido(process.argv.slice(2));
if ('erro' in pedido) {
  console.error(`✖ ${pedido.erro}`);
  process.exit(1);
}

const pasta = join(RAIZ, 'posts');
mkdirSync(pasta, { recursive: true });
const navegador = await abrirNavegador();
try {
  const pagina = await navegador?.newPage({ viewport: { width: LARGURA_CARTAO, height: ALTURA_CARTAO }, deviceScaleFactor: 1 });
  for (const dia of pedido.dias) {
    const { texto, svg } = postDoDia(dia);
    const txt = join(pasta, `${dia}.txt`);
    // Um texto que você já ajustou não é apagado.
    const ajustado = existsSync(txt) && readFileSync(txt, 'utf8') !== `${texto}\n`;
    if (!ajustado) writeFileSync(txt, `${texto}\n`);
    if (pagina) {
      await pagina.setContent(`<body style="margin:0">${svg.replace('<svg ', '<svg style="display:block" ')}</body>`);
      await pagina.screenshot({ path: join(pasta, `${dia}.png`) });
    }
    const semana = deDia(dia).toLocaleDateString('pt-BR', { weekday: 'long' });
    console.log(`✔ ${dia} (${semana}): posts/${dia}.txt${pagina ? ` e posts/${dia}.png` : ''}${ajustado ? ' (mantive o texto que você mudou; apague o .txt para gerar de novo)' : ''}`);
  }
} finally {
  await navegador?.close();
}

if (!navegador) {
  console.error('✖ O texto saiu, mas a imagem precisa de um navegador. Rode "npx playwright install chromium" e tente de novo.');
  process.exit(1);
}
console.log('\nAgora, passo a passo:\n1. No dia do desafio, abra o LinkedIn e clique em "Começar publicação".\n2. Anexe a imagem (.png) e cole o texto (.txt).\n3. Publique no próprio dia: o link abre sempre o desafio de hoje.');
