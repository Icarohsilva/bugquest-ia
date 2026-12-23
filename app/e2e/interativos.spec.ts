import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { parse } from 'yaml';
import { LicaoSchema, type Exercicio, type Licao } from '../src/schemas';
import { fazerOnboarding, mudarProgresso, responderInterativo } from './ajudantes';

const licao = (ilha: string, numero: string): Licao => LicaoSchema.parse(parse(readFileSync(new URL(`../../conteudo/base/ilha-${ilha}/licao-${numero}.yaml`, import.meta.url), 'utf8')));
const achar = (l: Licao, tipo: Exercicio['tipo']) => l.exercicios.find((e) => e.tipo === tipo)!;
const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
const semRolagemLateral = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

/** Abre a revisão com um único exercício pendente. */
async function abrir(page: Page, ilha: number, l: Licao, ex: Exercicio) {
  await fazerOnboarding(page);
  await mudarProgresso(page, { revisao: [{ ilha, licao: l.id, exercicio: ex.id, caixa: 0, proximaEm: '2020-01-01' }] });
  await page.goto('/#/revisao');
  await expect(page.locator('#enunciado')).toHaveText(ex.enunciado);
}

test('teste o app: avisa campo vazio, lista os testes e aceita o que revela o defeito', async ({ page }) => {
  const l = licao('03', '03');
  const ex = achar(l, 'teste-o-app') as Extract<Exercicio, { tipo: 'teste-o-app' }>;
  await abrir(page, 3, l, ex);
  const verificar = page.getByRole('button', { name: 'Verificar' });
  await page.getByRole('button', { name: ex.botao }).click();
  await expect(page.getByText('Digite um número inteiro em “Idade”.')).toBeVisible();
  await page.getByLabel('Idade', { exact: true }).fill('30');
  await page.getByLabel('Idade', { exact: true }).press('Enter');
  await page.getByLabel('Idade', { exact: true }).press('Enter');
  await expect(page.getByRole('radio')).toHaveCount(1);
  await expect(verificar).toBeDisabled();
  await responderInterativo(page, ex, true);
  await expect(page.getByRole('radio')).toHaveCount(2);
  expect(await violacoes(page)).toEqual([]);
  await semRolagemLateral(page);
  await verificar.click();
  await expect(page.getByText('Mandou bem!')).toBeVisible();
  await expect(page.getByText(/O app mostrou “.+”, mas a regra pede “.+”\./)).toBeVisible();
});

test('monte a tabela: preenche só com o teclado e diz o que ficou errado', async ({ page }) => {
  const l = licao('03', '05');
  const ex = achar(l, 'monte-a-tabela') as Extract<Exercicio, { tipo: 'monte-a-tabela' }>;
  await abrir(page, 3, l, ex);
  const celula = page.getByRole('button', { name: `Regra 1, ${ex.condicoes[0]}` });
  await celula.focus();
  await page.keyboard.press('Space');
  await expect(celula).toHaveAccessibleName(`Regra 1, ${ex.condicoes[0]} sim`);
  await page.keyboard.press('Space');
  await expect(celula).toHaveAccessibleName(`Regra 1, ${ex.condicoes[0]} não`);
  await celula.press('Space');
  // Falta o resto da tabela.
  await expect(page.getByRole('button', { name: 'Verificar' })).toBeDisabled();
  await page.reload();
  await responderInterativo(page, ex, false);
  expect(await violacoes(page)).toEqual([]);
  await semRolagemLateral(page);
  await page.getByRole('button', { name: 'Verificar' }).click();
  await expect(page.getByText('Quase lá!')).toBeVisible();
  await expect(page.getByText('Na sua tabela, ações trocadas: 1.')).toBeVisible();
});

test('pegue a mentira: pergunta, duvida, muda de ideia e aponta a resposta falsa', async ({ page }) => {
  const l = licao('01', '07');
  const ex = achar(l, 'pegue-a-mentira') as Extract<Exercicio, { tipo: 'pegue-a-mentira' }>;
  await abrir(page, 1, l, ex);
  const conversa = page.getByRole('region', { name: 'Conversa com a IA' });
  for (const [i, c] of ex.conversa.entries()) {
    await page.getByRole('button', { name: c.pergunta }).click();
    await expect(conversa.getByText(c.resposta)).toBeVisible();
    await page.keyboard.press('Tab'); // o foco foi para a resposta: o próximo é o botão dela
    await expect(page.getByRole('button', { name: 'É mentira' }).nth(i)).toBeFocused();
    await page.getByRole('button', { name: 'Tem certeza?' }).nth(i).click();
    await expect(conversa.getByText(c.seDuvidar)).toBeVisible();
  }
  await expect(page.getByRole('region', { name: 'Perguntas para fazer' })).toHaveCount(0);
  const mentira = ex.conversa.findIndex((c) => c.mentira);
  const bandeira = (i: number) => page.getByRole('button', { name: 'É mentira' }).nth(i);
  await bandeira((mentira + 1) % ex.conversa.length).click();
  await bandeira(mentira).click();
  await expect(page.getByRole('button', { name: 'É mentira', pressed: true })).toHaveCount(1);
  expect(await violacoes(page)).toEqual([]);
  await semRolagemLateral(page);
  await page.getByRole('button', { name: 'Verificar' }).click();
  await expect(page.getByText('Mandou bem!')).toBeVisible();
});
