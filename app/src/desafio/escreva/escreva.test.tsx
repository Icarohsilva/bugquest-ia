import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BUGS_TESTAVEIS, desafioDoDia, INICIO_ESCREVA_O_TESTE, SISTEMAS_TESTAVEIS, type IdSistemaTestavel } from '../../jogo/agenda';
import { somarDias } from '../../jogo/datas';
import { SISTEMAS } from '../sistemas';
import { TELAS } from '../telas';
import { DESAFIOS_DE_TESTE } from './desafios';
import { ELEMENTOS, escreverComeco, escreverLinha, escreverTeste, inserirLinha } from './elementos';
import { rodarTeste } from './executor';
import { ErroDeSintaxe, lerTeste, LIMITE_DE_LETRAS, type Estilo } from './linguagem';

const ESTILOS: Estilo[] = ['playwright', 'cypress'];

async function rodar(sistema: IdSistemaTestavel, codigo: string, estilo: Estilo, bugs: string[] = []) {
  const Tela = TELAS[sistema];
  const { container, unmount } = render(<Tela bugs={new Set(bugs)} />);
  const r = await rodarTeste(container, lerTeste(codigo, estilo), { ehVisivel: () => true });
  unmount();
  return r;
}
const erro = (codigo: string, estilo: Estilo = 'playwright') => {
  try {
    lerTeste(codigo, estilo);
  } catch (e) {
    if (e instanceof ErroDeSintaxe) return `${e.linha}: ${e.message}`;
    throw e;
  }
  return null;
};

describe.each(SISTEMAS_TESTAVEIS)('desafios de %s', (sistema) => {
  const bugs = BUGS_TESTAVEIS[sistema].map((n) => SISTEMAS[sistema].bugs[n]);

  it('tem um desafio para cada bug da agenda, com regra que existe', () => {
    expect(bugs).toHaveLength(8);
    expect(Object.keys(DESAFIOS_DE_TESTE[sistema]).sort()).toEqual(bugs.map((b) => b.id).sort());
    for (const d of Object.values(DESAFIOS_DE_TESTE[sistema])) expect(SISTEMAS[sistema].regras[d.regra]).toBeTruthy();
  });

  it.each(bugs.flatMap((b) => ESTILOS.map((e) => [b.id, e] as const)))('%s em %s: a solução pega o bug, e o começo não', async (bug, estilo) => {
    const d = DESAFIOS_DE_TESTE[sistema][bug];
    const solucao = escreverTeste(sistema, d.solucao, estilo);
    expect(await rodar(sistema, solucao, estilo)).toEqual({ passou: true });
    expect(await rodar(sistema, solucao, estilo, [bug])).toMatchObject({ passou: false, tipo: 'verificacao' });

    // O começo roda nas duas versões. A conferência a mais só serve para ele poder ser lido.
    const comeco = `${escreverComeco(sistema, d.comeco, estilo)}${estilo === 'playwright' ? "await expect(page.getByText('nada disso')).toHaveCount(0);" : "cy.contains('nada disso').should('not.exist');"}`;
    expect(await rodar(sistema, comeco, estilo)).toEqual({ passou: true });
    expect(await rodar(sistema, comeco, estilo, [bug])).toEqual({ passou: true });
  });

  it('todo botão da paleta escreve uma linha que acha um elemento só', async () => {
    const preparar = { caixa: 'saque 50', cafeteria: '', cadastro: '', cinema: '' }[sistema];
    for (const estilo of ESTILOS) {
      const antes = preparar ? `${escreverTeste('caixa', [['saque', '50'], ['sacar']], estilo)}\n` : '';
      for (const e of ELEMENTOS[sistema]) {
        const linha = escreverLinha(e, estilo, e.tipo === 'lugar' ? 'A1' : 'zzz');
        const fim = e.tipo === 'texto' ? '' : estilo === 'playwright' ? "\nawait expect(page.getByText('nada disso')).toHaveCount(0);" : "\ncy.contains('nada disso').should('not.exist');";
        const r = await rodar(sistema, antes + linha + fim, estilo);
        if (e.tipo === 'texto') expect(r, linha).toMatchObject({ passou: false, tipo: 'verificacao' });
        else expect(r, linha).toEqual({ passou: true });
      }
    }
  });
});

