import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { fazerOnboarding, lerSalvo, responderAfirmacao } from './ajudantes';

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
const semRolagemLateral = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
const afirmacao = (page: Page) => page.getByRole('heading', { level: 1 }).innerText();
/** O caminho do link que está no texto para compartilhar. */
const linkDoTexto = async (page: Page) => /#\/duelo\/\S+/.exec(await page.getByLabel('Texto para compartilhar').innerText())![0];

test('duelo entre dois navegadores: desafio, fantasma, placar, resposta e revanche', async ({ page: ana, browser, baseURL }, info) => {
  test.setTimeout(120_000);
  const { viewport, isMobile, hasTouch } = info.project.use;
  const contexto = await browser.newContext({ baseURL, viewport, isMobile, hasTouch });
  const bia = await contexto.newPage();
  const envios: string[] = [];
  for (const p of [ana, bia]) {
    // O espelho em meu-progresso/ é do servidor local (npm run dev), não sai do computador.
    p.on('request', (r) => r.method() !== 'GET' && !r.url().includes('/__bugquest/') && envios.push(r.url()));
    await p.clock.install({ time: new Date('2026-12-23T12:00:00-03:00') });
  }

  // Ana, sem cadastro, joga e cria o link.
  await ana.goto('/#/relampago');
  await ana.getByRole('button', { name: 'Começar' }).click();
  const primeira = await afirmacao(ana);
  for (const certo of [true, true, false, true]) await responderAfirmacao(ana, certo);
  await ana.clock.runFor(60_000);
  await expect(ana.getByRole('heading', { name: '2 pontos em 60 segundos' })).toBeVisible();
  await ana.getByLabel('Seu apelido no desafio (opcional)').fill('Ana Lima');
  await expect(ana.getByText('Use só letras, números, ponto, traço ou sublinhado, sem espaços.')).toBeVisible();
  await ana.getByLabel('Seu apelido no desafio (opcional)').fill('Ana');
  const desafio = await linkDoTexto(ana);

  // Bia, com cadastro, aceita: mesmas perguntas, com o fantasma da Ana ao lado.
  await fazerOnboarding(bia, 'Bia');
  await bia.goto(`/${desafio}`);
  await expect(bia.getByRole('heading', { name: 'Ana desafiou você!' })).toBeVisible();
  await expect(bia.getByText(/Foram 2 pontos em 60 segundos/)).toBeVisible();
  await expect(bia.getByText('Você joga com as mesmas perguntas, na mesma ordem.')).toBeVisible();
  expect(await violacoes(bia)).toEqual([]);
  await bia.getByRole('button', { name: 'Aceitar o duelo' }).click();
  expect(await afirmacao(bia)).toBe(primeira);
  await expect(bia.getByText('Ana: 0')).toBeVisible();
  for (let i = 0; i < 3; i++) await responderAfirmacao(bia, true);
  await bia.clock.runFor(5000);
  await expect(bia.getByText('Ana: 2')).toBeVisible();
  await expect(bia.getByText('Você está na frente')).toBeVisible();
  expect(await violacoes(bia)).toEqual([]);
  await semRolagemLateral(bia);
  await bia.clock.runFor(60_000);
  await expect(bia.getByRole('heading', { name: 'Você venceu o duelo!' })).toBeFocused();
  await expect(bia.getByRole('row', { name: 'Pontos 3 2' })).toBeVisible();
  await expect(bia.getByLabel('Texto para compartilhar')).toContainText('eu 3 × 2 Ana');
  await bia.clock.runFor(7000); // confete e aviso de conquista
  expect(await violacoes(bia)).toEqual([]);
  await semRolagemLateral(bia);
  const { progresso } = await lerSalvo(bia);
  expect(progresso.conquistas['duelo-1']).toBeTruthy();
  const resposta = await linkDoTexto(bia);

  // Reabrir o mesmo desafio mostra o placar, sem segunda tentativa.
  await bia.reload();
  await expect(bia.getByRole('heading', { name: 'Você venceu o duelo!' })).toBeVisible();
  await expect(bia.getByRole('button', { name: 'Aceitar o duelo' })).toHaveCount(0);

  // Ana abre o próprio link, depois a resposta da Bia, e parte para a revanche com outras perguntas.
  await ana.goto(`/${desafio}`);
  await expect(ana.getByRole('heading', { name: 'Este desafio é seu' })).toBeVisible();
  await ana.goto(`/${resposta}`);
  await expect(ana.getByRole('heading', { name: 'Bia venceu desta vez' })).toBeVisible();
  await expect(ana.getByRole('row', { name: 'Pontos 2 3' })).toBeVisible();
  expect(await violacoes(ana)).toEqual([]);
  await semRolagemLateral(ana);
  await ana.getByRole('button', { name: 'Jogar a revanche' }).click();
  await responderAfirmacao(ana, true);
  await ana.clock.runFor(61_000);
  await expect(ana.getByRole('heading', { name: '1 ponto em 60 segundos' })).toBeVisible();
  expect((await linkDoTexto(ana)).split('.')[1]).not.toBe(desafio.split('.')[1]);
  expect(envios).toEqual([]);
  await contexto.close();
});

test('link cortado avisa e leva para o modo relâmpago', async ({ page }) => {
  await page.goto('/#/duelo/1.abc.def.AH');
  await expect(page.getByRole('heading', { name: 'Este link de duelo está incompleto' })).toBeFocused();
  expect(await violacoes(page)).toEqual([]);
  await page.getByRole('link', { name: 'Jogar o modo relâmpago' }).click();
  await expect(page.getByRole('heading', { name: 'Modo relâmpago' })).toBeVisible();
});
