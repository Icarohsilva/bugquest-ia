/** Os pedaços de cada sistema que um teste usa, e como escrever cada comando nos dois estilos. */
import type { IdSistemaTestavel } from '../../jogo/agenda';
import type { Estilo } from './linguagem';

export type Elemento = { id: string; nome: string } & (
  | { tipo: 'campo' | 'caixa'; rotulo: string; testid: string }
  /** `icone`: o texto do botão é um símbolo, então o nome está no aria-label. */
  | { tipo: 'botao'; rotulo: string; icone?: boolean }
  /** Um lugar do cinema: qual deles é o valor do passo. */
  | { tipo: 'lugar' }
  /** `contem`: a tela mostra mais do que interessa conferir (emoji, por exemplo). */
  | { tipo: 'texto'; testid: string; contem?: boolean }
);

const campo = (id: string, rotulo: string, testid = id): Elemento => ({ id, nome: rotulo, tipo: 'campo', rotulo, testid });
const botao = (id: string, rotulo: string, icone = false): Elemento => ({ id, nome: rotulo, tipo: 'botao', rotulo, icone });
const valor = (id: string, nome: string): Elemento => ({ id, nome, tipo: 'texto', testid: id });
const aviso = (id: string, nome: string): Elemento => ({ id, nome, tipo: 'texto', testid: id, contem: true });

export const ELEMENTOS: Record<IdSistemaTestavel, Elemento[]> = {
  cafeteria: [
    campo('cupom', 'Cupom'),
    botao('aplicar', 'Aplicar'),
    botao('mais-cafe', 'Mais Café', true),
    botao('menos-cafe', 'Menos Café', true),
    botao('mais-bolo', 'Mais Fatia de bolo', true),
    botao('menos-bolo', 'Menos Fatia de bolo', true),
    botao('mais-pao', 'Mais Pão de queijo', true),
    botao('menos-pao', 'Menos Pão de queijo', true),
    aviso('aviso-cupom', 'Aviso do cupom'),
    aviso('carrinho', 'Número no carrinho'),
    valor('quantidade-cafe', 'Quantidade de café'),
    valor('quantidade-bolo', 'Quantidade de bolo'),
    valor('quantidade-pao', 'Quantidade de pão'),
    valor('linha-cafe', 'Valor da linha do café'),
    valor('linha-bolo', 'Valor da linha do bolo'),
    valor('linha-pao', 'Valor da linha do pão'),
    valor('subtotal', 'Subtotal'),
    valor('desconto', 'Desconto'),
    valor('entrega', 'Entrega'),
    valor('total', 'Total'),
  ],
  cadastro: [
    campo('nome', 'Nome'),
    campo('email', 'E-mail'),
    campo('idade', 'Idade'),
    campo('senha', 'Senha'),
    campo('repetir', 'Repetir senha'),
    campo('sobre', 'Sobre você'),
    { id: 'termos', nome: 'Aceito os termos', tipo: 'caixa', rotulo: 'Aceito os termos', testid: 'termos' },
    botao('criar', 'Criar conta'),
    botao('limpar', 'Limpar'),
    aviso('resultado', 'Resultado do cadastro'),
    aviso('aviso-nome', 'Aviso do nome'),
    aviso('aviso-email', 'Aviso do e-mail'),
    aviso('aviso-idade', 'Aviso da idade'),
    aviso('aviso-senha', 'Aviso da senha'),
    aviso('aviso-repetir', 'Aviso de repetir senha'),
    aviso('aviso-termos', 'Aviso dos termos'),
    valor('contador', 'Contador de "Sobre você"'),
  ],
  caixa: [
    campo('saque', 'Valor do saque', 'valor-saque'),
    botao('sacar', 'Sacar'),
    campo('deposito', 'Valor do depósito', 'valor-deposito'),
    botao('depositar', 'Depositar'),
    aviso('mensagem', 'Mensagem do caixa'),
    valor('saldo', 'Saldo'),
    valor('notas', 'Notas entregues'),
    valor('tarifas', 'Tarifas'),
    aviso('extrato', 'Extrato'),
    { id: 'extrato-topo', nome: 'Primeira linha do extrato', tipo: 'texto', testid: 'extrato', contem: true },
  ],
  cinema: [
    { id: 'lugar', nome: 'Lugar (A1, B2…)', tipo: 'lugar' },
    botao('mais-meia', 'Mais meia', true),
    botao('menos-meia', 'Menos meia', true),
    botao('limpar', 'Limpar'),
    aviso('mensagem', 'Mensagem da sala'),
    valor('lugares', 'Seus lugares'),
    aviso('livres', 'Lugares livres'),
    valor('quantidade-meias', 'Quantidade de meias'),
    valor('valor-inteiras', 'Valor das inteiras'),
    valor('valor-meias', 'Valor das meias'),
    valor('vip', 'Adicional VIP'),
    valor('taxa', 'Taxa'),
    valor('total', 'Total'),
  ],
};