describe('leitura do teste', () => {
  it('aceita aspas curvas, comentários, linhas quebradas e page.goto', () => {
    expect(lerTeste(`await page.goto('/');\n// oi\n/* a\nb */ await page\n  .getByLabel(“Idade”)\n  .fill("18")\nawait expect(page.getByTestId('resultado')).not.toHaveText(‘x’);`, 'playwright')).toMatchObject([
      { linha: 4, tipo: 'acao', acao: 'preencher', valor: '18', alvo: { por: 'rotulo', valor: 'Idade' } },
      { linha: 7, tipo: 'verificar', nao: true, verificacao: 'texto', valor: 'x' },
    ]);
    expect(lerTeste(`cy.visit('/')\ncy.get('li').first().should('be.visible')\n  .and('contain', 'a')`, 'cypress')).toMatchObject([{ alvo: { indice: 0 }, verificacao: 'visivel' }, { linha: 3, verificacao: 'contem', valor: 'a' }]);
  });

  it.each([
    [`page.getByLabel('Nome').fill('Ana');`, 'await'],
    [`await page.getByLabel('Nome').fill('Ana';`, 'Faltou ")"'],
    [`await page.getByLabel('Nome).fill();`, 'aspas não foi fechado'],
    [`await page.getByLabel('Nome').fill();`, 'fill() precisa de um texto'],
    [`await page.getByLabel('Nome').hover();`, 'hover() não existe'],
    [`await page.getByLabel('Nome');`, 'Falta dizer o que fazer'],
    [`await expect(page.getByLabel('Nome')).toBeCool();`, 'toBeCool() não existe'],
    [`await expect(page.getByLabel('Nome')).toBeVisible;`, 'Faltaram os parênteses'],
    [`await page.getByLabel('Nome').constructor();`, 'constructor() não existe'],
    [`test('x', async ({ page }) => {`, 'só as linhas de dentro'],
    [`cy.get('a').click();`, 'Isto é Cypress'],
    [`await page.getByText(/x/).click();`, 'Expressão regular'],
    [`await page.getByLabel('Nome').click();`, 'não confere nada'],
    ['', 'não confere nada'],
    ['x'.repeat(LIMITE_DE_LETRAS + 1), 'grande demais'],
  ])('explica o erro de %s', (codigo, parte) => {
    expect(erro(codigo)).toContain(parte);
  });

  it.each([
    [`await page.getByLabel('Nome').click();`, 'Isto é Playwright'],
    [`cy.get('a').type('{enter}');`, '{enter}'],
    [`cy.get('a').should('be.legal');`, "'be.legal' não existe"],
    [`cy.get('a').should('have.text');`, 'precisa de um segundo valor'],
    [`cy.get('a').should('constructor');`, "'constructor' não existe"],
    [`cy.click();`, 'click() não existe'],
    [`it('x', () => {`, 'só as linhas de dentro'],
  ])('em Cypress, explica o erro de %s', (codigo, parte) => {
    expect(erro(codigo, 'cypress')).toContain(parte);
  });

  it('diz a linha certa', () => {
    expect(erro(`await page.getByLabel('Nome').fill('a');\n\nawait page.getByLabel('Nome').voar();`)).toMatch(/^3: /);
    expect(erro(`await page.getByLabel('a').click()\nawait page.getByLabel('b').click(`)).toMatch(/^2: /);
  });
});

