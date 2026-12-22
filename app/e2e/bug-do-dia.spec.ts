import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fazerOnboarding } from './ajudantes';

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations;

/** Marca o Bug do Dia de hoje como jogado direto no IndexedDB (como se a pessoa tivesse terminado). */
async function marcarComoJogado(page: Page, respostas: boolean[]) {
  await page.evaluate(
    (respostas) =>
      new Promise<void>((resolver, rejeitar) => {
        const d = new Date();
        const hoje = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const abrir = indexedDB.open('keyval-store');
        abrir.onerror = () => rejeitar(abrir.error);
        abrir.onsuccess = () => {
          const loja = abrir.result.transaction('keyval', 'readwrite').objectStore('keyval');
          const ler = loja.get('bugquest-ia');
          ler.onsuccess = () => {
            const bruto = JSON.parse(ler.result);
            bruto.state.progresso.bugDoDia = { [hoje]: { numero: 3, respostas, em: new Date().toISOString() } };
            const gravar = loja.put(JSON.stringify(bruto), 'bugquest-ia');
            gravar.onsuccess = () => resolver();
            gravar.onerror = () => rejeitar(gravar.error);
          };
        };
      }),
    respostas,
  );
}

test('quem chega pela primeira vez joga o Bug do Dia sem cadastro', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Quer provar antes\? Jogue o Bug do Dia/ }).click();
  await expect(page.getByRole('heading', { name: /Bug do Dia #\d+/ })).toBeVisible();
  await expect(page.getByText('Não gasta vidas e não precisa de cadastro')).toBeVisible();
  expect(await violacoes(page)).toEqual([]);

  await page.getByRole('button', { name: 'Começar o Bug do Dia' }).click();
  await expect(page.getByText(/Desafio 1 de 5/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Verificar' })).toBeDisabled();
  await page.waitForTimeout(500); // espera a animação de entrada terminar antes de medir o contraste
  expect(await violacoes(page)).toEqual([]);
});

test('o resultado mostra a grade, o texto para compartilhar e o convite para a trilha', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/bug-do-dia');
  await expect(page.getByRole('button', { name: 'Começar o Bug do Dia' })).toBeVisible();
  await marcarComoJogado(page, [true, false, true, true, true]);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Você achou o Bug do Dia!' })).toBeVisible();
  const texto = page.getByLabel('Texto para compartilhar');
  await expect(texto).toContainText('Bug do Dia #3 · 4/5 · achei o bug');
  await expect(texto).toContainText('🟩🟥🟩🟩🟩');
  await expect(texto).toContainText('/jogar/#/bug-do-dia');
  await expect(page.getByText(/Próximo bug em \d\d:\d\d:\d\d/)).toBeVisible();

  await page.getByRole('button', { name: 'Copiar texto' }).click();
  await expect(page.getByText('Resultado copiado!')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Postar no LinkedIn' })).toHaveAttribute('href', /linkedin\.com\/sharing\/share-offsite/);
  expect(await violacoes(page)).toEqual([]);

  await page.getByText('Ver as respostas de hoje').click();
  await expect(page.locator('details li')).toHaveCount(5);

  await page.getByRole('link', { name: 'Começar a trilha (leva 2 minutos)' }).click();
  await expect(page.getByLabel('Seu nome (vai no certificado)')).toBeVisible();
});

test('com cadastro, o Bug do Dia aparece no mapa', async ({ page }) => {
  await fazerOnboarding(page);
  await page.goto('/#/');
  const cartao = page.getByRole('link', { name: /Bug do Dia #\d+/ });
  await expect(cartao).toContainText('5 desafios, 2 minutos');
  await cartao.click();
  await expect(page.getByRole('button', { name: 'Começar o Bug do Dia' })).toBeVisible();
});
