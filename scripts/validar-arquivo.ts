/**
 * npm run validar-arquivo -- <tipo> <arquivo>
 * Valida um arquivo gerado no Modo B (Claude Code) antes de o jogo ler.
 * Tipos: conteudo-ilha | correcao | fontes | reforco | cacada
 * Exemplo: npm run validar-arquivo -- conteudo-ilha meu-progresso/ilhas/ilha-02/conteudo.json
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { checarCoberturaTopicos, montarConteudoIlha, parseFontes, parseGrade } from '../app/src/conteudo/parse';
import { checarReforco } from '../app/src/conteudo/reforco';
import { ConfirmacaoCacadaSchema, ConteudoIlhaSchema, CorrecaoIASchema, FonteSchema, ReforcoIlhaSchema, formatarErros } from '../app/src/schemas';
import { ler, listar, RAIZ } from './repo';

export function validarArquivo(tipo: string, dados: unknown): string[] {
  if (tipo === 'conteudo-ilha') {
    const r = ConteudoIlhaSchema.safeParse(dados);
    if (!r.success) return formatarErros(r.error);
    const grade = parseGrade(ler('conteudo/grade.yaml'));
    return checarCoberturaTopicos(r.data, grade);
  }
  if (tipo === 'correcao') {
    const r = CorrecaoIASchema.safeParse(dados);
    return r.success ? [] : formatarErros(r.error);
  }
  if (tipo === 'cacada') {
    const r = ConfirmacaoCacadaSchema.safeParse(dados);
    return r.success ? [] : formatarErros(r.error);
  }
  if (tipo === 'fontes') {
    const r = z.array(FonteSchema).safeParse(dados);
    return r.success ? [] : formatarErros(r.error);
  }
  if (tipo === 'reforco') {
    const r = ReforcoIlhaSchema.safeParse(dados);
    if (!r.success) return formatarErros(r.error);
    const pasta = `conteudo/base/ilha-${String(r.data.ilha).padStart(2, '0')}`;
    const licoes = listar(pasta, (n) => /^licao-\d{2}\.yaml$/.test(n)).map((arquivo) => ({ arquivo, yaml: ler(arquivo) }));
    if (!licoes.length) return [`Não achei a ilha ${r.data.ilha} em ${pasta}`];
    const oficial = montarConteudoIlha(ler(`${pasta}/ilha.yaml`), licoes, parseFontes(ler('curadoria/fontes-verificadas.yaml')));
    return checarReforco(r.data, oficial, parseGrade(ler('conteudo/grade.yaml')));
  }
  return [`Tipo desconhecido "${tipo}". Use conteudo-ilha, correcao, fontes, reforco ou cacada.`];
}

if (process.argv[1]?.endsWith('validar-arquivo.ts')) {
  const [tipo, arquivo] = process.argv.slice(2);
  if (!tipo || !arquivo) {
    console.error('Uso: npm run validar-arquivo -- <conteudo-ilha|correcao|fontes|reforco|cacada> <arquivo.json>');
    process.exit(2);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(readFileSync(resolve(RAIZ, arquivo), 'utf8'));
  } catch (e) {
    console.error(`✖ Não consegui ler ${arquivo} como JSON: ${(e as Error).message}`);
    process.exit(1);
  }
  const erros = validarArquivo(tipo, dados);
  if (erros.length) {
    console.error(`✖ ${arquivo} tem ${erros.length} problema(s):`);
    for (const e of erros) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`✔ ${arquivo} é um ${tipo} válido.`);
}
