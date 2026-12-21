/** Checagem pura de lições de reforço contra a ilha oficial. Mensagens em PT-BR. */
import type { ConteudoIlha, Grade, ReforcoIlha } from '../schemas';

export function checarReforco(r: ReforcoIlha, oficial: ConteudoIlha, grade: Grade): string[] {
  const problemas: string[] = [];
  if (r.ilha !== oficial.ilha) problemas.push(`O reforço diz ser da ilha ${r.ilha}, mas a ilha oficial é a ${oficial.ilha}`);
  const ilha = grade.ilhas.find((i) => i.numero === oficial.ilha);
  if (!ilha) return [...problemas, `Ilha ${oficial.ilha} não existe na grade`];
  const obrigatorios = new Set(ilha.topicosObrigatorios.map((t) => t.id));
  for (const t of r.topicos) {
    if (!obrigatorios.has(t)) problemas.push(`Tópico "${t}" não está nos tópicos obrigatórios da ilha ${oficial.ilha}`);
  }
  if (r.licoes.length !== r.topicos.length) {
    problemas.push(`O reforço precisa de 1 lição por tópico: ${r.topicos.length} tópico(s) e ${r.licoes.length} lição(ões)`);
  }
  const cobertos = new Set<string>();
  const idsOficiais = new Set(oficial.licoes.flatMap((l) => l.exercicios.map((e) => e.id)));
  const idsVistos = new Set<string>();
  const escolhidos = new Set(r.topicos);
  for (const licao of r.licoes) {
    if (!licao.id.startsWith('reforco-')) problemas.push(`Lição ${licao.id} precisa ter id começando com "reforco-"`);
    if (licao.ilha !== oficial.ilha) problemas.push(`Lição ${licao.id} diz ser da ilha ${licao.ilha}`);
    if (new Set(licao.exercicios.map((e) => e.topico)).size > 1) {
      problemas.push(`Lição ${licao.id} mistura tópicos diferentes; cada lição deve ter um único tópico`);
    }
    for (const ex of licao.exercicios) {
      cobertos.add(ex.topico);
      if (!escolhidos.has(ex.topico)) problemas.push(`Exercício ${ex.id} usa tópico "${ex.topico}" fora dos tópicos do reforço`);
      if (idsOficiais.has(ex.id)) problemas.push(`Exercício ${ex.id} repete um id da ilha oficial`);
      else if (idsVistos.has(ex.id)) problemas.push(`Exercício ${ex.id} repete um id do próprio reforço`);
      idsVistos.add(ex.id);
    }
  }
  for (const t of r.topicos) {
    if (!cobertos.has(t)) problemas.push(`O tópico "${t}" não é coberto por nenhuma lição do reforço`);
  }
  return problemas;
}
