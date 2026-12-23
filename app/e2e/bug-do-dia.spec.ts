import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { alvosDe } from '../src/desafio/sete-erros/motor';
import { TELAS_DOS_ERROS } from '../src/desafio/sete-erros/telas';
import { bugsDoSorteio, SISTEMAS } from '../src/desafio/sistemas';
import { desafioDoDia, INICIO_ACHE_OS_BUGS, SISTEMAS_DO_DIA, TELAS_SETE_ERROS } from '../src/jogo/agenda';
import { somarDias } from '../src/jogo/datas';
import { fazerOnboarding } from './ajudantes';

const violacoes = async (page: Page) => (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);

const DIA_PERGUNTAS = '2026-12-28';
const diaDoSistema = (id: string) => {
  for (let dia = INICIO_ACHE_OS_BUGS; ; dia = somarDias(dia, 1)) {
    const d = desafioDoDia(dia);
    if (d.formato === 'ache-os-bugs' && d.sistema === id) return { dia, bugs: bugsDoSorteio(SISTEMAS[d.sistema], d.bugs), numeros: d.bugs };
  }
};

/** Abre o jogo ao meio-dia de Brasília daquele dia, com o relógio andando. */
async function abrirNoDia(page: Page, dia: string) {
  await page.clock.install({ time: new Date(`${dia}T12:00:00-03:00`) });
  await page.goto('/#/bug-do-dia');
  await expect(page.getByRole('heading', { name: /Bug do Dia #\d+/ })).toBeVisible();
}

/** Servidor do ranking de mentira: os testes nunca falam com o de verdade. */
async function simularRanking(page: Page, opcoes: { foraDoAr?: boolean } = {}) {
  const pedidos: Record<string, unknown>[] = [];
  await page.route(/supabase\.co/, async (rota) => {
    const corpo = rota.request().postDataJSON() as Record<string, unknown>;
    pedidos.push(corpo);
    const cabecalhos = { 'Access-Control-Allow-Origin': '*' };
    if (opcoes.foraDoAr) return rota.abort();
    if (corpo.acao === 'iniciar') return rota.fulfill({ json: { codigo: 'codigo-de-teste' }, headers: cabecalhos });
    if (corpo.acao === 'sair') return rota.fulfill({ json: { apagadas: 1 }, headers: cabecalhos });
    const voce = { posicao: 12, apelido: 'ana_qa', acertos: 3, total: 3, tempoMs: 102_000, voce: true };
    const topo = Array.from({ length: 10 }, (_, i) => ({ posicao: i + 1, apelido: i ? `pessoa${i + 1}` : 'WWWWWWWWWWWWWWWWWWWW', acertos: 3, total: 3, tempoMs: 50_000 + i * 1000, voce: false }));
    return rota.fulfill({ json: { jogadores: 87, topo, voce: corpo.codigo ? voce : null }, headers: cabecalhos });
  });
  return pedidos;
}

async function apontarBug(page: Page, alvo: string, frase: string) {
  await page.getByRole('button', { name: 'Achei um bug' }).click();
  await page.locator(`[data-alvo="${alvo}"] > button`).click();
  await page.getByRole('button', { name: frase, exact: true }).click();
}

for (const id of SISTEMAS_DO_DIA) {
  test(`ache os bugs: ${id}, do começo ao resultado`, async ({ page }) => {
    const { dia, bugs } = diaDoSistema(id);
    const pedidos = await simularRanking(page);
    await abrirNoDia(page, dia);
    await expect(page.getByText('3 bugs escondidos')).toBeVisible();
    expect(await violacoes(page)).toEqual([]);

    await page.getByRole('button', { name: 'Jogar sem ranking' }).click();
    await expect(page.getByRole('heading', { name: SISTEMAS[id].titulo })).toBeVisible();
    await expect(page.getByRole('timer')).toHaveCount(0);
    expect(await violacoes(page)).toEqual([]);
    await page.getByRole('button', { name: 'Achei um bug' }).click();
    expect(await violacoes(page)).toEqual([]);
    await page.keyboard.press('Escape');

    for (const b of bugs) await apontarBug(page, b.alvo, b.frase);
    await expect(page.getByRole('heading', { name: 'Você achou todos os bugs!' })).toBeVisible();
    await expect(page.getByLabel('Texto para compartilhar')).toContainText('3/3 em');
    // Sem ranking, nada sai do navegador.
    expect(pedidos).toEqual([]);
  });
}

test('valendo ranking: cronômetro, penalidade, recarga da página, posição e saída', async ({ page }) => {
  const { dia, bugs, numeros } = diaDoSistema('cafeteria');
  const pedidos = await simularRanking(page);
  await abrirNoDia(page, dia);

  await page.getByLabel('Apelido no ranking').fill('ana qa');
  await page.getByRole('button', { name: 'Jogar valendo ranking' }).click();
  await expect(page.getByRole('alert')).toContainText('sem espaços');
  expect(pedidos).toEqual([]);

  await page.getByLabel('Apelido no ranking').fill('ana_qa');
  await page.getByRole('button', { name: 'Jogar valendo ranking' }).click();
  await expect(page.getByRole('timer')).toContainText('0:0');

  // Apontar uma parte sem bug soma 10 segundos.
  const semBug = ['itens', 'cupom', 'subtotal', 'desconto', 'entrega', 'total', 'carrinho'].find((a) => !bugs.some((b) => b.alvo === a))!;
  await page.getByRole('button', { name: 'Achei um bug' }).click();
  await page.locator(`[data-alvo="${semBug}"] > button`).click();
  await expect(page.getByText(/segue as regras.*\+10 s/)).toBeVisible();
  await expect(page.getByRole('timer')).toContainText('0:1');

  await apontarBug(page, bugs[0].alvo, bugs[0].frase);
  await expect(page.getByLabel('1 de 3 bugs achados')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('1 de 3 bugs achados')).toBeVisible();
  await expect(page.getByRole('timer')).not.toContainText('0:00');

  for (const b of bugs.slice(1)) await apontarBug(page, b.alvo, b.frase);
  await expect(page.getByText('Você está em 12º de 87 hoje.')).toBeVisible();
  await expect(page.getByText('ana_qa (você)')).toBeVisible();
  // Nem o link do texto nem um apelido de 20 letras podem alargar a tela no celular.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await expect(page.getByLabel('Texto para compartilhar')).toContainText('3/3 em 1:42 · 12º no ranking');
  await page.waitForTimeout(400);
  expect(await violacoes(page)).toEqual([]);

  const fim = pedidos.find((p) => p.acao === 'terminar')!;
  expect({ ...fim, achados: [...(fim.achados as number[])].sort() }).toEqual({ acao: 'terminar', codigo: 'codigo-de-teste', apelido: 'ana_qa', erros: 1, achados: [...numeros].sort() });

  await page.getByRole('button', { name: 'Tirar meu apelido do ranking' }).click();
  await expect(page.getByText('seu apelido saiu do ranking')).toBeVisible();
  expect(pedidos.at(-1)).toEqual({ acao: 'sair', codigos: ['codigo-de-teste'] });
});

test('com o ranking fora do ar, dá para jogar e desistir', async ({ page }) => {
  const { dia, bugs } = diaDoSistema('robo');
  await simularRanking(page, { foraDoAr: true });
  await abrirNoDia(page, dia);
  await page.getByLabel('Apelido no ranking').fill('ana_qa');
  await page.getByRole('button', { name: 'Jogar valendo ranking' }).click();
  await expect(page.getByRole('alert')).toContainText('fora do ar');
  await page.getByRole('button', { name: 'Jogar sem ranking' }).click();
  await apontarBug(page, bugs[0].alvo, bugs[0].frase);
  await page.getByRole('button', { name: 'Desistir' }).click();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Você achou 1 de 3 bugs' })).toBeVisible();
  await page.getByText('Ver as respostas de hoje').click();
  await expect(page.locator('details li')).toHaveCount(3);
});

const diaDaTela = (id: string) => {
  for (let dia = INICIO_ACHE_OS_BUGS; ; dia = somarDias(dia, 1)) {
    const d = desafioDoDia(dia);
    if (d.formato === 'sete-erros' && d.tela === id) return { dia, numeros: d.bugs, alvos: d.bugs.map((n) => alvosDe(TELAS_DOS_ERROS[d.tela].diferencas[n])) };
  }
};
const sobraNaLargura = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const id of TELAS_SETE_ERROS) {
  test(`7 erros: ${id}, do começo ao resultado`, async ({ page }) => {
    const { dia, alvos } = diaDaTela(id);
    const pedidos = await simularRanking(page);
    await abrirNoDia(page, dia);
    await expect(page.getByText('7 coisas saíram diferentes do combinado')).toBeVisible();
    await page.getByRole('button', { name: 'Jogar sem ranking' }).click();
    await expect(page.getByRole('heading', { name: 'Toque no que ficou diferente' })).toBeFocused();
    expect(await violacoes(page)).toEqual([]);
    expect(await sobraNaLargura(page)).toBe(0);

    // Cada diferença pode ser achada em qualquer um dos seus pedaços: aqui, sempre o último.
    for (const [i, a] of alvos.entries()) {
      await page.locator(`[data-parte="${a.at(-1)}"]`).click();
      if (i === 2) expect(await violacoes(page)).toEqual([]);
    }
    await expect(page.getByRole('heading', { name: 'Você achou todos os erros!' })).toBeVisible();
    await page.getByText('Ver as respostas de hoje').click();
    await expect(page.locator('details li')).toHaveCount(7);
    expect(await sobraNaLargura(page)).toBe(0);
    expect(pedidos).toEqual([]);
  });
}

test('7 erros valendo ranking, só com o teclado, e imagem do resultado', async ({ page }) => {
  const { dia, numeros, alvos } = diaDaTela('clima');
  const pedidos = await simularRanking(page);
  await abrirNoDia(page, dia);
  await page.getByLabel('Apelido no ranking').fill('ana_qa');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('timer')).toBeVisible();

  // Um toque no que está igual soma 10 segundos; repetir um acerto não custa nada.
  const igual = TELAS_DOS_ERROS.clima.fileiras.flat().find((p) => !alvos.flat().includes(p.id))!;
  const teclar = async (parte: string) => {
    await page.locator(`[data-parte="${parte}"]`).focus();
    await page.keyboard.press('Enter');
  };
  await teclar(igual.id);
  await expect(page.getByText(/está igual ao combinado\. \+10 s/)).toBeVisible();
  await teclar(alvos[0][0]);
  await teclar(alvos[0][0]);
  await expect(page.getByText('Este você já achou.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('1 de 7 erros achados')).toBeVisible();
  for (const a of alvos.slice(1)) await teclar(a[0]);

  await expect(page.getByText('Você está em 12º de 87 hoje.')).toBeVisible();
  const fim = pedidos.find((p) => p.acao === 'terminar')!;
  const emOrdem = (n: number[]) => [...n].sort((a, b) => a - b);
  expect({ ...fim, achados: emOrdem(fim.achados as number[]) }).toEqual({ acao: 'terminar', codigo: 'codigo-de-teste', apelido: 'ana_qa', erros: 1, achados: emOrdem(numeros) });

  await page.getByRole('button', { name: 'Criar imagem' }).click();
  await expect(page.getByRole('heading', { name: /Cartão para postar: Bug do Dia #/ })).toBeFocused();
  await expect(page.getByRole('img', { name: /Prévia do cartão/ })).toContainText('ana_qa · 12º de 87 no ranking');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar imagem' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^bug-do-dia-\d+\.png$/);
  const png = readFileSync((await download.path())!);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1350]);
  expect(await sobraNaLargura(page)).toBe(0);
  await page.waitForTimeout(400);
  expect(await violacoes(page)).toEqual([]);
});

test('segunda-feira tem perguntas, sem cadastro', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.install({ time: new Date(`${DIA_PERGUNTAS}T12:00:00-03:00`) });
  await page.goto('/');
  await page.getByRole('link', { name: /Quer provar antes\? Jogue o Bug do Dia/ }).click();
  await expect(page.getByText('não precisa de cadastro')).toBeVisible();
  await page.getByRole('button', { name: 'Jogar sem ranking' }).click();
  await expect(page.getByText(/Desafio 1 de 5/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Verificar' })).toBeDisabled();
  await page.waitForTimeout(500); // espera a animação de entrada terminar antes de medir o contraste
  expect(await violacoes(page)).toEqual([]);

  // Como se a pessoa já tivesse respondido as 5 e recarregado a página.
  await page.evaluate(
    () =>
      new Promise<void>((resolver, rejeitar) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onsuccess = () => {
          const loja = abrir.result.transaction('keyval', 'readwrite').objectStore('keyval');
          const ler = loja.get('bugquest-ia');
          ler.onsuccess = () => {
            const bruto = JSON.parse(ler.result);
            bruto.state.progresso.partidaDoDia.respostas = [true, false, true, true, true];
            const gravar = loja.put(JSON.stringify(bruto), 'bugquest-ia');
            gravar.onsuccess = () => resolver();
            gravar.onerror = () => rejeitar(gravar.error);
          };
        };
      }),
  );
  await page.reload();
  await page.getByRole('button', { name: 'Ver meu resultado' }).click();

  await expect(page.getByRole('heading', { name: 'Você achou o Bug do Dia!' })).toBeVisible();
  const texto = page.getByLabel('Texto para compartilhar');
  await expect(texto).toContainText(/Bug do Dia #7 · 4\/5 em \d+:\d\d · achei o bug/);
  await expect(texto).toContainText('🟩🟥🟩🟩🟩');
  await expect(texto).toContainText('/jogar/#/bug-do-dia');
  await expect(page.getByText(/Próximo bug em \d\d:\d\d:\d\d/)).toBeVisible();
  await page.getByRole('button', { name: 'Copiar texto' }).click();
  await expect(page.getByText('Resultado copiado!')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Postar no LinkedIn' })).toHaveAttribute('href', /linkedin\.com\/sharing\/share-offsite/);
  await page.getByText('Ver as respostas de hoje').click();
  await expect(page.locator('details li')).toHaveCount(5);
  await page.getByRole('link', { name: 'Começar a trilha (leva 2 minutos)' }).click();
  await expect(page.getByLabel('Seu nome (vai no certificado)')).toBeVisible();
});

test('com cadastro, o Bug do Dia aparece no mapa com o desafio de hoje', async ({ page }) => {
  const { dia } = diaDoSistema('cinema');
  await page.clock.install({ time: new Date(`${dia}T12:00:00-03:00`) });
  await fazerOnboarding(page);
  await page.goto('/#/');
  const cartao = page.getByRole('link', { name: /Bug do Dia #\d+/ });
  await expect(cartao).toContainText('Ache os 3 bugs: Bilheteria do cinema');
  await cartao.click();
  await expect(page.getByRole('button', { name: 'Jogar valendo ranking' })).toBeVisible();
});
