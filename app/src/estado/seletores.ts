import { create } from 'zustand';
import { ConteudoIlhaSchema, type ConteudoIlha } from '../schemas';
import { grade, ilhasBase } from '../conteudo/repositorio';
import { diaLocal } from '../jogo/datas';
import { pendentes } from '../jogo/revisao';
import { lerArquivoLocal, listarArquivosLocais } from './armazenamento';
import type { Progresso } from './tipos';

/** Ilhas geradas no Modo B (arquivos em meu-progresso/ilhas). Não persistido: relido ao abrir. */
export const useConteudoLocal = create<{ ilhas: Record<number, ConteudoIlha>; carregar: () => Promise<void> }>((set) => ({
  ilhas: {},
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
    set({ ilhas });
  },
}));

/** Prioridade: conteúdo da comunidade > gerado no jogo (Modo A) > gerado pelo Claude Code (Modo B). */
export function conteudoDaIlha(n: number, p: Pick<Progresso, 'ilhasGeradas'>, locais: Record<number, ConteudoIlha>): ConteudoIlha | undefined {
  return ilhasBase[n] ?? p.ilhasGeradas[n] ?? locais[n];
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

export const revisoesPendentes = (p: Pick<Progresso, 'revisao'>, hoje = diaLocal()) => pendentes(p.revisao, hoje, 50).length;

export function temporadaConcluida(t: number, p: Pick<Progresso, 'avaliacoes'>): boolean {
  const feitas = ilhasConcluidas(p);
  return grade.ilhas.filter((i) => i.temporada === t).every((i) => feitas.includes(i.numero));
}
