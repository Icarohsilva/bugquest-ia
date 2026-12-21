/**
 * Pré-revisão por IA das propostas de desafio (opcional, roda na Action
 * se o repositório tiver o segredo ANTHROPIC_API_KEY). Só comenta: quem
 * decide é a comunidade (votos) e o mantenedor (move para desafios/ativos/).
 */
import { writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { criarProvedor } from '../app/src/ia/provedores';
import { DesafioSchema } from '../app/src/schemas';

async function principal() {
  const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo, PR_NUMERO: numero, ANTHROPIC_API_KEY: chave } = process.env;
  const saida = process.env.ARQUIVO_REVISAO ?? 'revisao.md';
  if (!token || !repo || !numero || !chave) return;
  const r = await fetch(`https://api.github.com/repos/${repo}/pulls/${numero}/files?per_page=100`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } });
  const arquivos = ((await r.json()) as { filename: string; raw_url: string }[]).filter((f) => f.filename.startsWith('desafios/propostos/'));
  if (!arquivos.length) return;
  const provedor = criarProvedor({ provedor: 'anthropic', modelo: process.env.REVISAO_MODELO ?? 'claude-opus-5-5', chave, urlOllama: '' });
  const partes: string[] = ['## 🤖 Pré-revisão automática do desafio', ''];
  for (const f of arquivos) {
    const desafio = DesafioSchema.parse(parse(await (await fetch(f.raw_url)).text()));
    const resposta = await provedor.gerarTexto({
      sistema: 'Você revisa propostas de desafios de uma trilha comunitária de Testes de Software com IA (não é pós-graduação). Responda em português do Brasil, em markdown curto.',
      mensagem: `Revise a proposta abaixo. Avalie em tópicos curtos: (1) clareza do enunciado, (2) se é possível resolver usando a Loja Bugada ou ferramentas gratuitas, (3) se os critérios de aceite são verificáveis, (4) se o nível (${desafio.nivel}) parece adequado, (5) riscos (dados pessoais reais, conteúdo copiado, pedido de segredos). Termine com "Sugestão: aprovar", "Sugestão: ajustar" ou "Sugestão: recusar" e o motivo em uma frase.\n\n${JSON.stringify(desafio, null, 2)}`,
      maxTokens: 4000,
    });
    partes.push(`### ${desafio.titulo}`, '', resposta.texto.trim(), '');
  }
  partes.push('_Pré-revisão gerada por IA: pode errar. A decisão final é da comunidade e do mantenedor._');
  writeFileSync(saida, partes.join('\n'));
}

principal().catch((e) => {
  console.error('Pré-revisão falhou (não bloqueia o PR):', e);
});