/** Um passo do teste: elemento e, se precisar, o valor. */
export type Passo = [elemento: string, valor?: string];

const COMENTARIO = '// Agora confira se a regra foi seguida';
const aspas = (t: string) => `'${t.replace(/[\\']/g, '\\$&')}'`;
const porTestid = (id: string) => `'[data-testid="${id}"]'`;

export function escreverLinha(e: Elemento, estilo: Estilo, valor = ''): string {
  if (estilo === 'playwright') {
    switch (e.tipo) {
      case 'campo':
        // "Senha" também casa com "Repetir senha": o exact escolhe um só.
        return `await page.getByLabel(${aspas(e.rotulo)}${e.id === 'senha' ? ', { exact: true }' : ''}).fill(${aspas(valor)});`;
      case 'caixa':
        return `await page.getByLabel(${aspas(e.rotulo)}).check();`;
      case 'botao':
        return `await page.getByRole('button', { name: ${aspas(e.rotulo)} }).click();`;
      case 'lugar':
        return `await page.getByRole('button', { name: ${aspas(valor)} }).click();`;
      case 'texto': {
        const alvo = e.id === 'extrato-topo' ? `page.getByRole('listitem').first()` : `page.getByTestId(${aspas(e.testid)})`;
        return `await expect(${alvo}).${e.contem ? 'toContainText' : 'toHaveText'}(${aspas(valor)});`;
      }
    }
  }
  switch (e.tipo) {
    case 'campo':
      return `cy.get(${porTestid(e.testid)}).clear().type(${aspas(valor)});`;
    case 'caixa':
      return `cy.get(${porTestid(e.testid)}).check();`;
    case 'botao':
      return e.icone ? `cy.get('[aria-label="${e.rotulo}"]').click();` : `cy.contains('button', ${aspas(e.rotulo)}).click();`;
    case 'lugar':
      return `cy.get('[aria-label^="${valor}"]').click();`;
    case 'texto': {
      const alvo = e.id === 'extrato-topo' ? `cy.get('[data-testid="extrato"] li').first()` : `cy.get(${porTestid(e.testid)})`;
      return `${alvo}.should('${e.contem ? 'contain.text' : 'have.text'}', ${aspas(valor)});`;
    }
  }
}

export function escreverTeste(sistema: IdSistemaTestavel, passos: Passo[], estilo: Estilo): string {
  return passos
    .map(([id, v]) => {
      const e = ELEMENTOS[sistema].find((x) => x.id === id);
      if (!e) throw new Error(`Elemento desconhecido em ${sistema}: ${id}`);
      return escreverLinha(e, estilo, v);
    })
    .join('\n');
}

/** O teste que a pessoa recebe: os passos prontos e a parte que falta. */
export const escreverComeco = (sistema: IdSistemaTestavel, passos: Passo[], estilo: Estilo) => [escreverTeste(sistema, passos, estilo), COMENTARIO, ''].filter((t, i) => i > 0 || t).join('\n');

/** Onde fica o cursor na linha nova: dentro das aspas vazias, ou no fim. */
export function cursorNaLinha(linha: string): number {
  // No Cypress, o lugar do cinema fica no meio de um seletor.
  const lugar = linha.indexOf('^=""');
  if (lugar >= 0) return lugar + 3;
  const vazio = linha.lastIndexOf("''");
  return vazio >= 0 ? vazio + 1 : linha.length;
}

/** Põe a linha depois da linha do cursor (ou no lugar dela, se estiver vazia). */
export function inserirLinha(codigo: string, cursor: number, linha: string): { codigo: string; cursor: number } {
  const inicio = codigo.lastIndexOf('\n', cursor - 1) + 1;
  const quebra = codigo.indexOf('\n', cursor);
  const fim = quebra < 0 ? codigo.length : quebra;
  const vazia = !codigo.slice(inicio, fim).trim();
  const onde = vazia ? inicio : fim + 1;
  const antes = vazia ? codigo.slice(0, inicio) : `${codigo.slice(0, fim)}\n`;
  const depois = codigo.slice(fim);
  return { codigo: `${antes}${linha}${depois}`, cursor: onde + cursorNaLinha(linha) };
}
