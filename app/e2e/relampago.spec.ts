import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { parse } from 'yaml';
import { fazerOnboarding, lerSalvo } from './ajudantes';

// O sorteio muda a cada partida, então a resposta sai do conteúdo, pela afirmação na tela.
const base = new URL('../../conteudo/base/', import.meta.url);
const gabarito = new Map<string, boolean>();
for (const ilha of readdirSync(base)) {
  for (const arquivo of readdirSync(new URL(`${ilha}/`, base)).filter((a) => a.startsWith('licao-'))) {
    for (const e of parse(readFileSync(new URL(`${ilha}/${arquivo}`, base), 'utf8')).exercicios) if (e.tipo === 'verdadeiro-falso') gabarito.set(e.afirmacao, e.resposta);
  }
}

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
const semRolagemLateral = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

async function responder(page: Page, certo: boolean, teclado = false) {
  const afirmacao = await page.getByRole('heading', { level: 1 }).innerText();
  expect(gabarito.has(afirmacao), afirmacao).toBe(true);
  const valor = gabarito.get(afirmacao) === certo;
  await page.clock.runFor(400);
  if (teclado) await page.keyboard.press(valor ? 'ArrowLeft' : 'ArrowRight');
  else await page.getByRole('button', { name: valor ? 'Verdadeiro' : 'Falso' }).click();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(afirmacao);
}

test('sem cadastro: joga, erra, o tempo acaba, compartilha e joga de novo', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const envios: string[] = [];
  page.on('request', (r) => r.method() !== 'GET' && envios.push(r.url()));
  await page.clock.install({ time: new Date('2026-12-23T12:00:00-03:00') });
  await page.goto('/#/relampago');
  await expect(page.getByRole('heading', { name: 'Modo relâmpago' })).toBeVisible();
  expect(await violacoes(page)).toEqual([]);
  await page.getByRole('button', { name: 'Começar' }).click();
  for (let i = 0; i < 5; i++) await responder(page, true);
  await expect(page.getByText('6 pontos')).toBeVisible();
  await expect(page.getByText('🔥 5 seguidos · vale 2')).toBeVisible();
  expect(await violacoes(page)).toEqual([]);
  await semRolagemLateral(page);
  await responder(page, false);
  await expect(page.getByText('5 pontos')).toBeVisible();
  await expect(page.getByText(/❌ Era (verdadeiro|falso): −1 ponto e −3 s/)).toBeVisible();
  expect(await violacoes(page)).toEqual([]);

  await page.clock.runFor(60_000);
  await expect(page.getByRole('heading', { name: '5 pontos em 60 segundos' })).toBeFocused();
  await expect(page.getByText('Seu primeiro recorde!')).toBeVisible();
  await expect(page.getByText('5 acertos · 1 erro · melhor sequência: 5 · +5 XP')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Para acertar na próxima' }).getByRole('listitem')).toHaveCount(1);
  await page.getByRole('button', { name: 'Copiar texto' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Você passa de 5 pontos? https://icarohsilva.github.io/bugquest-ia/jogar/#/relampago');
  await page.clock.runFor(5000); // confete
  expect(await violacoes(page)).toEqual([]);
  await semRolagemLateral(page);

  await page.getByRole('button', { name: 'Jogar de novo' }).click();
  await expect(page.getByText('0 pontos')).toBeVisible();
  await responder(page, true);
  await page.clock.runFor(61_000);
  await expect(page.getByRole('heading', { name: '1 ponto em 60 segundos' })).toBeVisible();
  await expect(page.getByText('Seu recorde: 5')).toBeVisible();
  expect(envios).toEqual([]);

  await page.getByRole('link', { name: 'Começar a trilha (leva 2 minutos)' }).click();
  await expect(page.getByLabel('Seu nome (vai no certificado)')).toBeVisible();
});

test('com cadastro: abre pelo mapa, joga só com as setas e o recorde aparece no mapa', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00-03:00') });
  await fazerOnboarding(page);
  await page.goto('/#/');
  await page.getByRole('link', { name: /Modo relâmpago/ }).click();
  await expect(page.getByRole('navigation')).toHaveCount(0); // tela imersiva, sem o menu do topo
  await page.getByRole('button', { name: 'Começar' }).press('Enter');
  for (let i = 0; i < 7; i++) await responder(page, true, true);
  await page.clock.runFor(61_000);
  await expect(page.getByRole('heading', { name: '10 pontos em 60 segundos' })).toBeVisible();
  await page.clock.runFor(1000);
  const { progresso } = await lerSalvo(page);
  expect(progresso.relampago).toEqual({ recorde: 10, em: '2026-12-23', partidas: 1 });
  expect(progresso.conquistas['relampago-10']).toBeTruthy();
  expect(progresso.vidas.quantidade).toBe(5);
  await expect(page.getByText('Conquista: Reflexo de QA')).toBeVisible();
  await page.goto('/#/');
  await expect(page.getByRole('link', { name: /Modo relâmpago/ })).toContainText('Seu recorde: 10');
});
