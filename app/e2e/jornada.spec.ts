import { expect, test } from '@playwright/test';
import { fazerOnboarding, ordenar } from './ajudantes';

test('do npm run dev à primeira lição em menos de 2 minutos', async ({ page }) => {
  const inicio = Date.now();
  await page.goto('/');
  await expect(page.getByText('Não é pós-graduação nem curso reconhecido pelo MEC')).toBeVisible();
  await fazerOnboarding(page);

  await expect(page.getByRole('button', { name: /Começar exercícios/ })).toBeVisible();
  await page.getByRole('button', { name: /Começar exercícios/ }).click();
  expect(Date.now() - inicio).toBeLessThan(120_000);

  // Exercício 1 (ordene): monta a cadeia erro → defeito → falha.
  await ordenar(page, ['Erro: a pessoa', 'Defeito: o código', 'Falha: o cliente']);
  const verificar = page.getByRole('button', { name: 'Verificar' });
  if (await verificar.isDisabled()) await page.getByRole('button', { name: /Confirmar ordem atual/ }).click();
  await verificar.click();
  await expect(page.getByText('Mandou bem!')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();

  // Exercício 2 (múltipla escolha): erra de propósito para ver o feedback.
  await page.getByText('O site ficar lento na Black Friday').click();
  await page.getByRole('button', { name: 'Verificar' }).click();
  await expect(page.getByText('Resposta esperada:')).toBeVisible();
});

test('o progresso continua salvo depois de recarregar a página', async ({ page }) => {
  await fazerOnboarding(page, 'Bruno Persistente');
  await page.goto('/#/');
  await page.reload();
  await expect(page.getByText(/Bruno/).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /Temporada 1/ })).toBeVisible();
});

test('as telas principais abrem sem erro no console', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.route(/supabase\.co/, (r) => r.abort());
  await fazerOnboarding(page);
  for (const rota of ['#/', '#/ilha/1', '#/ilha/2', '#/mentor', '#/certificados', '#/config', '#/praca', '#/avaliacao/1']) {
    await page.goto(`/${rota}`);
    await expect(page.locator('main#conteudo')).toBeVisible();
  }
  expect(erros).toEqual([]);
});

test('o certificado traz a frase obrigatória', async ({ page }) => {
  await fazerOnboarding(page);
  await page.goto('/#/certificados');
  await expect(page.getByText('sem valor de pós-graduação')).toBeVisible();
});

test('a lição abre no topo, com o título à vista, mesmo vindo do fim do cadastro', async ({ page }) => {
  // Tela baixa: o botão "Começar exercícios" fica fora da vista e não pode puxar a página para baixo.
  await page.setViewportSize({ width: 600, height: 566 });
  await fazerOnboarding(page);
  const titulo = page.getByRole('heading', { level: 1 });
  await expect(titulo).toBeInViewport();
  await expect(page.getByRole('button', { name: /Começar exercícios/ })).toBeFocused();
});
