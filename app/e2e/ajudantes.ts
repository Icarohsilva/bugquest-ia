import { expect, type Page } from '@playwright/test';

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
