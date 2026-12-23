import { expect, type Page } from '@playwright/test';
import type { Progresso } from '../src/estado/tipos';

/** Faz o onboarding completo com as opções padrão e cai na primeira lição. */
export async function fazerOnboarding(page: Page, nome = 'Ana Testadora') {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByLabel('Seu nome (vai no certificado)').fill(nome);
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
  await page.getByRole('button', { name: 'Começar minha primeira lição' }).click();
}

/** Ordena os itens do exercício "ordene" na ordem pedida, usando os botões ↑. */
export async function ordenar(page: Page, ordem: string[]) {
  for (let alvo = 0; alvo < ordem.length; alvo++) {
    for (let guarda = 0; guarda < 10; guarda++) {
      const textos = await page.getByRole('list', { name: 'Itens para ordenar' }).getByRole('listitem').allInnerTexts();
      const atual = textos.findIndex((t) => t.includes(ordem[alvo]));
      if (atual === alvo) break;
      await page.getByRole('button', { name: `Subir: ${ordem[alvo]}` }).click();
    }
  }
}

/** Muda o progresso salvo no navegador (IndexedDB) e recarrega a página. A função recebe o estado salvo e o argumento. */
export async function mudarProgresso<T>(page: Page, mudanca: Record<string, T>) {
  // O jogo grava em segundo plano: espera o perfil aparecer no banco antes de mexer.
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolver) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onerror = () => resolver(false);
        abrir.onsuccess = () => {
          const db = abrir.result;
          if (!db.objectStoreNames.contains('keyval')) return resolver(false);
          const ler = db.transaction('keyval').objectStore('keyval').get('bugquest-ia');
          ler.onsuccess = () => {
            db.close();
            resolver(!!ler.result && !!JSON.parse(ler.result).state.perfil);
          };
        };
      }),
  );
  await page.evaluate(
    (novo) =>
      new Promise<void>((resolver, rejeitar) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onsuccess = () => {
          const loja = abrir.result.transaction('keyval', 'readwrite').objectStore('keyval');
          const ler = loja.get('bugquest-ia');
          ler.onsuccess = () => {
            const bruto = JSON.parse(ler.result);
            Object.assign(bruto.state.progresso, novo);
            const gravar = loja.put(JSON.stringify(bruto), 'bugquest-ia');
            gravar.onsuccess = () => resolver();
            gravar.onerror = () => rejeitar(gravar.error);
          };
        };
      }),
    mudanca,
  );
  await page.reload();
}

/** Lê o que o jogo salvou no navegador. */
export const lerSalvo = (page: Page): Promise<{ perfil: { id: string }; progresso: Progresso }> =>
  page.evaluate(
    () =>
      new Promise((resolver) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onsuccess = () => {
          const ler = abrir.result.transaction('keyval').objectStore('keyval').get('bugquest-ia');
          ler.onsuccess = () => resolver(JSON.parse(ler.result).state);
        };
      }),
  );
