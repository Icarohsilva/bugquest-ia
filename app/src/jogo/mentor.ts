/**
 * Mentor BugQuest: cálculos de ritmo, plano semanal e retrospectiva.
 * Tudo é calculado localmente, a partir do progresso salvo na máquina do aluno.
 */
import type { Grade } from '../schemas';
import type { Perfil, Progresso } from '../estado/tipos';
import { deDia, diaLocal, diasEntre, semanaISO, somarDias } from './datas';

export interface SituacaoTrilha {
  ilhasConcluidas: number[];
  ilhaAtual: number;
  /** Fração (0–1) das lições da ilha atual já concluídas. */
  fracaoIlhaAtual: number;
}

export function horasRestantes(grade: Grade, s: SituacaoTrilha): number {
  return grade.ilhas
    .filter((i) => !s.ilhasConcluidas.includes(i.numero))
    .reduce((soma, i) => soma + (i.numero === s.ilhaAtual ? i.cargaHoras * (1 - s.fracaoIlhaAtual) : i.cargaHoras), 0);
}

export function previsaoTermino(grade: Grade, s: SituacaoTrilha, horasPorSemana: number, hoje: string): string {
  const semanas = horasRestantes(grade, s) / Math.max(1, horasPorSemana);
  return somarDias(hoje, Math.ceil(semanas * 7));
}

/**
 * Diferença em semanas entre onde o aluno está e onde o ritmo sugerido
 * (12 meses) diria que ele estaria. Positivo = à frente.
 */
export function semanasDeDiferenca(grade: Grade, s: SituacaoTrilha, perfil: Pick<Perfil, 'criadoEm' | 'horasPorSemana' | 'dataMeta'>, hoje: string): number {
  const total = grade.ilhas.reduce((soma, i) => soma + i.cargaHoras, 0);
  const feitas = total - horasRestantes(grade, s);
  const inicio = perfil.criadoEm.slice(0, 10);
  const fim = perfil.dataMeta ?? somarDias(inicio, 365);
  const duracao = Math.max(7, diasEntre(inicio, fim));
  const decorrido = Math.max(0, diasEntre(inicio, hoje));
  const esperado = Math.min(total, (decorrido / duracao) * total);
  const horasPorSemanaPlano = (total / duracao) * 7;
  return Math.round(((feitas - esperado) / Math.max(1, horasPorSemanaPlano)) * 10) / 10;
}

export interface Aviso {
  tipo: 'ritmo' | 'pausa' | 'revisao' | 'meta' | 'parabens';
  texto: string;
  acao?: 'licao' | 'revisao' | 'reaquecimento' | 'avaliacao';
}

export function diasSemEstudar(p: Pick<Progresso, 'ofensiva' | 'minutosPorDia'>, hoje: string): number | null {
  const dias = Object.keys(p.minutosPorDia).sort();
  const ultimo = dias.at(-1) ?? p.ofensiva.ultimoDia;
  return ultimo ? diasEntre(ultimo, hoje) : null;
}

export function gerarAvisos(args: {
  grade: Grade;
  situacao: SituacaoTrilha;
  perfil: Perfil;
  progresso: Progresso;
  hoje: string;
  revisoesPendentes: number;
  licoesRestantesIlha: number;
}): Aviso[] {
  const { grade, situacao, perfil, progresso, hoje } = args;
  const avisos: Aviso[] = [];
  const parado = diasSemEstudar(progresso, hoje);
  if (parado !== null && parado >= 14) {
    avisos.push({ tipo: 'pausa', texto: `Faz ${parado} dias desde o último estudo. Bora fazer uma lição de reaquecimento? Ela revisa o essencial antes de continuar.`, acao: 'reaquecimento' });
  } else if (parado !== null && parado >= 3) {
    avisos.push({ tipo: 'pausa', texto: `Faz ${parado} dias que você não estuda. Que tal uma lição de 5 minutos agora?`, acao: 'licao' });
  }
  const dif = semanasDeDiferenca(grade, situacao, perfil, hoje);
  if (dif >= 1) avisos.push({ tipo: 'ritmo', texto: `Você está ${formatarSemanas(dif)} à frente do plano. Mandou bem!` });
  else if (dif <= -2) avisos.push({ tipo: 'ritmo', texto: `Você está ${formatarSemanas(-dif)} atrás do plano. Sem culpa: dá para ajustar as horas por semana ou a data-meta.` });
  const fim = previsaoTermino(grade, situacao, perfil.horasPorSemana, hoje);
  const mes = deDia(fim).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  if (perfil.dataMeta && fim > perfil.dataMeta) {
    avisos.push({ tipo: 'meta', texto: `Nesse ritmo você termina a trilha em ${mes}, depois da sua data-meta. Que tal aumentar um pouco as horas por semana?` });
  } else {
    avisos.push({ tipo: 'meta', texto: `Nesse ritmo você termina a trilha em ${mes}.` });
  }
  if (args.revisoesPendentes > 0) {
    avisos.push({ tipo: 'revisao', texto: `${args.revisoesPendentes} exercício(s) esperando revisão. Revisar também recupera vidas!`, acao: 'revisao' });
  }
  if (args.licoesRestantesIlha === 0 && !situacao.ilhasConcluidas.includes(situacao.ilhaAtual)) {
    avisos.push({ tipo: 'parabens', texto: 'Todas as lições desta ilha estão feitas. A avaliação prática está liberada!', acao: 'avaliacao' });
  }
  return avisos;
}

