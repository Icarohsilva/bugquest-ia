import { readdirSync, readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { parse } from 'yaml';
import type { Progresso } from '../src/estado/tipos';
import { acharFalha, falhou, type Entrada } from '../src/jogo/miniApp';
import type { Exercicio } from '../src/schemas';

/** Faz o onboarding completo com as opções padrão e cai na primeira lição. */
export async function fazerOnboarding(page: Page, nome = 'Ana Testadora') {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByLabel('Seu nome (vai no certificado)').fill(nome);
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
  await page.getByRole('button', { name: 'Começar minha primeira lição' }).click();
}

/** Ordena os itens do exercício "ordene" na ordem pedida, usando os botões ↑. */
export async function ordenar(page: Page, ordem: string[]) {
  for (let alvo = 0; alvo < ordem.length; alvo++) {
    for (let guarda = 0; guarda < 10; guarda++) {
      const textos = await page.getByRole('list', { name: 'Itens para ordenar' }).getByRole('listitem').allInnerTexts();
      const atual = textos.findIndex((t) => t.includes(ordem[alvo]));
      if (atual === alvo) break;
      await page.getByRole('button', { name: `Subir: ${ordem[alvo]}` }).click();
    }
  }
}

/** Responde os exercícios em que se mexe em algo. Devolve false se for de outro tipo. */
export async function responderInterativo(page: Page, ex: Exercicio, certo: boolean): Promise<boolean> {
  if (ex.tipo === 'teste-o-app') {
    const certa = acharFalha(ex)!;
    let entrada: Entrada = certa;
    if (!certo) {
      const combina = ex.campos.reduce<Entrada[]>((l, c) => l.flatMap((e) => (c.tipo === 'escolha' ? c.opcoes : [1, 5, 11, 30]).map((v) => ({ ...e, [c.id]: v }))), [{}]);
      entrada = combina.find((e) => !falhou(ex, e))!;
    }
    for (const c of ex.campos) {
      const campo = page.getByLabel(c.rotulo, { exact: true });
      if (c.tipo === 'numero') await campo.fill(String(entrada[c.id]));
      else await campo.selectOption(String(entrada[c.id]));
    }
    await page.getByRole('button', { name: ex.botao, exact: true }).click();
    await page.getByRole('radio').first().check();
    return true;
  }
  if (ex.tipo === 'monte-a-tabela') {
    for (const [i, r] of ex.regras.entries()) {
      for (const [j, c] of ex.condicoes.entries()) {
        const celula = page.getByRole('button', { name: `Regra ${i + 1}, ${c}` });
        await celula.click();
        if (!r.valores[j]) await celula.click();
      }
      const acao = certo || i ? r.acao : ex.acoes.find((a) => a !== r.acao)!;
      await page.getByRole('radio', { name: `Regra ${i + 1}: ${acao}`, exact: true }).check();
    }
    return true;
  }
  if (ex.tipo === 'pegue-a-mentira') {
    const i = ex.conversa.findIndex((c) => c.mentira === certo);
    await page.getByRole('button', { name: ex.conversa[i].pergunta }).click();
    await page.getByRole('button', { name: 'É mentira' }).click();
    return true;
  }
  return false;
}

/** Muda o progresso salvo no navegador (IndexedDB) e recarrega a página. A função recebe o estado salvo e o argumento. */
export async function mudarProgresso<T>(page: Page, mudanca: Record<string, T>) {
  // O jogo grava em segundo plano: espera o perfil aparecer no banco antes de mexer.
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolver) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onerror = () => resolver(false);
        abrir.onsuccess = () => {
          const db = abrir.result;
          if (!db.objectStoreNames.contains('keyval')) return resolver(false);
          const ler = db.transaction('keyval').objectStore('keyval').get('bugquest-ia');
          ler.onsuccess = () => {
            db.close();
            resolver(!!ler.result && !!JSON.parse(ler.result).state.perfil);
          };
        };
      }),
  );
  await page.evaluate(
    (novo) =>
      new Promise<void>((resolver, rejeitar) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onsuccess = () => {
          const loja = abrir.result.transaction('keyval', 'readwrite').objectStore('keyval');
          const ler = loja.get('bugquest-ia');
          ler.onsuccess = () => {
            const bruto = JSON.parse(ler.result);
            Object.assign(bruto.state.progresso, novo);
            const gravar = loja.put(JSON.stringify(bruto), 'bugquest-ia');
            gravar.onsuccess = () => resolver();
            gravar.onerror = () => rejeitar(gravar.error);
          };
        };
      }),
    mudanca,
  );
  await page.reload();
}

/** Lê o que o jogo salvou no navegador. */
export const lerSalvo = (page: Page): Promise<{ perfil: { id: string }; progresso: Progresso }> =>
  page.evaluate(
    () =>
      new Promise((resolver) => {
        const abrir = indexedDB.open('keyval-store');
        abrir.onsuccess = () => {
          const ler = abrir.result.transaction('keyval').objectStore('keyval').get('bugquest-ia');
          ler.onsuccess = () => resolver(JSON.parse(ler.result).state);
        };
      }),
  );

// O sorteio muda a cada partida, então a resposta sai do conteúdo, pela afirmação na tela.
const base = new URL('../../conteudo/base/', import.meta.url);
const gabarito = new Map<string, boolean>();
for (const ilha of readdirSync(base)) {
  for (const arquivo of readdirSync(new URL(`${ilha}/`, base)).filter((a) => a.startsWith('licao-'))) {
    for (const e of parse(readFileSync(new URL(`${ilha}/${arquivo}`, base), 'utf8')).exercicios) if (e.tipo === 'verdadeiro-falso') gabarito.set(e.afirmacao, e.resposta);
  }
}

/** Responde uma afirmação do modo relâmpago. Precisa do relógio de mentira (page.clock). */
export async function responderAfirmacao(page: Page, certo: boolean, teclado = false) {
  const afirmacao = await page.getByRole('heading', { level: 1 }).innerText();
  expect(gabarito.has(afirmacao), afirmacao).toBe(true);
  const valor = gabarito.get(afirmacao) === certo;
  await page.clock.runFor(400);
  if (teclado) await page.keyboard.press(valor ? 'ArrowLeft' : 'ArrowRight');
  else await page.getByRole('button', { name: valor ? 'Verdadeiro' : 'Falso' }).click();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(afirmacao);
}
