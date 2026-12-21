import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fazerOnboarding } from './ajudantes';

const verificarA11y = async (page: import('@playwright/test').Page) => {
  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
};

test('onboarding sem violações de acessibilidade', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await verificarA11y(page);
});

for (const rota of ['#/', '#/ilha/1', '#/licao/1/por-que-testar', '#/mentor', '#/certificados', '#/config', '#/avaliacao/1']) {
  test(`tela ${rota} sem violações de acessibilidade`, async ({ page }) => {
    await fazerOnboarding(page);
    await page.goto(`/${rota}`);
    await expect(page.locator('main#conteudo')).toBeVisible();
    await page.waitForTimeout(300);
    await verificarA11y(page);
  });
}
