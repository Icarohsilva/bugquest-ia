import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { fazerOnboarding } from './ajudantes';

// Espera os avisos terminarem de entrar: no meio da animação eles ficam semitransparentes e o contraste falha.
async function esperarAvisos(page: Page) {
  for (const aviso of await page.locator('[role="status"] .cartao').all()) await expect(aviso).toHaveCSS('opacity', '1');
}
const violacoes = async (page: Page) => (await esperarAvisos(page), await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations;

// Lido na hora do teste: este arquivo não cita nenhum defeito da Loja Bugada.
const gabarito = (JSON.parse(Buffer.from(readFileSync(new URL('../../app-referencia/gabarito.b64', import.meta.url), 'utf8'), 'base64').toString('utf8')) as { defeitos: { id: string; descricao: string }[] }).defeitos;
const TOTAL = gabarito.length;

async function abrirCacada(page: Page) {
  await fazerOnboarding(page);
  // Não deixa o teste gravar arquivos em meu-progresso/.
  await page.route('**/__bugquest/arquivo*', (rota) => (rota.request().method() === 'PUT' ? rota.fulfill({ status: 200, body: 'ok' }) : rota.continue()));
  await page.goto('/#/');
  await page.getByRole('link', { name: /Caçada na Loja Bugada/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Caçada na Loja Bugada/ })).toBeVisible();
}

async function registrar(page: Page, titulo: string) {
  await page.getByLabel('Título').fill(titulo);
  await page.getByLabel('Passos para reproduzir').fill('1. Abrir a loja\n2. Fazer a ação');
  await page.getByLabel('Resultado esperado').fill('O que a especificação diz');
  await page.getByLabel('Resultado obtido').fill('Outra coisa');
  await page.getByRole('button', { name: 'Registrar bug' }).click();
  await expect(page.getByText('Bug registrado!')).toBeVisible();
}

test('o placar começa todo em ??? e o relato fica aguardando conferência', async ({ page }) => {
  await abrirCacada(page);
  await expect(page.getByRole('heading', { name: `Placar: 0 de ${TOTAL} bugs achados` })).toBeVisible();
  await expect(page.getByText(/^#\d+ \?\?\?$/)).toHaveCount(TOTAL);
  // Sem spoiler: nenhuma descrição do gabarito aparece antes de achar.
  for (const d of gabarito) await expect(page.getByText(d.descricao, { exact: false })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Registrar bug' })).toBeDisabled();
  await registrar(page, 'Um bug que eu vi');
  await expect(page.getByText('⏳ Aguardando conferência')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Conferir 1 relato(s)' })).toBeVisible();
  expect(await violacoes(page)).toEqual([]);
});

test('confere pelo Claude Code: o bug confirmado sai do ??? e dá XP', async ({ page }) => {
  await abrirCacada(page);
  await registrar(page, 'Achei um');
  await registrar(page, 'Achei o mesmo de novo');
  await page.getByRole('button', { name: 'Preparar relatos para o Claude Code' }).click();
  await expect(page.getByText('/cacada', { exact: true })).toBeVisible();

  // Simula o arquivo que o Claude Code escreve: o primeiro relato acha um defeito e o segundo repete.
  const ids = await page.evaluate(
    () =>
      new Promise<string[]>((resolver) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onsuccess = () => {
          const ler = abrir.result.transaction('keyval').objectStore('keyval').get('bugquest-ia');
          ler.onsuccess = () => resolver(JSON.parse(ler.result).state.progresso.cacada.relatos.map((r: { id: string }) => r.id));
        };
      }),
  );
  const alvo = gabarito[0];
  const confirmacoes = {
    resultados: [
      { relato: ids[0], defeito: alvo.id, comentario: 'Bateu com o comportamento descrito.' },
      { relato: ids[1], defeito: alvo.id, comentario: 'É o mesmo bug do outro relato.' },
    ],
  };
  await page.getByLabel('Escolher arquivo de resultado').setInputFiles({ name: 'confirmacoes.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(confirmacoes)) });

  await expect(page.getByText('🎉 1 bug(s) novo(s) confirmado(s)! +30 XP')).toBeVisible();
  await expect(page.getByRole('heading', { name: `Placar: 1 de ${TOTAL} bugs achados` })).toBeVisible();
  await expect(page.getByText(/^#\d+ \?\?\?$/)).toHaveCount(TOTAL - 1);
  await expect(page.getByText('✅ Bug confirmado')).toBeVisible();
  await expect(page.getByText('🔁 Esse bug você já tinha achado')).toBeVisible();
  // Só a descrição do defeito achado aparece; as outras continuam escondidas.
  await expect(page.getByText(alvo.descricao, { exact: false }).first()).toBeVisible();
  for (const d of gabarito.slice(1)) await expect(page.getByText(d.descricao, { exact: false })).toHaveCount(0);
});

test('confere com a IA (Ollama simulado) e o relato vago não confirma nada', async ({ page }) => {
  await abrirCacada(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolver) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onsuccess = () => {
          const loja = abrir.result.transaction('keyval', 'readwrite').objectStore('keyval');
          const ler = loja.get('bugquest-ia');
          ler.onsuccess = () => {
            const bruto = JSON.parse(ler.result);
            bruto.state.config = { ...bruto.state.config, modoIA: 'chave-propria', provedor: 'ollama', modelo: 'teste' };
            loja.put(JSON.stringify(bruto), 'bugquest-ia').onsuccess = () => resolver();
          };
        };
      }),
  );
  await page.reload();
  await registrar(page, 'Acho que tem bug');
  await page.route('http://localhost:11434/api/chat', async (rota) => {
    const corpo = rota.request().postDataJSON() as { messages: { content: string }[] };
    const id = corpo.messages.at(-1)!.content.match(/"id": "([0-9a-f-]{36})"/)![1];
    await rota.fulfill({ json: { message: { content: '```json\n' + JSON.stringify({ resultados: [{ relato: id, defeito: null, comentario: 'Faltou dizer o valor que você testou.' }] }) + '\n```' }, prompt_eval_count: 10, eval_count: 20 } });
  });
  await page.getByRole('button', { name: 'Conferir com a IA' }).click();
  await expect(page.getByText('❌ Não confirmado')).toBeVisible();
  await expect(page.getByText('Faltou dizer o valor que você testou.')).toBeVisible();
  await expect(page.getByRole('heading', { name: `Placar: 0 de ${TOTAL} bugs achados` })).toBeVisible();
});

test('modo honra: abre o gabarito só depois de confirmar e encerra a caçada', async ({ page }) => {
  await abrirCacada(page);
  await page.getByRole('button', { name: 'Encerrar a caçada e abrir o gabarito' }).click();
  await expect(page.getByText('Tem certeza?')).toBeVisible();
  for (const d of gabarito) await expect(page.getByText(d.descricao, { exact: false })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sim, abrir o gabarito' }).click();
  await page.getByRole('checkbox', { name: new RegExp(gabarito[1].descricao.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).check();
  await page.getByRole('button', { name: 'Salvar e encerrar a caçada' }).click();

  await expect(page.getByRole('heading', { name: `Placar: 1 de ${TOTAL} bugs achados` })).toBeVisible();
  await expect(page.getByText(/pela honra/).first()).toBeVisible();
  await expect(page.getByText(/Caçada encerrada pela honra/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Registrar bug' })).toHaveCount(0);
  await expect(page.getByText('⬜ Não achado', { exact: false })).toHaveCount(TOTAL - 1);
  expect(await violacoes(page)).toEqual([]);
});
