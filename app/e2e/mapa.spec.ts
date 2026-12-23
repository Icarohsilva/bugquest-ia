import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fazerOnboarding, lerSalvo, mudarProgresso } from './ajudantes';

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
const semRolagemLateral = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
/** Animações que não acabam sozinhas. */
const infinitas = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length);
const aprovadoNaIlha1 = {
  avaliacoes: [{ ilha: 1, nota: 8, aprovado: true, data: '2026-12-01T12:00:00Z', hashEntrega: 'x' }],
  xp: [{ data: '2026-12-01', xp: 900, motivo: 'teste' }],
  mapaVisto: { ilha: 1, nivel: 0 },
};

async function abrirMapa(page: Page) {
  await fazerOnboarding(page);
  await mudarProgresso(page, aprovadoNaIlha1);
  await page.goto('/#/');
  await expect(page.getByRole('heading', { name: /Temporada 1/ })).toBeVisible();
}

test('mapa vivo: o Bugo evolui, navega até a ilha nova e as animações podem parar', async ({ page }) => {
  await abrirMapa(page);
  await expect(page.getByText('O Bugo evoluiu! Agora ele tem um crachá de QA.')).toBeVisible();
  await page.getByText('Evolução do Bugo: fase 2 de 6').click();
  await expect(page.getByText('Em QA Pleno, ganha asas.')).toBeVisible();

  // O barco sai da Ilha 1 e só chega à 2 depois que o aluno a vê.
  expect((await lerSalvo(page)).progresso.mapaVisto).toEqual({ ilha: 1, nivel: 1 });
  const barco = page.locator('[data-barco]');
  const saida = (await barco.boundingBox())!.x;
  await page.getByRole('button', { name: /Ver onde estou no mapa/ }).click();
  const ilha2 = page.getByRole('link', { name: /Ilha 2 · mês 1 · Em andamento/ });
  await expect(ilha2).toBeFocused();
  await expect(ilha2).toBeInViewport();
  await expect.poll(async () => (await lerSalvo(page)).progresso.mapaVisto?.ilha, { timeout: 10_000 }).toBe(2);
  expect(Math.abs((await barco.boundingBox())!.x - saida)).toBeGreaterThan(100);

  expect(await infinitas(page)).toBeGreaterThan(5);
  await page.getByRole('button', { name: /Pausar as animações/ }).click();
  expect(await infinitas(page)).toBe(0);
  expect(await violacoes(page)).toEqual([]);
  await semRolagemLateral(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await semRolagemLateral(page);

  await page.reload();
  await expect(page.getByRole('button', { name: /Ligar as animações/ })).toBeVisible();
  await expect(page.getByText(/O Bugo evoluiu/)).toHaveCount(0);
  expect(await infinitas(page)).toBe(0);

  await ilha2.click();
  await expect(page).toHaveURL(/#\/ilha\/2$/);
});

test('quem pede menos movimento vê o mapa parado, já na ilha certa', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await abrirMapa(page);
  await expect.poll(async () => (await lerSalvo(page)).progresso.mapaVisto?.ilha).toBe(2);
  await page.waitForTimeout(300);
  expect(await infinitas(page)).toBe(0);
  expect(await violacoes(page)).toEqual([]);
});
