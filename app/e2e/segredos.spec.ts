import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fazerOnboarding } from './ajudantes';

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations;

/** Confere o aviso e fecha (a tela mostra no máximo 3 avisos por vez). */
async function conferirAviso(page: Page, titulo: string) {
  const aviso = page.locator('[role="status"] .cartao').filter({ hasText: titulo });
  await expect(aviso).toBeVisible();
  await aviso.getByRole('button', { name: 'Fechar aviso' }).click();
}

async function abrirGaleria(page: Page) {
  await page.goto('/#/mentor');
  return page.locator('section[aria-labelledby="conquistas"]');
}

test('a galeria mostra as 5 conquistas secretas como cadeado, com dica', async ({ page }) => {
  await fazerOnboarding(page);
  const galeria = await abrirGaleria(page);
  await expect(galeria.getByText('🔒 Conquista secreta')).toHaveCount(5);
  await expect(galeria.getByText(/0 de 5 achadas/)).toBeVisible();
  expect(await violacoes(page)).toEqual([]);
});

test('os 5 bugs escondidos desbloqueiam as conquistas secretas', async ({ page }) => {
  await fazerOnboarding(page);

  // 1. Endereço que não existe.
  await page.goto('/#/endereco-que-nao-existe');
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  await conferirAviso(page, 'Conquista secreta: Explorador(a) de URL');
  expect(await violacoes(page)).toEqual([]);

  // 2. Console do navegador.
  await page.goto('/#/');
  expect(await page.evaluate(() => window.bugquest?.achei())).toContain('Achou!');
  await conferirAviso(page, 'Conquista secreta: Olho no console');

  // 3. Estresse: 10 cliques seguidos no Bugo.
  const bugo = page.getByRole('button', { name: 'Bugo, o mascote' });
  for (let i = 0; i < 10; i++) await bugo.click();
  await conferirAviso(page, 'Conquista secreta: Teste de estresse');

  // 4. Valor-limite na cotação do dólar: o valor negativo não é aceito.
  await page.goto('/#/config');
  await page.getByRole('radio', { name: /Modo A/ }).check();
  const cotacao = page.getByLabel(/Cotação do dólar/);
  const antes = await cotacao.inputValue();
  await cotacao.fill('-1');
  await conferirAviso(page, 'Conquista secreta: Caçador(a) de limites');
  await expect(cotacao).toHaveValue(antes);

  // 5. Script no diário de bordo: aparece como texto, sem executar.
  await page.goto('/#/mentor');
  let alertou = false;
  page.on('dialog', (d) => ((alertou = true), void d.dismiss()));
  const diario = page.locator('section[aria-labelledby="diario"]');
  await diario.getByRole('textbox').fill('<img src=x onerror=alert(1)>');
  await diario.getByRole('button').first().click();
  await conferirAviso(page, 'Conquista secreta: Injeção frustrada');
  await expect(diario.getByText('<img src=x onerror=alert(1)>')).toBeVisible();
  expect(alertou).toBe(false);

  const galeria = await abrirGaleria(page);
  await expect(galeria.getByText(/5 de 5 achadas/)).toBeVisible();
  await expect(galeria.getByText('🔒 Conquista secreta')).toHaveCount(0);
});
