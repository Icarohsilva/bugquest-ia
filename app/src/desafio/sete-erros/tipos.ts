import type { IdTela } from '../../jogo/agenda';

/** Um pedaço da tela que dá para tocar. O `tipo` diz como ele é desenhado e lido. */
export interface Parte {
  id: string;
  /** Como a pessoa chamaria este pedaço ("Preço", "Data"). */
  nome: string;
  tipo: 'titulo' | 'texto' | 'forte' | 'icone' | 'selo' | 'botao' | 'opcao' | 'caixa' | 'campo' | 'linha' | 'barra' | 'estrelas';
  /** O texto escrito. Em `icone`, o emoji. */
  texto?: string;
  /** `linha` e `campo`: o valor ao lado. `icone`: o nome do desenho, para leitor de tela. */
  valor?: string;
  /** `barra`: porcentagem. `estrelas`: de 0 a 5. */
  n?: number;
  /** `opcao`: escolhida. `caixa`: marcada. `botao`: false deixa desligado. */
  ligado?: boolean;
  /** Botão ou linha de destaque. */
  destaque?: boolean;
}

export type Mudanca =
  | { mudar: Record<string, Partial<Omit<Parte, 'id' | 'tipo' | 'nome'>>> }
  /** Dois pedaços trocam de lugar. */
  | { trocar: [string, string] }
  /** Um pedaço que não existe no combinado aparece depois de outro. */
  | { incluir: Parte; depoisDe: string };

export interface TelaDosErros {
  id: IdTela;
  titulo: string;
  emoji: string;
  /** O combinado, fileira por fileira. */
  fileiras: Parte[][];
  /** Sempre 14; a posição na lista é o número usado pela agenda. Não mude a ordem. */
  diferencas: Mudanca[];
}
