import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { fazerOnboarding } from './ajudantes';

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations;

test('cria o cartão de uma conquista: imagem 1080x1350 e texto do post com o link do jogo', async ({ page, context, browserName }) => {
  const erros: string[] = [];
  page.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  await fazerOnboarding(page);
  // Ganha uma conquista secreta e abre a galeria.
  await page.goto('/#/endereco-que-nao-existe');
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
  await page.goto('/#/mentor');
  const galeria = page.locator('section[aria-labelledby="conquistas"]');
  await expect(galeria.getByRole('button', { name: /Criar cartão para postar/ })).toHaveCount(1);
  await galeria.getByRole('button', { name: 'Criar cartão para postar: Explorador(a) de URL' }).click();

  const painel = page.locator('section[aria-labelledby="cartao-para-postar"]');
  await expect(painel.getByRole('heading', { name: /Cartão para postar: Explorador\(a\) de URL/ })).toBeFocused();
  await expect(painel.getByRole('img', { name: /Prévia do cartão/ })).toBeVisible();
  // A secreta não conta como achar.
  await expect(painel.getByText('Abriu um endereço que não existe', { exact: false })).toHaveCount(0);

  const [download] = await Promise.all([page.waitForEvent('download'), painel.getByRole('button', { name: 'Baixar imagem' }).click()]);
  expect(download.suggestedFilename()).toBe('conquista-bugquest-segredo-url.png');
  const png = readFileSync((await download.path())!);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1350]);

  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await painel.getByRole('button', { name: 'Copiar texto do post' }).click();
    await expect(painel.getByText('Texto do post copiado!')).toBeVisible();
    const texto = await page.evaluate(() => navigator.clipboard.readText());
    expect(texto).toContain('Explorador(a) de URL');
    expect(texto).toContain('/bugquest-ia/jogar/');
  }
  expect(await violacoes(page)).toEqual([]);

  await painel.getByRole('button', { name: 'Fechar' }).click();
  await expect(painel).toHaveCount(0);
  expect(erros).toEqual([]);
});
