import type { MinhaLiga } from '../jogo/ligas';
import type { Certificado, ConteudoIlha, Fonte, ReforcoIlha, ResultadoAvaliacao } from '../schemas';
import type { PartidaDoDia, ResultadoBugDoDia } from '../jogo/bugDoDia';
import type { ResultadoChefao } from '../jogo/chefao';
import type { RecordeRelampago } from '../jogo/relampago';
import type { RelatoCacada } from '../schemas';

export type NivelDeclarado = 'iniciante' | 'intermediario' | 'avancado';
export type ModoIA = 'chave-propria' | 'claude-code' | 'depois';
export type IdProvedor = 'anthropic' | 'openai' | 'gemini' | 'ollama';
export type Tema = 'sistema' | 'claro' | 'escuro';

export interface Perfil {
  id: string;
  nome: string;
  apelido: string;
  nivelDeclarado: NivelDeclarado;
  nivelamento?: { acertos: number; total: number; data: string };
  horasPorSemana: number;
  dataMeta?: string;
  objetivo: string;
  criadoEm: string;
}

export interface Configuracoes {
  /** O aluno pausou as animações do mapa. */
  mapaParado?: boolean;
  /** O aluno já respondeu ao convite para instalar o jogo na tela inicial. */
  instalarDispensado?: boolean;
  orcamentoPorIlha: number;
  idiomaFontes: 'pt-BR' | 'pt-BR-en';
  formatos: { video: boolean; texto: boolean; cursoComCertificado: boolean };
  aceitaSemCertificado: boolean;
  modoIA: ModoIA;
  provedor: IdProvedor;
  modelo: string;
  urlOllama: string;
  cotacaoDolar: number;
  tema: Tema;
  sons: boolean;
  lembretes: { ativo: boolean; dias: number[]; hora: string };
  comunidade: { usuarioGithub: string; participaRanking: boolean; mostrarNotas: boolean; publicarConquistas: boolean };
}

/** Segredos ficam separados e NUNCA entram em exportações nem sincronizações. */
export interface Segredos {
  chaves: Partial<Record<IdProvedor, string>>;
  tokenGithub?: string;
}

export interface EventoXP {
  data: string; // AAAA-MM-DD
  xp: number;
  motivo: string;
}

export interface ItemRevisao {
  ilha: number;
  licao: string;
  exercicio: string;
  caixa: number;
  proximaEm: string;
}

export interface ResultadoLicao {
  melhorPontuacao: number; // 0..1
  vezes: number;
  ultimaEm: string; // dia (AAAA-MM-DD)
  concluidaEm?: string; // data e hora (ISO 8601); falta em dados antigos
  perfeita: boolean;
}

export interface GastoCurso {
  ilha: number;
  fonte: string;
  valorBRL: number;
  data: string;
}

export interface GastoTokens {
  data: string;
  operacao: string;
  provedor: IdProvedor;
  modelo: string;
  tokensEntrada: number;
  tokensSaida: number;
  custoUSD: number;
}

export interface TentativaAvaliacao {
  ilha: number;
  data: string;
}

export interface EntregaPendente {
  ilha: number;
  texto: string;
  arquivos: { nome: string; conteudo: string }[];
  link: string;
  respostasDecisao: string[];
  hashEntrega: string;
  criadaEm: string;
}

export interface CertificadoExterno {
  id: string;
  titulo: string;
  plataforma: string;
  data: string;
  link?: string;
  arquivo?: { nome: string; dataUrl: string };
}

export interface Progresso {
  xp: EventoXP[];
  vidas: { quantidade: number; dia: string; ultimaRecargaMs: number };
  ofensiva: { atual: number; recorde: number; ultimoDia?: string; congelamentos: number; congeladosUsados: string[] };
  licoes: Record<string, ResultadoLicao>; // chave: "ilha:licao"
  topicos: Record<string, { tentativas: number[] }>; // 1 = acerto, 0 = erro (últimas 20)
  revisao: ItemRevisao[];
  conquistas: Record<string, string>; // id -> data
  minutosPorDia: Record<string, number>;
  avaliacoes: ResultadoAvaliacao[];
  tentativas: TentativaAvaliacao[];
  entregas: Record<number, EntregaPendente>;
  certificados: Certificado[];
  certificadosExternos: CertificadoExterno[];
  gastosCursos: GastoCurso[];
  gastosTokens: GastoTokens[];
  /** Legado, só leitura: o jogo não gera mais ilhas, mas mostra as que já foram salvas. */
  ilhasGeradas: Record<number, ConteudoIlha>;
  reforcos: Record<number, ReforcoIlha>;
  fontesAtualizadas: Record<number, { fontes: Fonte[]; atualizadoEm: string }>;
  /** Bug do Dia já jogados (chave: AAAA-MM-DD). Fica fora de lições feitas, desbloqueio e certificado. */
  bugDoDia: Record<string, ResultadoBugDoDia>;
  /** Bug do Dia começado e ainda não terminado. */
  partidaDoDia?: PartidaDoDia;
  /** Último apelido usado no ranking do Bug do Dia. */
  apelidoRanking?: string;
  /** Só existe para quem escolheu participar das ligas da semana. */
  liga?: MinhaLiga;
  /** Chefões enfrentados (chave: número da ilha). Fica fora de lições feitas, desbloqueio e certificado. */
  chefoes: Record<number, ResultadoChefao>;
  /** Modo relâmpago: recorde e partidas terminadas. */
  relampago: RecordeRelampago;
  /** Caçada na Loja Bugada: relatos do aluno e defeitos já confirmados (sem nada do gabarito além do id). */
  cacada: EstadoCacada;
  /** Bugs escondidos no próprio jogo que o aluno já achou (ids de SEGREDOS). */
  segredosAchados: string[];
  /** O que o aluno já viu no mapa, para o barco navegar e a evolução do Bugo aparecer uma vez só. */
  mapaVisto?: { ilha?: number; nivel?: number };
  fontesConcluidas: string[];
  diario: { data: string; texto: string }[];
  diagnosticos: Record<number, string>;
}

export type SituacaoRelato = 'pendente' | 'confirmado' | 'nao-confirmado' | 'repetido';
export type ConferidoPor = 'ia' | 'claude-code' | 'honra';

export interface RelatoCacadaSalvo extends RelatoCacada {
  situacao: SituacaoRelato;
  /** id do defeito confirmado (só quando situacao é confirmado ou repetido) */
  defeito?: string;
  comentario?: string;
  conferidoEm?: string;
}

export interface EstadoCacada {
  relatos: RelatoCacadaSalvo[];
  /** id do defeito -> quando e como foi confirmado */
  achados: Record<string, { relato?: string; em: string; por: ConferidoPor }>;
  /** Quando o aluno abriu o gabarito (modo honra). Depois disso a caçada fica encerrada. */
  encerradaEm?: string;
}