function formatarSemanas(n: number): string {
  const r = Math.round(n);
  return r === 1 ? '1 semana' : `${r} semanas`;
}

export interface ItemPlano {
  tipo: 'revisao' | 'licao' | 'fonte' | 'avaliacao' | 'diario';
  titulo: string;
  minutos: number;
}

/** Plano semanal: revisões primeiro, depois lições, fontes externas e avaliação. */
export function planoDaSemana(args: {
  horasPorSemana: number;
  revisoesPendentes: number;
  licoesRestantes: { titulo: string; duracaoMin: number }[];
  fontes: { titulo: string; duracao: string }[];
  avaliacaoLiberada: boolean;
}): ItemPlano[] {
  let minutos = args.horasPorSemana * 60;
  const plano: ItemPlano[] = [];
  if (args.revisoesPendentes > 0) {
    plano.push({ tipo: 'revisao', titulo: `Revisar ${args.revisoesPendentes} erro(s) antigos`, minutos: 10 });
    minutos -= 10;
  }
  const orcLicoes = minutos * 0.5;
  let usado = 0;
  for (const l of args.licoesRestantes) {
    if (usado + l.duracaoMin > orcLicoes && plano.some((p) => p.tipo === 'licao')) break;
    plano.push({ tipo: 'licao', titulo: l.titulo, minutos: l.duracaoMin });
    usado += l.duracaoMin;
  }
  minutos -= usado;
  if (args.avaliacaoLiberada) {
    plano.push({ tipo: 'avaliacao', titulo: 'Avaliação prática da ilha', minutos: Math.min(180, Math.max(60, Math.round(minutos * 0.6))) });
    minutos -= Math.min(180, Math.max(60, Math.round(minutos * 0.6)));
  }
  for (const f of args.fontes.slice(0, 2)) {
    if (minutos < 20) break;
    const m = Math.min(90, Math.round(minutos / 2));
    plano.push({ tipo: 'fonte', titulo: `${f.titulo} (${f.duracao})`, minutos: m });
    minutos -= m;
  }
  plano.push({ tipo: 'diario', titulo: 'Anotar 3 aprendizados no diário', minutos: 5 });
  return plano;
}

export interface Retrospectiva {
  periodo: string;
  xp: number;
  minutos: number;
  licoes: number;
  gastosCursosBRL: number;
  gastosTokensUSD: number;
}

export function retrospectiva(p: Progresso, tipo: 'semana' | 'mes', ref: Date = new Date()): Retrospectiva {
  const pertence = (dia: string) => (tipo === 'semana' ? semanaISO(deDia(dia)) === semanaISO(ref) : dia.slice(0, 7) === diaLocal(ref).slice(0, 7));
  return {
    periodo: tipo === 'semana' ? semanaISO(ref) : diaLocal(ref).slice(0, 7),
    xp: p.xp.filter((e) => pertence(e.data)).reduce((s, e) => s + e.xp, 0),
    minutos: Object.entries(p.minutosPorDia).filter(([d]) => pertence(d)).reduce((s, [, m]) => s + m, 0),
    licoes: Object.values(p.licoes).filter((l) => pertence(l.ultimaEm)).length,
    gastosCursosBRL: p.gastosCursos.filter((g) => pertence(g.data)).reduce((s, g) => s + g.valorBRL, 0),
    gastosTokensUSD: p.gastosTokens.filter((g) => pertence(g.data.slice(0, 10))).reduce((s, g) => s + g.custoUSD, 0),
  };
}

/** Liga semanal offline: você contra você da semana passada. */
export function ligaSemanal(p: Progresso, ref: Date = new Date()) {
  const semanaAtual = semanaISO(ref);
  const passada = new Date(ref);
  passada.setDate(passada.getDate() - 7);
  const semanaPassada = semanaISO(passada);
  const xpDe = (s: string) => p.xp.filter((e) => semanaISO(deDia(e.data)) === s).reduce((t, e) => t + e.xp, 0);
  const atual = xpDe(semanaAtual);
  const anterior = xpDe(semanaPassada);
  const liga = atual >= 1500 ? 'Diamante' : atual >= 800 ? 'Ouro' : atual >= 300 ? 'Prata' : 'Bronze';
  return { atual, anterior, liga, venceu: atual > anterior };
}
