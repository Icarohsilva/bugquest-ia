/**
 * npm run exportar-publico
 * Modo B do Modo comunidade: lê meu-progresso/progresso.json e escreve
 * alunos/<usuario>/perfil.json e progresso.json SÓ com os dados públicos
 * que o aluno escolheu nas Configurações. Depois é só abrir o PR.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseGrade } from '../app/src/conteudo/parse';
import { perfilPublico, progressoPublico } from '../app/src/comunidade/publico';
import { mapaDeDominio } from '../app/src/jogo/dominio';
import type { Configuracoes, Perfil, Progresso } from '../app/src/estado/tipos';
import { RAIZ, ler } from './repo';

const { perfil, config, progresso } = JSON.parse(readFileSync(join(RAIZ, 'meu-progresso/progresso.json'), 'utf8')) as { perfil: Perfil; config: Configuracoes; progresso: Progresso };
const usuario = config.comunidade.usuarioGithub;
if (!usuario) {
  console.error('✖ Preencha “Seu usuário do GitHub” em Configurações > Modo comunidade, no jogo, e tente de novo.');
  process.exit(1);
}
const grade = parseGrade(ler('conteudo/grade.yaml'));
const dominio = Object.fromEntries(
  mapaDeDominio(progresso, grade, grade.ilhas.map((i) => i.numero))
    .filter((d) => d.pct !== null)
    .map((d) => [`${d.ilha}:${d.topico}`, d.pct as number]),
);
const xp = progresso.xp.reduce((s, e) => s + e.xp, 0);
const pasta = join(RAIZ, 'alunos', usuario);
mkdirSync(pasta, { recursive: true });
writeFileSync(join(pasta, 'perfil.json'), JSON.stringify(perfilPublico(perfil, config, xp), null, 2) + '\n');
writeFileSync(join(pasta, 'progresso.json'), JSON.stringify(progressoPublico(progresso, config, dominio), null, 2) + '\n');
console.log(`✔ Dados públicos escritos em alunos/${usuario}/. Nenhuma chave, entrega ou diário foi incluído.`);
