import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { CHEFOES, perguntasDoChefao } from '../src/jogo/chefao';
import { montarConteudoIlha } from '../src/conteudo/parse';
import type { Exercicio } from '../src/schemas';
import { fazerOnboarding, lerSalvo, mudarProgresso, ordenar, responderInterativo } from './ajudantes';

const ILHA = 1;
const pasta = new URL('../../conteudo/base/ilha-01/', import.meta.url);
const ler = (arquivo: string) => readFileSync(new URL(arquivo, pasta), 'utf8');
const conteudo = montarConteudoIlha(
  ler('ilha.yaml'),
  readdirSync(pasta).filter((a) => a.startsWith('licao-')).map((arquivo) => ({ arquivo, yaml: ler(arquivo) })),
  [],
);
const chefao = CHEFOES[ILHA];
const violacoes = async (page: Page) =>
  (await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0]).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`);
const semRolagemLateral = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

const licoesFeitas = Object.fromEntries(conteudo.licoes.map((l) => [`${ILHA}:${l.id}`, { melhorPontuacao: 1, vezes: 1, ultimaEm: '2026-12-20', perfeita: false }]));

/** Cadastra e marca as lições da ilha como feitas. */
async function chegarNoChefao(page: Page) {
  await fazerOnboarding(page);
  await mudarProgresso(page, { licoes: licoesFeitas });
}

/** O mesmo sorteio que o jogo faz para este aluno. */
async function sorteio(page: Page, tentativas: number) {
  const { perfil, progresso } = await lerSalvo(page);
  return perguntasDoChefao(conteudo, progresso.revisao, `${perfil.id}:${ILHA}:${tentativas}`).map((p) => p.exercicio);
}

async function responder(page: Page, ex: Exercicio, certo: boolean) {
  await expect(page.locator('#enunciado')).toHaveText(ex.enunciado);
  await expect(page.locator('#enunciado')).toBeFocused();
  switch (ex.tipo) {
    case 'multipla-escolha':
      await page.getByRole('radio').nth(certo ? ex.correta : (ex.correta + 1) % ex.opcoes.length).check();
      break;
    case 'verdadeiro-falso':
      await page.getByRole('radio', { name: ex.resposta === certo ? 'Verdadeiro' : 'Falso' }).check();
      break;
    case 'ache-o-bug':
      await page.getByRole('radio').nth(certo ? ex.linhaComBug : (ex.linhaComBug + 1) % ex.linhas.length).check();
      break;
    case 'complete-gherkin':
      for (const p of certo ? ex.passos : [...ex.passos].reverse()) await page.getByRole('button', { name: `${p.palavra} ${p.texto}`, exact: true }).click();
      break;
    case 'ordene':
      if (certo) await ordenar(page, ex.itens);
      if (await page.getByRole('button', { name: 'Atacar' }).isDisabled()) await page.getByRole('button', { name: /Confirmar ordem atual/ }).click();
      break;
    case 'classifique':
      for (const i of ex.itens) await page.getByLabel(i.texto, { exact: true }).selectOption(certo ? i.categoria : ex.categorias.find((c) => c !== i.categoria)!);
      break;
    case 'julgue-a-ia':
      if (certo) for (const [i, s] of ex.saidaIA.entries()) await page.getByRole('checkbox').nth(i).setChecked(s.temErro);
      else await page.getByRole('button', { name: 'Acho que a IA não errou nada' }).click();
      break;
    default:
      if (await responderInterativo(page, ex, certo)) break;
      throw new Error(`Tipo inesperado na batalha: ${ex.tipo}`);
  }
  await page.getByRole('button', { name: 'Atacar' }).click();
}

const vida = (page: Page) => page.getByRole('progressbar', { name: `Vida: ${chefao.nome}` });

test('sem as lições feitas, o chefão fica bloqueado', async ({ page }) => {
  await fazerOnboarding(page);
  await page.goto('/#/ilha/1');
  const secao = page.getByRole('region', { name: new RegExp(chefao.nome) });
  await expect(secao.getByText(/Conclua as lições para enfrentar/)).toBeVisible();
  await expect(secao.getByRole('link')).toHaveCount(0);
  await page.goto('/#/chefao/1');
  await expect(page.getByRole('heading', { name: `${chefao.nome} ainda não quer lutar` })).toBeVisible();
});

test('vence o chefão sem errar: vida cai, golpe crítico, XP, conquista e marca no mapa', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(String(e)));
  await chegarNoChefao(page);
  await page.goto('/#/');
  await page.getByRole('link', { name: `Enfrentar ${chefao.nome}` }).click();
  await expect(page.getByRole('heading', { level: 1, name: chefao.nome })).toBeVisible();
  expect(await violacoes(page)).toEqual([]);
  await semRolagemLateral(page);
  const vidasAntes = (await lerSalvo(page)).progresso.vidas;

  const perguntas = await sorteio(page, 0);
  await page.getByRole('button', { name: 'Lutar!' }).press('Enter');
  for (const [i, restante] of [9, 8, 6, 4, 2, 0].entries()) {
    await responder(page, perguntas[i], true);
    await expect(vida(page)).toHaveAttribute('aria-valuenow', String(restante));
    await expect(page.getByRole('status').filter({ hasText: i === 5 ? 'Golpe final!' : i >= 2 ? 'Golpe crítico! −2' : 'Acertou o golpe! −1' })).toBeVisible();
    await semRolagemLateral(page);
    if (i === 0) {
      await page.waitForTimeout(600); // espera as animações antes de medir o contraste
      expect(await violacoes(page)).toEqual([]);
    }
    await page.keyboard.press('Enter');
  }

  await expect(page.getByRole('heading', { name: `Você derrotou ${chefao.nome}!` })).toBeVisible();
  await expect(page.getByText('Sem um arranhão!').first()).toBeVisible();
  await expect(page.getByText('+70')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ir para a avaliação prática' })).toHaveAttribute('href', '#/avaliacao/1');
  await page.waitForTimeout(3000); // confete
  expect(await violacoes(page)).toEqual([]);
  const { progresso } = await lerSalvo(page);
  expect(progresso.vidas).toEqual(vidasAntes);
  expect(Object.keys(progresso.conquistas)).toEqual(expect.arrayContaining(['chefao-1', 'chefao-sem-erros']));

  await page.getByRole('link', { name: 'Voltar para a ilha' }).click();
  await expect(page.getByRole('region', { name: new RegExp(chefao.nome) })).toContainText('Você venceu em');
  await semRolagemLateral(page);
  await expect(page.getByRole('region', { name: new RegExp(chefao.nome) }).getByRole('link', { name: 'Lutar de novo' })).toBeVisible();
  await page.goto('/#/');
  await expect(page.getByText('👑 chefão derrotado')).toBeVisible();
  expect(erros).toEqual([]);
});

test('perde no terceiro erro, os erros vão para a revisão e a revanche traz outras perguntas', async ({ page }) => {
  await chegarNoChefao(page);
  await page.goto('/#/chefao/1');
  const primeira = await sorteio(page, 0);
  await page.getByRole('button', { name: 'Lutar!' }).click();
  for (let i = 0; i < 3; i++) {
    await responder(page, primeira[i], false);
    await expect(page.getByText(`Seus escudos: ${2 - i} de 3`)).toBeAttached();
    await expect(vida(page)).toHaveAttribute('aria-valuenow', '10');
    if (i === 0) {
      await page.waitForTimeout(600);
      expect(await violacoes(page)).toEqual([]);
    }
    await page.getByRole('button', { name: i < 2 ? 'Continuar' : 'Ver o fim da batalha' }).click();
  }
  await expect(page.getByRole('heading', { name: `${chefao.nome} venceu desta vez` })).toBeFocused();
  expect(await violacoes(page)).toEqual([]);
  await expect.poll(async () => (await lerSalvo(page)).progresso.revisao.length).toBe(3);

  const segunda = await sorteio(page, 1);
  expect(segunda.map((e) => e.id)).not.toEqual(primeira.map((e) => e.id));
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(vida(page)).toHaveAttribute('aria-valuenow', '10');
  await expect(page.getByText('Seus escudos: 3 de 3')).toBeAttached();
  await responder(page, segunda[0], true);
  await expect(vida(page)).toHaveAttribute('aria-valuenow', '9');
  await page.getByRole('link', { name: 'Sair da batalha' }).click();
  await expect(page.getByRole('region', { name: new RegExp(chefao.nome) }).getByRole('link', { name: 'Enfrentar o chefão' })).toBeVisible();
});
