import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { diaBrasilia } from '../src/jogo/agenda';
import { semanaAntes, semanaAtual, type PessoaNaLiga, type VisaoDasLigas } from '../src/jogo/ligas';
import { fazerOnboarding, lerSalvo, mudarProgresso } from './ajudantes';

const semana = semanaAtual();
const outras = [
  { apelido: 'bia', xp: 300 },
  { apelido: 'WWWWWWWWWWWWWWWWWWWW', xp: 200 },
];

/** Servidor das ligas de mentira: os testes nunca falam com o de verdade. */
async function simularLigas(page: Page) {
  const estado = { foraDoAr: false, eu: null as { apelido: string; xp: number } | null, pedidos: [] as Record<string, unknown>[] };
  const vazias = () => [1, 2, 3, 4].map((temporada) => ({ temporada, pessoas: 0, lista: [] as PessoaNaLiga[] }));
  await page.route(/supabase\.co/, (rota) => {
    if (estado.foraDoAr) return rota.abort();
    const corpo = rota.request().postDataJSON() as Record<string, unknown>;
    estado.pedidos.push(corpo);
    const headers = { 'Access-Control-Allow-Origin': '*' };
    if (corpo.acao === 'sair') {
      estado.eu = null;
      return rota.fulfill({ json: { apagadas: 1 }, headers });
    }
    if (corpo.acao === 'enviar') estado.eu = { apelido: String(corpo.apelido), xp: Number(corpo.xp) };
    const { eu } = estado;
    const lista = [...outras, ...(eu ? [eu] : [])].sort((a, b) => b.xp - a.xp).map((p, i) => ({ ...p, posicao: i + 1, voce: p === eu }));
    const minha = lista.find((p) => p.voce);
    const visao: VisaoDasLigas = {
      semana,
      ligas: vazias(),
      passada: { semana: semanaAntes(semana), ligas: vazias() },
      voce: minha ? { temporada: 1, posicao: minha.posicao, xp: minha.xp, proxima: lista[minha.posicao - 2] ?? null } : null,
      escondida: false,
    };
    visao.ligas[0] = { temporada: 1, pessoas: lista.length, lista };
    visao.passada.ligas[0] = { temporada: 1, pessoas: 1, lista: [{ posicao: 1, apelido: eu?.apelido ?? 'caio', xp: 90, voce: !!eu }] };
    return rota.fulfill({ json: visao, headers });
  });
  await page.route('**/{placar,praca}.json', (r) => r.fulfill({ json: { geradoEm: new Date().toISOString(), semana: '', ranking: [], discussoes: [], feed: [] } }));
  return estado;
}

const conferirTela = async (page: Page) => {
  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
};

test('ligas: entra só com o apelido, sobe sozinho ao ganhar XP e sai apagando tudo', async ({ page }) => {
  const servidor = await simularLigas(page);
  await fazerOnboarding(page);
  await mudarProgresso(page, { xp: [{ data: diaBrasilia(), xp: 250, motivo: 'teste' }] });
  await page.goto('/#/praca');
  const classificacao = page.getByRole('list', { name: 'Classificação da Temporada 1' }).first();
  await expect(page.getByText('Sua liga seria a da Temporada 1, com 250 XP nesta semana.')).toBeVisible();
  await expect(classificacao.getByRole('listitem')).toHaveText([/1º.*bia.*300 XP/, /2º.*W+.*200 XP/]);
  await page.getByRole('button', { name: 'Temporada 3' }).click();
  await expect(page.getByText('O primeiro lugar está vago.')).toBeVisible();
  await page.getByRole('button', { name: /Temporada 1/ }).click();
  expect(servidor.pedidos.every((p) => p.acao === 'ver' && !p.codigo)).toBe(true);
  await conferirTela(page);

  await page.getByLabel('Seu apelido na liga').fill('ana maria');
  await page.getByRole('button', { name: 'Entrar na liga' }).click();
  await expect(page.getByRole('alert').getByText('sem espaços')).toBeVisible();
  await page.getByLabel('Seu apelido na liga').fill('ana_qa');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Você está em 2º lugar, com 250 XP.')).toBeVisible();
  await expect(page.getByText('Faltam 51 XP para passar bia.')).toBeVisible();
  await expect(page.getByText('Você ficou em 1º lugar na semana passada!')).toBeVisible();
  const envio = servidor.pedidos.find((p) => p.acao === 'enviar')!;
  expect(envio).toEqual({ acao: 'enviar', codigo: expect.stringMatching(/^[0-9a-f-]{36}$/), semana, temporada: 1, apelido: 'ana_qa', xp: 250 });
  await page.getByText(/Pódio da semana passada/).click();
  await conferirTela(page);
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveClass(/dark/);
  await conferirTela(page);
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  // Longe da Praça, o XP novo vai sozinho.
  await page.goto('/#/');
  await mudarProgresso(page, { xp: [{ data: diaBrasilia(), xp: 320, motivo: 'teste' }] });
  await expect.poll(() => servidor.eu?.xp, { timeout: 12_000 }).toBe(320);
  await page.goto('/#/praca');
  await expect(page.getByText('Você está em 1º lugar, com 320 XP.')).toBeVisible();

  await page.getByRole('button', { name: 'Sair da liga' }).click();
  await expect(page.getByText('Pronto: você saiu, e seus dados foram apagados das ligas.')).toBeVisible();
  await expect(page.getByLabel('Seu apelido na liga')).toHaveValue('ana_qa');
  expect(servidor.pedidos).toContainEqual({ acao: 'sair', codigo: envio.codigo });
  await expect.poll(async () => (await lerSalvo(page)).progresso.liga).toBeUndefined();
});

test('ligas: com o servidor fora do ar, avisa, guarda a participação e tenta de novo', async ({ page }) => {
  const servidor = await simularLigas(page);
  servidor.foraDoAr = true;
  await fazerOnboarding(page);
  await mudarProgresso(page, { xp: [{ data: diaBrasilia(), xp: 250, motivo: 'teste' }] });
  await page.goto('/#/praca');
  await expect(page.getByText('As ligas estão fora do ar agora.')).toBeVisible();
  await page.getByLabel('Seu apelido na liga').fill('ana_qa');
  await page.getByRole('button', { name: 'Entrar na liga' }).click();
  await expect(page.getByText('Você está na liga como “ana_qa”, com 250 XP nesta semana.')).toBeVisible();
  await expect(page.getByText('As ligas estão fora do ar agora.')).toBeVisible();
  await conferirTela(page);
  servidor.foraDoAr = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('Você está em 2º lugar, com 250 XP.')).toBeVisible();
});
