import { create } from 'zustand';
import { ConteudoIlhaSchema, ReforcoIlhaSchema, type ConteudoIlha, type Licao, type ReforcoIlha } from '../schemas';
import { grade, ilhasBase } from '../conteudo/repositorio';
import { diaLocal } from '../jogo/datas';
import { pendentes } from '../jogo/revisao';
import { lerArquivoLocal, listarArquivosLocais } from './armazenamento';
import type { ItemRevisao, Progresso } from './tipos';

export { resultadoAtual } from './resultados';

/** Ilhas geradas no Modo B (arquivos em meu-progresso/ilhas). Não persistido: relido ao abrir. */
export function lerReforcoLocal(texto: string, arquivo: string): ReforcoIlha | undefined {
  try {
    const r = ReforcoIlhaSchema.safeParse(JSON.parse(texto));
    if (r.success) return r.data;
    console.warn(`[BugQuest] ${arquivo} não passou no schema e foi ignorado.`, r.error.issues);
  } catch {
    console.warn(`[BugQuest] ${arquivo} não é um JSON válido.`);
  }
  return undefined;
}

export const useConteudoLocal = create<{ ilhas: Record<number, ConteudoIlha>; reforcos: Record<number, ReforcoIlha>; carregar: () => Promise<void> }>((set) => ({
  ilhas: {},
  reforcos: {},
  carregar: async () => {
    const arquivos = (await listarArquivosLocais('ilhas')).filter((a) => /^ilhas\/ilha-\d{2}\/conteudo\.json$/.test(a));
    const ilhas: Record<number, ConteudoIlha> = {};
    for (const a of arquivos) {
      const texto = await lerArquivoLocal(a);
      if (!texto) continue;
      try {
        const r = ConteudoIlhaSchema.safeParse(JSON.parse(texto));
        if (r.success) ilhas[r.data.ilha] = r.data;
        else console.warn(`[BugQuest] ${a} não passou no schema e foi ignorado.`, r.error.issues);
      } catch {
        console.warn(`[BugQuest] ${a} não é um JSON válido.`);
      }
    }
    const reforcos: Record<number, ReforcoIlha> = {};
    for (const a of (await listarArquivosLocais('ilhas')).filter((x) => /^ilhas\/ilha-\d{2}\/reforco\.json$/.test(x))) {
      const texto = await lerArquivoLocal(a);
      const r = texto ? lerReforcoLocal(texto, a) : undefined;
      if (r) reforcos[r.ilha] = r;
    }
    set({ ilhas, reforcos });
  },
}));

/** Prioridade: conteúdo da comunidade > gerado no jogo (Modo A) > gerado pelo Claude Code (Modo B). */
export function conteudoDaIlha(n: number, p: Pick<Progresso, 'ilhasGeradas' | 'fontesAtualizadas'>, locais: Record<number, ConteudoIlha>): ConteudoIlha | undefined {
  const c = ilhasBase[n] ?? p.ilhasGeradas[n] ?? locais[n];
  const atualizadas = p.fontesAtualizadas?.[n];
  return c && atualizadas ? { ...c, fontes: atualizadas.fontes } : c;
}

/** Reforço da ilha: o mais recente (por geradoEm) entre o do navegador e o do Modo B. */
export function reforcoDaIlha(n: number, p: Pick<Progresso, 'reforcos'>, locaisReforco: Record<number, ReforcoIlha>): ReforcoIlha | undefined {
  const a = p.reforcos?.[n];
  const b = locaisReforco[n];
  if (a && b) return Date.parse(b.geradoEm) > Date.parse(a.geradoEm) ? b : a;
  return a ?? b;
}

/** Acha uma lição no conteúdo oficial/gerado e, depois, no reforço da ilha. */
export function acharLicao(
  ilha: number,
  licaoId: string,
  p: Pick<Progresso, 'ilhasGeradas' | 'fontesAtualizadas' | 'reforcos'>,
  locais: Record<number, ConteudoIlha>,
  locaisReforco: Record<number, ReforcoIlha>,
): Licao | undefined {
  return (
    conteudoDaIlha(ilha, p, locais)?.licoes.find((l) => l.id === licaoId) ??
    reforcoDaIlha(ilha, p, locaisReforco)?.licoes.find((l) => l.id === licaoId)
  );
}

export function ilhasConcluidas(p: Pick<Progresso, 'avaliacoes'>): number[] {
  return [...new Set(p.avaliacoes.filter((a) => a.aprovado).map((a) => a.ilha))].sort((a, b) => a - b);
}

export function ilhaDesbloqueada(n: number, p: Pick<Progresso, 'avaliacoes'>): boolean {
  return n === 1 || ilhasConcluidas(p).includes(n - 1);
}

export function ilhaAtual(p: Pick<Progresso, 'avaliacoes'>): number {
  const feitas = ilhasConcluidas(p);
  for (let n = 1; n <= 18; n++) if (!feitas.includes(n)) return n;
  return 18;
}

export function licoesFeitas(p: Pick<Progresso, 'licoes'>, c: ConteudoIlha | undefined): number {
  if (!c) return 0;
  return c.licoes.filter((l) => p.licoes[`${c.ilha}:${l.id}`]).length;
}

export function melhorAvaliacao(p: Pick<Progresso, 'avaliacoes'>, ilha: number) {
  return p.avaliacoes.filter((a) => a.ilha === ilha).sort((a, b) => b.nota - a.nota)[0];
}

/**
 * Itens da revisão cujo exercício ainda existe. Um reforço gerado de novo troca os exercícios,
 * e os itens antigos não podem ocupar vagas da fila nem contar no aviso.
 */
export function itensRevisao(
  p: Pick<Progresso, 'revisao' | 'ilhasGeradas' | 'fontesAtualizadas' | 'reforcos'>,
  locais: Record<number, ConteudoIlha>,
  locaisReforco: Record<number, ReforcoIlha>,
): ItemRevisao[] {
  return p.revisao.filter((i) => acharLicao(i.ilha, i.licao, p, locais, locaisReforco)?.exercicios.some((e) => e.id === i.exercicio));
}

export const revisoesPendentes = (
  p: Parameters<typeof itensRevisao>[0],
  locais: Record<number, ConteudoIlha>,
  locaisReforco: Record<number, ReforcoIlha>,
  hoje = diaLocal(),
) => pendentes(itensRevisao(p, locais, locaisReforco), hoje, 50).length;

export function temporadaConcluida(t: number, p: Pick<Progresso, 'avaliacoes'>): boolean {
  const feitas = ilhasConcluidas(p);
  return grade.ilhas.filter((i) => i.temporada === t).every((i) => feitas.includes(i.numero));
}
