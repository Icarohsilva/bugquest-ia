import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ordenar } from './ajudantes';

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations;

/** Responde certo e segue para o próximo exercício. */
async function verificarEContinuar(page: Page) {
  await page.getByRole('button', { name: 'Verificar' }).click();
  await expect(page.getByText('Mandou bem!')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
}

/** Faz a lição 1 da Ilha 1 inteira, acertando tudo. */
async function fazerPrimeiraLicao(page: Page) {
  await page.getByRole('button', { name: /Começar exercícios/ }).click();
  // 1. ordene
  await ordenar(page, ['Erro: a pessoa', 'Defeito: o código', 'Falha: o cliente']);
  if (await page.getByRole('button', { name: 'Verificar' }).isDisabled()) await page.getByRole('button', { name: /Confirmar ordem atual/ }).click();
  await verificarEContinuar(page);
  // 2. múltipla escolha
  await page.getByText('A condição `valor > 100` no código').click();
  await verificarEContinuar(page);
  // 3. verdadeiro ou falso
  await page.getByText('Falso', { exact: true }).click();
  await verificarEContinuar(page);
  // 4. teste o app: 14 dias está certo, 15 revela o defeito
  for (const dias of ['14', '15']) {
    await page.getByLabel('Dias com o livro', { exact: true }).fill(dias);
    await page.getByRole('button', { name: 'Calcular multa' }).click();
  }
  await page.getByRole('radio', { name: /Dias com o livro: 15/ }).check();
  await verificarEContinuar(page);
  // 5. classifique
  const classes: [string, string][] = [
    ['O analista esqueceu que CPF pode começar com zero', 'Erro'],
    ['O campo CPF foi criado como número e perde os zeros à esquerda', 'Defeito'],
    ['A cliente com CPF 012.345.678-90 não consegue se cadastrar', 'Falha'],
    ['O teste automatizado compara o resultado com o valor esperado errado', 'Defeito'],
  ];
  for (const [texto, categoria] of classes) await page.getByLabel(texto).selectOption(categoria);
  await verificarEContinuar(page);
  // 6. ache o bug
  await page.getByText('if (valorCarrinho > 100) {').click();
  await verificarEContinuar(page);
  // 7 e 8. múltipla escolha
  await page.getByText(/Pode ser uma falha ligada ao ambiente/).click();
  await verificarEContinuar(page);
  await page.getByText('Reduzir o risco de falhas e gerar informação para decisões sobre qualidade').click();
  await verificarEContinuar(page);
  // 9. julgue a IA
  await page.getByText('Defeito é o mesmo que falha, só muda o nome conforme a empresa.').click();
  await page.getByText('Uma falha sempre indica um defeito no código-fonte.').click();
  await verificarEContinuar(page);
  // 10. verdadeiro ou falso
  await page.getByText('Verdadeiro', { exact: true }).click();
  await verificarEContinuar(page);
}

test('quem chega pelo link experimenta a primeira lição sem cadastro', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Ou experimente a primeira lição/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Por que testar\?/ })).toBeVisible();
  expect(await violacoes(page)).toEqual([]);

  // Sair no meio volta para a tela de boas-vindas, sem perder nada.
  await page.getByRole('button', { name: /Começar exercícios/ }).click();
  await page.getByRole('button', { name: 'Sair da lição' }).click();
  await expect(page.getByLabel('Seu nome (vai no certificado)')).toBeVisible();
});

test('a lição feita antes do cadastro fica guardada e o cadastro leva direto para a trilha', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('link', { name: /Ou experimente a primeira lição/ }).click();
  await fazerPrimeiraLicao(page);

  await expect(page.getByRole('heading', { name: 'Lição concluída!' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gostou? Guarde esse progresso.' })).toBeVisible();
  await expect(page.getByText(/Esta foi a lição 1 de \d+\./)).toBeVisible();
  expect(await violacoes(page)).toEqual([]);

  await page.getByRole('button', { name: /Fazer o cadastro/ }).click();
  await expect(page.getByText('Você já fez a primeira lição.', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ou experimente a primeira lição/ })).toHaveCount(0);
  await page.getByLabel('Seu nome (vai no certificado)').fill('Carla Visitante');
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Ir para a trilha' }).click();

  // Já na trilha, com a lição 1 contada e o perfil novo.
  await expect(page.getByRole('heading', { name: /Temporada 1/ })).toBeVisible();
  await expect(page.getByText(/Carla/).first()).toBeVisible();
  await page.goto('/#/ilha/1');
  await expect(page.getByText(/Conclua as lições para liberar \(1\/\d+\)/)).toBeVisible();
});

test('sem cadastro, só a primeira lição abre', async ({ page }) => {
  await page.goto('/#/licao/1/qualquer-outra');
  await expect(page.getByLabel('Seu nome (vai no certificado)')).toBeVisible();
});
