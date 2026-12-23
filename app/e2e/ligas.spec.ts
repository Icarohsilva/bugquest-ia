import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { diaLocal, semanaISO } from '../src/jogo/datas';
import { montarLigas, semanaAnterior, type CandidatoALiga } from '../src/jogo/ligas';
import { grade } from './grade';
import { fazerOnboarding, mudarProgresso } from './ajudantes';

const semana = semanaISO();
const passada = semanaAnterior(semana);
const pessoa = (usuario: string, xp: number, xpAntes = 0): CandidatoALiga => ({ usuario, apelido: usuario.toUpperCase(), xpPorSemana: { [semana]: xp, [passada]: xpAntes }, ilhasConcluidas: [], alertas: [] });

async function abrirPraca(page: Page, pessoas: CandidatoALiga[], daSemana = semana) {
  const placar = { geradoEm: new Date().toISOString(), semana: daSemana, ligas: montarLigas(pessoas, daSemana, grade), semanaPassada: { semana: semanaAnterior(daSemana), ligas: montarLigas(pessoas, semanaAnterior(daSemana), grade) }, ranking: [] };
  await page.route('**/placar.json', (r) => r.fulfill({ json: placar }));
  await page.route('**/praca.json', (r) => r.fulfill({ json: { geradoEm: placar.geradoEm, discussoes: [], feed: [] } }));
  await fazerOnboarding(page);
  await mudarProgresso(page, { xp: [{ data: diaLocal(), xp: 250, motivo: 'teste' }] });
  await page.goto('/#/praca');
  await expect(page.getByRole('heading', { name: /Ligas da semana/ })).toBeVisible();
}

test('ligas: quem não participa vê como entrar; quem participa vê a posição e quem passar', async ({ page }) => {
  await abrirPraca(page, [pessoa('bia', 300, 80), pessoa('ana', 200, 90), pessoa('caio', 100)]);
  await expect(page.getByText('Sua liga seria a da Temporada 1, com 250 XP nesta semana.')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Classificação da Temporada 1' }).getByRole('listitem')).toHaveText([/1º.*BIA.*300 XP/, /2º.*ANA.*200 XP/, /3º.*CAIO.*100 XP/]);
  await page.getByRole('button', { name: 'Temporada 3' }).click();
  await expect(page.getByText('O primeiro lugar está vago.')).toBeVisible();

  await page.goto('/#/config');
  await page.getByLabel('Seu usuário do GitHub').fill('Ana');
  await page.getByLabel('Aparecer no ranking e nas ligas da semana').check();
  await page.goto('/#/praca');
  await expect(page.getByText('Com seus 250 XP desta semana, você fica em 2º lugar.')).toBeVisible();
  await expect(page.getByText('Faltam 51 XP para passar BIA.')).toBeVisible();
  await expect(page.getByText(/O placar ainda mostra 200 XP/)).toBeVisible();
  await expect(page.getByText('Você ficou em 1º lugar na semana passada!')).toBeVisible();
  await page.getByText(/Pódio da semana passada/).click();

  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test('ligas: na virada da semana, avisa que o placar ainda é o da semana encerrada', async ({ page }) => {
  await abrirPraca(page, [pessoa('bia', 300, 80)], passada);
  await expect(page.getByText(/semana encerrada\. A nova já começou/)).toBeVisible();
});
