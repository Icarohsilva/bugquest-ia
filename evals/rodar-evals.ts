/**
 * npm run evals             → roda os evals offline (sem custo).
 * npm run evals -- --ao-vivo → roda o AVALIADOR de verdade nos casos de evals/casos
 *                              (precisa de ANTHROPIC_API_KEY; custa alguns centavos de dólar).
 * Use antes de mudar um prompt: a versão nova precisa passar em todos os casos.
 */
import { execSync } from 'node:child_process';
import { montarConteudoIlha, parseFontes, parseRubrica } from '../app/src/conteudo/parse';
import { custoUSD } from '../app/src/ia/custo';
import { criarProvedor } from '../app/src/ia/provedores';
import { corrigirEntrega } from '../app/src/ia/servicos';
import { notaPonderada } from '../app/src/jogo/avaliacao';
import { ler, listar } from '../scripts/repo';
import { lerCasos, lerTemplates } from './comum';

async function aoVivo() {
  const chave = process.env.ANTHROPIC_API_KEY;
  if (!chave) {
    console.error('Defina ANTHROPIC_API_KEY para rodar ao vivo. Ex.: ANTHROPIC_API_KEY=sua-chave npm run evals -- --ao-vivo');
    process.exit(2);
  }
  const modelo = process.env.EVAL_MODELO ?? 'claude-opus-5-5';
  const provedor = criarProvedor({ provedor: 'anthropic', modelo, chave, urlOllama: '' });
  const rubrica = parseRubrica(ler('conteudo/rubricas/padrao.yaml'));
  const conteudo = montarConteudoIlha(ler('conteudo/base/ilha-01/ilha.yaml'), listar('conteudo/base/ilha-01', (n) => n.startsWith('licao-')).map((arquivo) => ({ arquivo, yaml: ler(arquivo) })), parseFontes(ler('curadoria/fontes-verificadas.yaml')));
  let falhas = 0;
  let custo = 0;
  for (const caso of lerCasos()) {
    const { dados, respostas } = await corrigirEntrega({
      provedor,
      templates: lerTemplates(),
      rubrica,
      enunciado: conteudo.avaliacao,
      entrega: caso.entrega,
      respostasDecisao: conteudo.avaliacao.perguntasDecisao.map((pergunta, i) => ({ pergunta, resposta: caso.respostasDecisao[i] })),
    });
    custo += respostas.reduce((s, r) => s + (custoUSD('anthropic', r.modelo, r.tokensEntrada, r.tokensSaida) ?? 0), 0);
    const nota = notaPonderada(rubrica, dados.notasPorCriterio);
    const ok = nota >= rubrica.notaMinima === caso.espera.aprovado && (caso.espera.notaMin === undefined || nota >= caso.espera.notaMin) && (caso.espera.notaMax === undefined || nota <= caso.espera.notaMax);
    if (!ok) falhas++;
    console.log(`${ok ? '✅' : '❌'} ${caso.nome}: nota ${nota.toFixed(1)} (esperado ${JSON.stringify(caso.espera)})`);
  }
  console.log(`\nCusto aproximado: US$ ${custo.toFixed(4)}`);
  if (falhas) process.exit(1);
}

if (process.argv.includes('--ao-vivo')) void aoVivo();
else execSync('npx vitest run --config scripts/vitest.config.ts evals/', { stdio: 'inherit' });
