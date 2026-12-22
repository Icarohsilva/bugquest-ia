import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fazerOnboarding } from './ajudantes';

const TOPICO = 'erro-defeito-falha';

const vf = (n: number) => ({
  id: `rf1-e2e-${n}`,
  topico: TOPICO,
  tipo: 'verdadeiro-falso',
  enunciado: `Afirmação ${n} sobre a biblioteca`,
  explicacao: 'Uma explicação longa o bastante para o schema.',
  afirmacao: `O sistema da biblioteca falhou no caso ${n}`,
  resposta: true,
});

const reforcoValido = {
  ilha: 1,
  geradoEm: '2026-12-21T00:00:00.000Z',
  topicos: [TOPICO],
  licoes: [
    {
      id: `reforco-${TOPICO}`,
      ilha: 1,
      numero: 1,
      titulo: 'Reforço: erro, defeito e falha',
      resumo: 'Revise a cadeia erro, defeito e falha com a biblioteca.',
      duracaoMin: 5,
      teoria: [{ titulo: 'A cadeia', texto: 'Uma pessoa comete um erro, que vira defeito no código e causa uma falha.' }],
      exercicios: [
        vf(1),
        vf(2),
        vf(3),
        vf(4),
        vf(5),
        vf(6),
        {
          id: 'rf1-e2e-7',
          topico: TOPICO,
          tipo: 'multipla-escolha',
          enunciado: 'O que é uma falha na biblioteca?',
          explicacao: 'Falha é o comportamento errado observado por quem usa.',
          opcoes: ['Um erro de digitação', 'O sistema se comportar errado', 'Uma reunião'],
          correta: 1,
        },
        {
          id: 'rf1-e2e-8',
          topico: TOPICO,
          tipo: 'ordene',
          enunciado: 'Ordene a cadeia na clínica',
          explicacao: 'A ordem correta é erro, defeito e falha.',
          itens: ['Erro', 'Defeito', 'Falha'],
        },
      ],
    },
  ],
};

test('gera um reforço com IA (Ollama simulado) e abre a lição', async ({ page }) => {
  await fazerOnboarding(page);
  // O zustand persiste no IndexedDB (idb-keyval: banco "keyval-store", chave "bugquest-ia").
  await page.evaluate(
    () =>
      new Promise<void>((resolver, rejeitar) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onerror = () => rejeitar(abrir.error);
        abrir.onsuccess = () => {
          const loja = abrir.result.transaction('keyval', 'readwrite').objectStore('keyval');
          const ler = loja.get('bugquest-ia');
          ler.onsuccess = () => {
            const bruto = JSON.parse(ler.result);
            bruto.state.config = { ...bruto.state.config, modoIA: 'chave-propria', provedor: 'ollama', modelo: 'teste' };
            const gravar = loja.put(JSON.stringify(bruto), 'bugquest-ia');
            gravar.onsuccess = () => resolver();
            gravar.onerror = () => rejeitar(gravar.error);
          };
        };
      }),
  );
  // Não deixa o teste gravar arquivos em meu-progresso/.
  await page.route('**/__bugquest/arquivo*', (rota) => (rota.request().method() === 'PUT' ? rota.fulfill({ status: 200, body: 'ok' }) : rota.continue()));
  await page.route('http://localhost:11434/api/chat', (rota) =>
    rota.fulfill({
      json: { message: { content: '```json\n' + JSON.stringify(reforcoValido) + '\n```' }, prompt_eval_count: 10, eval_count: 20 },
    }),
  );
  await page.goto('/#/ilha/1');
  await page.reload();

  const secao = page.locator('section[aria-labelledby="reforco"]');
  await expect(secao.getByRole('heading', { level: 2, name: /Reforço com IA/ })).toBeVisible();
  const gerar = secao.getByRole('button', { name: 'Gerar reforço' });
  await expect(gerar).toBeDisabled();
  await expect(secao.getByText('Escolha 1 ou 2 tópicos.')).toBeVisible();

  await secao.getByRole('checkbox').first().check();
  await expect(gerar).toBeEnabled();

  const r = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).include('section[aria-labelledby="reforco"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);

  await gerar.click();
  await expect(secao.getByText(/Pronto!/)).toBeVisible();
  const link = secao.getByRole('link', { name: /Reforço: erro, defeito e falha/ });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(new RegExp(`#/licao/1/reforco-${TOPICO}`));
  await page.getByRole('button', { name: /Começar exercícios/ }).click();
  await expect(page.getByText('O sistema da biblioteca falhou no caso 1')).toBeVisible();
});

test('cancelar a geração volta ao início sem mostrar erro', async ({ page }) => {
  await fazerOnboarding(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolver, rejeitar) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onerror = () => rejeitar(abrir.error);
        abrir.onsuccess = () => {
          const loja = abrir.result.transaction('keyval', 'readwrite').objectStore('keyval');
          const ler = loja.get('bugquest-ia');
          ler.onsuccess = () => {
            const bruto = JSON.parse(ler.result);
            bruto.state.config = { ...bruto.state.config, modoIA: 'chave-propria', provedor: 'ollama', modelo: 'teste' };
            const gravar = loja.put(JSON.stringify(bruto), 'bugquest-ia');
            gravar.onsuccess = () => resolver();
            gravar.onerror = () => rejeitar(gravar.error);
          };
        };
      }),
  );
  await page.route('**/__bugquest/arquivo*', (rota) => (rota.request().method() === 'PUT' ? rota.fulfill({ status: 200, body: 'ok' }) : rota.continue()));
  await page.route('http://localhost:11434/api/chat', async (rota) => {
    await new Promise((r) => setTimeout(r, 5000));
    await rota.fulfill({ json: { message: { content: '```json\n' + JSON.stringify(reforcoValido) + '\n```' }, prompt_eval_count: 10, eval_count: 20 } }).catch(() => {});
  });
  await page.goto('/#/ilha/1');
  await page.reload();

  const secao = page.locator('section[aria-labelledby="reforco"]');
  await secao.getByRole('checkbox').first().check();
  await secao.getByRole('button', { name: 'Gerar reforço' }).click();
  await secao.getByRole('button', { name: 'Cancelar' }).click();
  await expect(secao.getByRole('button', { name: 'Gerar reforço' })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(secao.getByRole('alert')).toHaveCount(0);
  await expect(secao.getByText(/Pronto!/)).toHaveCount(0);
});

test('atualizar a curadoria no Modo B mostra só os passos e dá para fechar', async ({ page }) => {
  await fazerOnboarding(page);
  await page.goto('/#/ilha/1');
  const secao = page.locator('section[aria-labelledby="curadoria"]');
  await secao.getByRole('button', { name: 'Atualizar esta ilha' }).click();
  await expect(secao.getByText('/atualizar-curadoria 1')).toBeVisible();
  await expect(secao.getByRole('button', { name: 'Carregar arquivos do Claude Code' })).toHaveCount(0);
  await secao.getByRole('button', { name: 'Fechar' }).click();
  await expect(secao.getByRole('button', { name: 'Atualizar esta ilha' })).toBeVisible();
});