describe('execução', () => {
  it('avisa quando não acha, quando acha vários e quando a conferência não bate', async () => {
    expect(await rodar('cadastro', `await page.getByLabel('Apelido').fill('a');\nawait expect(page.getByLabel('Nome')).toBeVisible();`, 'playwright')).toMatchObject({ passou: false, tipo: 'elemento', linha: 1, motivo: expect.stringContaining('Não achei') });
    expect(await rodar('cadastro', `await page.getByLabel('Senha').fill('a');\nawait expect(page.getByLabel('Nome')).toBeVisible();`, 'playwright')).toMatchObject({ passou: false, tipo: 'elemento', motivo: expect.stringContaining('Achei 2') });
    expect(await rodar('cafeteria', `await expect(page.getByTestId('total')).toHaveText('R$ 1,00');`, 'playwright')).toEqual({ passou: false, tipo: 'verificacao', linha: 1, motivo: 'Esperava "R$ 1,00", e veio "R$ 28,00".' });
  });

  it('confere campo, caixa, quantidade e negação', async () => {
    const pw = `await page.getByLabel('Nome').fill('Ana');
await expect(page.getByLabel('Nome')).toHaveValue('Ana');
await page.getByLabel('Nome').clear();
await expect(page.getByLabel('Nome')).not.toHaveValue('Ana');
await page.getByRole('checkbox').check();
await expect(page.getByRole('checkbox', { name: 'termos' })).toBeChecked();
await expect(page.getByRole('textbox')).toHaveCount(6);
await expect(page.getByRole('button', { name: 'Criar conta' })).toBeEnabled();
await expect(page.getByRole('button', { name: 'Criar conta' })).not.toBeDisabled();`;
    expect(await rodar('cadastro', pw, 'playwright')).toEqual({ passou: true });
    const cy = `cy.get('[data-testid="nome"]').type('An').type('a').should('have.value', 'Ana');
cy.contains('Aceito os termos').click();
cy.get('input[type="checkbox"]').should('be.checked');
cy.get('input').should('have.length', 7);
cy.contains('Criar conta').should('be.visible').and('not.be.disabled');`;
    expect(await rodar('cadastro', cy, 'cypress')).toEqual({ passou: true });
  });
});

describe('botões que escrevem código', () => {
  it('põe a linha depois do cursor, com o cursor dentro das aspas', () => {
    const idade = ELEMENTOS.cadastro.find((e) => e.id === 'idade')!;
    const linha = escreverLinha(idade, 'playwright');
    const r = inserirLinha('a();\nb();', 1, linha);
    expect(r.codigo).toBe(`a();\n${linha}\nb();`);
    expect(r.codigo.slice(r.cursor - 6, r.cursor + 3)).toBe("fill('');");
    expect(inserirLinha('a();\n', 5, 'x').codigo).toBe('a();\nx');
    expect(inserirLinha('', 0, 'x')).toEqual({ codigo: 'x', cursor: 1 });
    const lugar = inserirLinha('', 0, escreverLinha(ELEMENTOS.cinema[0], 'cypress'));
    expect(`${lugar.codigo.slice(0, lugar.cursor)}A1${lugar.codigo.slice(lugar.cursor)}`).toContain('[aria-label^="A1"]');
  });
});

it('sexta-feira, a agenda passa pelos 4 sistemas e não repete nenhum bug em 32 semanas', () => {
  const sextas = Array.from({ length: 32 }, (_, i) => desafioDoDia(somarDias(INICIO_ESCREVA_O_TESTE, i * 7)));
  const vistos = sextas.map((d) => {
    if (d.formato !== 'escreva-o-teste') throw new Error(d.formato);
    expect(BUGS_TESTAVEIS[d.sistema]).toContain(d.bugs[0]);
    return `${d.sistema}:${d.bugs}`;
  });
  expect(new Set(vistos).size).toBe(32);
  expect(new Set(vistos.slice(0, 4).map((v) => v.split(':')[0])).size).toBe(4);
});
