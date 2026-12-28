/**
 * Estado global do jogo (Zustand), salvo no IndexedDB do navegador.
 * Toda regra de negócio fica em ../jogo (funções puras e testadas);
 * aqui só orquestramos e gravamos.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Certificado, ConfirmacaoCacada, Exercicio, Fonte, RelatoCacada, ReforcoIlha, ResultadoAvaliacao } from '../schemas';
import { CONQUISTAS, novasConquistas, SEGREDOS, temScript, type Conquista, type IdSegredo } from '../jogo/conquistas';
import { aplicarConfirmacoes, encerrarComHonra, novoRelato, type DefeitoGabarito } from '../jogo/cacada';
import { xpDoChefao } from '../jogo/chefao';
import { diaLocal } from '../jogo/datas';
import { registrarTentativa } from '../jogo/dominio';
import { XP } from '../jogo/niveis';
import { ganharCongelamento, registrarEstudo, verificarOfensiva } from '../jogo/ofensiva';
import { guardarDuelo } from '../jogo/duelo';
import { xpDoRelampago } from '../jogo/relampago';
import { agendarErro, responderRevisao } from '../jogo/revisao';
import { atualizarVidas, MAX_VIDAS } from '../jogo/vidas';
import { armazenamentoLocal, salvarArquivoLocal } from './armazenamento';
import { resultadoAtual } from './resultados';
import type { MinhaLiga } from '../jogo/ligas';
import { sairDasLigas, sairDoRanking } from '../jogo/ranking';
import type { PartidaDoDia, RankingDoDia, ResultadoBugDoDia } from '../jogo/bugDoDia';
import type { CertificadoExterno, Configuracoes, EntregaPendente, GastoTokens, ItemRevisao, Perfil, Progresso, Segredos } from './tipos';

export const VERSAO_DADOS = 1;

export const configuracoesPadrao = (): Configuracoes => ({
  orcamentoPorIlha: 0,
  idiomaFontes: 'pt-BR-en',
  formatos: { video: true, texto: true, cursoComCertificado: true },
  aceitaSemCertificado: true,
  modoIA: 'depois',
  provedor: 'anthropic',
  modelo: '',
  urlOllama: 'http://localhost:11434',
  cotacaoDolar: 5.5,
  tema: 'sistema',
  sons: true,
  lembretes: { ativo: false, dias: [1, 3, 5], hora: '19:00' },
  comunidade: { usuarioGithub: '', participaRanking: false, mostrarNotas: false, publicarConquistas: false },
});

export const progressoInicial = (): Progresso => ({
  xp: [],
  vidas: { quantidade: MAX_VIDAS, dia: diaLocal(), ultimaRecargaMs: Date.now() },
  ofensiva: { atual: 0, recorde: 0, congelamentos: 0, congeladosUsados: [] },
  licoes: {},
  topicos: {},
  revisao: [],
  conquistas: {},
  minutosPorDia: {},
  avaliacoes: [],
  tentativas: [],
  entregas: {},
  certificados: [],
  certificadosExternos: [],
  gastosCursos: [],
  gastosTokens: [],
  ilhasGeradas: {},
  reforcos: {},
  fontesAtualizadas: {},
  bugDoDia: {},
  chefoes: {},
  relampago: { recorde: 0, partidas: 0 },
  cacada: { relatos: [], achados: {} },
  segredosAchados: [],
  fontesConcluidas: [],
  diario: [],
  diagnosticos: {},
});

export interface Notificacao {
  id: number;
  tipo: 'conquista' | 'nivel' | 'info' | 'erro';
  titulo: string;
  texto?: string;
  emoji?: string;
}

interface EstadoJogo {
  versao: number;
  perfil: Perfil | null;
  config: Configuracoes;
  segredos: Segredos;
  progresso: Progresso;
  notificacoes: Notificacao[];
  carregado: boolean;

  concluirOnboarding: (perfil: Perfil, config: Partial<Configuracoes>, segredos: Segredos) => void;
  atualizarPerfil: (p: Partial<Perfil>) => void;
  atualizarConfig: (c: Partial<Configuracoes>) => void;
  atualizarSegredos: (s: Partial<Segredos>) => void;

  aoAbrir: () => void;
  responderExercicio: (args: { ilha: number; licao: string; exercicio: Exercicio; acertou: boolean; tentativa: number; revisao?: ItemRevisao }) => void;
  /** `desde`: geradoEm do reforço atual; nota e 💎 de um reforço anterior não são herdados. */
  concluirLicao: (args: { ilha: number; licao: string; pontuacao: number; perfeita: boolean; minutos: number; desde?: string }) => void;
  concluirRevisao: (minutos: number) => void;
  /** Guarda o Bug do Dia (uma vez por dia) e dá XP; conta para a ofensiva. */
  registrarBugDoDia: (args: { dia: string; minutos: number } & Omit<ResultadoBugDoDia, 'em'>) => void;
  /** Resposta na batalha do chefão: conta para o domínio do tópico e para a revisão, sem gastar vidas. */
  responderChefao: (args: { ilha: number; licao: string; exercicio: Exercicio; acertou: boolean }) => void;
  /** Fim da batalha, com vitória ou derrota. Devolve o XP ganho. */
  terminarChefao: (args: { ilha: number; venceu: boolean; erros: number; minutos: number }) => number;
  /** Fim de uma partida relâmpago: guarda o recorde e devolve o XP ganho. Sem nenhum acerto, não conta como estudo. */
  terminarRelampago: (args: { pontos: number; acertos: number; duelo?: { chave: string; lances: string; venceu: boolean } }) => number;
  /** Começa a partida de hoje (ou descarta a que estava aberta, com null). */
  abrirPartidaDoDia: (p: PartidaDoDia | null) => void;
  atualizarPartidaDoDia: (mudanca: Partial<Pick<PartidaDoDia, 'achados' | 'respostas' | 'erros' | 'testes'>>) => void;
  /** Guarda o que o servidor respondeu sobre a partida daquele dia. */
  atualizarRankingDoDia: (dia: string, mudanca: Partial<RankingDoDia>, tempoMs?: number) => void;
  /** Esquece as partidas que foram apagadas do ranking. */
  esquecerRanking: () => void;
  /** Bug escondido achado: desbloqueia a conquista secreta (uma vez). */
  acharSegredo: (id: IdSegredo) => void;
  /** Lembra a ilha e o nível que o mapa já mostrou. */
  marcarMapaVisto: (visto: Partial<NonNullable<Progresso['mapaVisto']>>) => void;
  /** Caçada na Loja Bugada: guarda um relato novo e devolve o id. */
  registrarRelato: (campos: Omit<RelatoCacada, 'id' | 'criadoEm'>) => string;
  /** Apaga um relato que ainda não foi conferido. */
  removerRelato: (id: string) => void;
  /** Aplica a conferência da IA ou do Claude Code; devolve os ids dos defeitos achados agora. */
  aplicarConfirmacoesCacada: (resultados: ConfirmacaoCacada['resultados'], gabarito: DefeitoGabarito[], por: 'ia' | 'claude-code') => string[];
  /** Modo honra: marca o que o aluno diz ter achado e encerra a caçada. */
  encerrarCacadaHonra: (marcados: string[]) => void;
  registrarAvaliacao: (r: ResultadoAvaliacao) => void;
  registrarTentativaAvaliacao: (ilha: number) => void;
  salvarEntrega: (e: EntregaPendente) => void;
  adicionarCertificado: (c: Certificado) => void;
  adicionarCertificadoExterno: (c: CertificadoExterno) => void;
  removerCertificadoExterno: (id: string) => void;
  registrarGastoTokens: (g: GastoTokens) => void;
  registrarGastoCurso: (ilha: number, fonte: string, valorBRL: number) => void;
  alternarFonteConcluida: (fonteId: string) => void;
  salvarReforco: (r: ReforcoIlha) => void;
  salvarFontesAtualizadas: (ilha: number, fontes: Fonte[]) => void;
  salvarDiagnostico: (ilha: number, texto: string) => void;
  anotarDiario: (texto: string) => void;
  ganharXP: (xp: number, motivo: string) => void;
  dispensarNotificacao: (id: number) => void;
  notificar: (n: Omit<Notificacao, 'id'>) => void;
  importarProgresso: (dados: { perfil: Perfil; config: Configuracoes; progresso: Progresso }) => void;
  entrarNaLiga: (apelido: string) => void;
  /** Anota o XP que o servidor das ligas confirmou. */
  confirmarEnvioDaLiga: (codigo: string, enviado: NonNullable<MinhaLiga['enviado']>) => void;
  esquecerLiga: () => void;
  apagarTudo: () => void;
}

let contadorNotificacao = 0;

/** Aplica conquistas novas, dando congelamentos quando for o caso. */
function comConquistas(progresso: Progresso): { progresso: Progresso; novas: Conquista[] } {
  const novas = novasConquistas(progresso);
  if (!novas.length) return { progresso, novas };
  const hoje = diaLocal();
  let ofensiva = progresso.ofensiva;
  for (const c of novas) if (c.daCongelamento) ofensiva = ganharCongelamento(ofensiva);
  return {
    progresso: { ...progresso, ofensiva, conquistas: { ...progresso.conquistas, ...Object.fromEntries(novas.map((c) => [c.id, hoje])) } },
    novas,
  };
}

/** Completa dados salvos por versões antigas (sem reforcos/fontesAtualizadas) com os valores iniciais. */
export function mesclarPersistido<T extends { progresso: Progresso }>(persistido: unknown, atual: T): T {
  const p = (persistido ?? {}) as Partial<T>;
  return { ...atual, ...p, progresso: { ...progressoInicial(), ...(p.progresso ?? atual.progresso) } };
}

export const useJogo = create<EstadoJogo>()(
  persist(
    (set, get) => {
      const notificarConquistas = (novas: Conquista[]) =>
        novas.map((c) => ({ id: ++contadorNotificacao, tipo: 'conquista' as const, titulo: `${c.secreta ? 'Conquista secreta' : 'Conquista'}: ${c.titulo}`, texto: c.descricao + (c.daCongelamento ? ' Você ganhou 1 congelamento de ofensiva! 🧊' : ''), emoji: c.emoji }));

      const espelhar = () => {
        const { perfil, config, progresso } = get();
        if (!perfil) return;
        // Espelho em meu-progresso/ (só funciona com npm run dev). Sem segredos.
        void salvarArquivoLocal('progresso.json', JSON.stringify({ versao: VERSAO_DADOS, perfil, config, progresso: { ...progresso, ilhasGeradas: {}, reforcos: {} } }, null, 2));
      };

      return {
        versao: VERSAO_DADOS,
        perfil: null,
        config: configuracoesPadrao(),
        segredos: { chaves: {} },
        progresso: progressoInicial(),
        notificacoes: [],
        carregado: false,

        concluirOnboarding: (perfil, config, segredos) => {
          set((s) => ({ perfil, config: { ...s.config, ...config }, segredos: { ...s.segredos, ...segredos, chaves: { ...s.segredos.chaves, ...segredos.chaves } } }));
          espelhar();
        },
        atualizarPerfil: (p) => set((s) => ({ perfil: s.perfil ? { ...s.perfil, ...p } : s.perfil })),
        atualizarConfig: (c) => set((s) => ({ config: { ...s.config, ...c } })),
        atualizarSegredos: (sg) => set((s) => ({ segredos: { ...s.segredos, ...sg, chaves: { ...s.segredos.chaves, ...(sg.chaves ?? {}) } } })),

        aoAbrir: () => {
          const hoje = diaLocal();
          set((s) => ({
            progresso: {
              ...s.progresso,
              vidas: atualizarVidas(s.progresso.vidas, hoje, Date.now()),
              ofensiva: verificarOfensiva(s.progresso.ofensiva, hoje),
            },
          }));
        },

        responderExercicio: ({ ilha, licao, exercicio, acertou, tentativa, revisao }) => {
          const hoje = diaLocal();
          set((s) => {
            const p = s.progresso;
            const topicos = registrarTentativa(p.topicos, exercicio.topico, acertou);
            let fila = p.revisao;
            let xp = p.xp;
            let vidas = atualizarVidas(p.vidas, hoje, Date.now());
            if (revisao) {
              fila = responderRevisao(fila, revisao, acertou, hoje);
              if (acertou) {
                xp = [...xp, { data: hoje, xp: XP.revisaoAcerto, motivo: `revisao:${exercicio.tipo}` }];
                vidas = { ...vidas, quantidade: Math.min(MAX_VIDAS, vidas.quantidade + 1) };
              }
            } else if (acertou) {
              xp = [...xp, { data: hoje, xp: tentativa === 1 ? XP.acerto : XP.acertoNaSegunda, motivo: `acerto:${exercicio.tipo}` }];
            } else {
              fila = agendarErro(fila, { ilha, licao, exercicio: exercicio.id }, hoje);
              vidas = { ...vidas, quantidade: Math.max(0, vidas.quantidade - 1) };
            }
            return { progresso: { ...p, topicos, revisao: fila, xp, vidas } };
          });
        },

        concluirLicao: ({ ilha, licao, pontuacao, perfeita, minutos, desde }) => {
          const hoje = diaLocal();
          const chave = `${ilha}:${licao}`;
          set((s) => {
            const p = s.progresso;
            const anterior = p.licoes[chave];
            const valida = desde ? resultadoAtual(anterior, desde) : anterior;
            const xp = [...p.xp, { data: hoje, xp: XP.licaoConcluida, motivo: `licao:${chave}` }];
            if (perfeita) xp.push({ data: hoje, xp: XP.licaoPerfeita, motivo: `perfeita:${chave}` });
            const base: Progresso = {
              ...p,
              xp,
              licoes: {
                ...p.licoes,
                [chave]: { melhorPontuacao: Math.max(valida?.melhorPontuacao ?? 0, pontuacao), vezes: (anterior?.vezes ?? 0) + 1, ultimaEm: hoje, concluidaEm: new Date().toISOString(), perfeita: perfeita || !!valida?.perfeita },
              },
              ofensiva: registrarEstudo(p.ofensiva, hoje),
              minutosPorDia: { ...p.minutosPorDia, [hoje]: (p.minutosPorDia[hoje] ?? 0) + Math.max(1, Math.round(minutos)) },
            };
            const { progresso, novas } = comConquistas(base);
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          espelhar();
        },

        registrarBugDoDia: ({ dia, minutos, ...resultado }) => {
          // O desafio é do dia de Brasília; estudo, XP e ofensiva seguem o dia do aluno.
          const hoje = diaLocal();
          set((s) => {
            const p = s.progresso;
            if (p.bugDoDia[dia]) return {};
            const acertos = resultado.respostas.filter(Boolean).length;
            const base: Progresso = {
              ...p,
              bugDoDia: { ...p.bugDoDia, [dia]: { ...resultado, em: new Date().toISOString() } },
              partidaDoDia: undefined,
              xp: [...p.xp, { data: hoje, xp: acertos * XP.acerto + XP.bugDoDia, motivo: `bug-do-dia:${resultado.numero}` }],
              ofensiva: registrarEstudo(p.ofensiva, hoje),
              minutosPorDia: { ...p.minutosPorDia, [hoje]: (p.minutosPorDia[hoje] ?? 0) + Math.min(30, Math.max(1, Math.round(minutos))) },
            };
            const { progresso, novas } = comConquistas(base);
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
        },

        responderChefao: ({ ilha, licao, exercicio, acertou }) => {
          const hoje = diaLocal();
          set(({ progresso: p }) => ({
            progresso: {
              ...p,
              topicos: registrarTentativa(p.topicos, exercicio.topico, acertou),
              revisao: acertou ? p.revisao : agendarErro(p.revisao, { ilha, licao, exercicio: exercicio.id }, hoje),
            },
          }));
        },

        terminarChefao: ({ ilha, venceu, erros, minutos }) => {
          const hoje = diaLocal();
          const anterior = get().progresso.chefoes[ilha];
          const semErros = venceu && erros === 0;
          const xp = venceu ? xpDoChefao(anterior, semErros) : 0;
          set((s) => {
            const p = s.progresso;
            const base: Progresso = {
              ...p,
              chefoes: {
                ...p.chefoes,
                [ilha]: { tentativas: (anterior?.tentativas ?? 0) + 1, vencidoEm: anterior?.vencidoEm ?? (venceu ? hoje : undefined), semErros: semErros || anterior?.semErros },
              },
              xp: xp ? [...p.xp, { data: hoje, xp, motivo: `chefao:${ilha}` }] : p.xp,
              ofensiva: registrarEstudo(p.ofensiva, hoje),
              minutosPorDia: { ...p.minutosPorDia, [hoje]: (p.minutosPorDia[hoje] ?? 0) + Math.min(30, Math.max(1, Math.round(minutos))) },
            };
            const { progresso, novas } = comConquistas(base);
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          espelhar();
          return xp;
        },

        terminarRelampago: ({ pontos, acertos, duelo }) => {
          const hoje = diaLocal();
          if (duelo) {
            const { chave, lances, venceu } = duelo;
            set((s) => {
              const r = s.progresso.relampago;
              return { progresso: { ...s.progresso, relampago: { ...r, duelos: guardarDuelo(r.duelos, chave, lances), duelosVencidos: (r.duelosVencidos ?? 0) + Number(venceu) } } };
            });
          }
          if (!acertos) return 0;
          const xp = xpDoRelampago(acertos, get().progresso.xp.filter((e) => e.data === hoje && e.motivo === 'relampago').length);
          set((s) => {
            const p = s.progresso;
            const bateu = pontos > p.relampago.recorde;
            const base: Progresso = {
              ...p,
              relampago: { ...p.relampago, recorde: bateu ? pontos : p.relampago.recorde, em: bateu ? hoje : p.relampago.em, partidas: p.relampago.partidas + 1 },
              xp: xp ? [...p.xp, { data: hoje, xp, motivo: 'relampago' }] : p.xp,
              ofensiva: registrarEstudo(p.ofensiva, hoje),
              minutosPorDia: { ...p.minutosPorDia, [hoje]: (p.minutosPorDia[hoje] ?? 0) + 1 },
            };
            const { progresso, novas } = comConquistas(base);
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          espelhar();
          return xp;
        },

        abrirPartidaDoDia: (partida) =>
          set((s) => ({ progresso: { ...s.progresso, partidaDoDia: partida ?? undefined, apelidoRanking: partida?.ranking?.apelido ?? s.progresso.apelidoRanking } })),
        atualizarPartidaDoDia: (mudanca) => set((s) => (s.progresso.partidaDoDia ? { progresso: { ...s.progresso, partidaDoDia: { ...s.progresso.partidaDoDia, ...mudanca } } } : {})),
        atualizarRankingDoDia: (dia, mudanca, tempoMs) =>
          set((s) => {
            const r = s.progresso.bugDoDia[dia];
            if (!r?.ranking) return {};
            return { progresso: { ...s.progresso, bugDoDia: { ...s.progresso.bugDoDia, [dia]: { ...r, tempoMs: tempoMs ?? r.tempoMs, ranking: { ...r.ranking, ...mudanca } } } } };
          }),
        esquecerRanking: () =>
          set((s) => ({ progresso: { ...s.progresso, apelidoRanking: undefined, bugDoDia: Object.fromEntries(Object.entries(s.progresso.bugDoDia).map(([dia, r]) => [dia, { ...r, ranking: undefined }])) } })),

        entrarNaLiga: (apelido) => set((s) => ({ progresso: { ...s.progresso, apelidoRanking: apelido, liga: { codigo: crypto.randomUUID(), apelido } } })),
        confirmarEnvioDaLiga: (codigo, enviado) => set((s) => (s.progresso.liga?.codigo === codigo ? { progresso: { ...s.progresso, liga: { ...s.progresso.liga, enviado } } } : {})),
        esquecerLiga: () => set((s) => ({ progresso: { ...s.progresso, liga: undefined } })),

        concluirRevisao: (minutos) => {
          const hoje = diaLocal();
          set((s) => {
            const base: Progresso = {
              ...s.progresso,
              ofensiva: registrarEstudo(s.progresso.ofensiva, hoje),
              minutosPorDia: { ...s.progresso.minutosPorDia, [hoje]: (s.progresso.minutosPorDia[hoje] ?? 0) + Math.max(1, Math.round(minutos)) },
            };
            const { progresso, novas } = comConquistas(base);
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          espelhar();
        },

        acharSegredo: (id) => {
          if (!SEGREDOS.includes(id)) return;
          set((s) => {
            if (s.progresso.segredosAchados.includes(id)) return {};
            const { progresso, novas } = comConquistas({ ...s.progresso, segredosAchados: [...s.progresso.segredosAchados, id] });
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
        },

        marcarMapaVisto: (visto) => set((s) => ({ progresso: { ...s.progresso, mapaVisto: { ...s.progresso.mapaVisto, ...visto } } })),

        registrarRelato: (campos) => {
          if (temScript(Object.values(campos).join(' '))) get().acharSegredo('segredo-xss');
          const id = crypto.randomUUID();
          set((s) => ({ progresso: { ...s.progresso, cacada: { ...s.progresso.cacada, relatos: [...s.progresso.cacada.relatos, novoRelato(campos, id, new Date().toISOString())] } } }));
          espelhar();
          return id;
        },

        removerRelato: (id) =>
          set((s) => ({ progresso: { ...s.progresso, cacada: { ...s.progresso.cacada, relatos: s.progresso.cacada.relatos.filter((r) => r.id !== id || r.situacao !== 'pendente') } } })),

        aplicarConfirmacoesCacada: (resultados, gabarito, por) => {
          const hoje = diaLocal();
          let achadosAgora: string[] = [];
          set((s) => {
            const p = s.progresso;
            const { cacada, novos } = aplicarConfirmacoes(p.cacada, resultados, gabarito, por, new Date().toISOString());
            achadosAgora = novos;
            const xp = [...p.xp, ...novos.map((id) => ({ data: hoje, xp: XP.bugAchado, motivo: `cacada:${id}` }))];
            const { progresso, novas } = comConquistas({ ...p, cacada, xp });
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          espelhar();
          return achadosAgora;
        },

        encerrarCacadaHonra: (marcados) => {
          const hoje = diaLocal();
          set((s) => {
            const p = s.progresso;
            if (p.cacada.encerradaEm) return {};
            const cacada = encerrarComHonra(p.cacada, marcados, new Date().toISOString());
            const novos = Object.keys(cacada.achados).filter((id) => !p.cacada.achados[id]);
            const xp = [...p.xp, ...novos.map((id) => ({ data: hoje, xp: XP.bugAchado, motivo: `cacada-honra:${id}` }))];
            const { progresso, novas } = comConquistas({ ...p, cacada, xp });
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          espelhar();
        },

        registrarAvaliacao: (r) => {
          const hoje = diaLocal();
          set((s) => {
            const p = s.progresso;
            const xp = r.aprovado ? [...p.xp, { data: hoje, xp: XP.avaliacaoBase + Math.round(r.nota * XP.avaliacaoPorPonto), motivo: `avaliacao:${r.ilha}` }] : p.xp;
            const base: Progresso = { ...p, xp, avaliacoes: [...p.avaliacoes, r], diagnosticos: r.diagnostico ? { ...p.diagnosticos, [r.ilha]: r.diagnostico } : p.diagnosticos };
            const { progresso, novas } = comConquistas(base);
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          const ilha = String(r.ilha).padStart(2, '0');
          void salvarArquivoLocal(`avaliacoes/ilha-${ilha}-tentativa-${r.tentativa}.json`, JSON.stringify(r, null, 2));
          espelhar();
        },
        registrarTentativaAvaliacao: (ilha) => set((s) => ({ progresso: { ...s.progresso, tentativas: [...s.progresso.tentativas, { ilha, data: new Date().toISOString() }] } })),
        salvarEntrega: (e) => set((s) => ({ progresso: { ...s.progresso, entregas: { ...s.progresso.entregas, [e.ilha]: e } } })),

        adicionarCertificado: (c) => {
          set((s) => {
            if (s.progresso.certificados.some((x) => x.tipo === c.tipo && x.referencia === c.referencia)) return s;
            const { progresso, novas } = comConquistas({ ...s.progresso, certificados: [...s.progresso.certificados, c] });
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
          espelhar();
        },
        adicionarCertificadoExterno: (c) => set((s) => ({ progresso: { ...s.progresso, certificadosExternos: [...s.progresso.certificadosExternos, c] } })),
        removerCertificadoExterno: (id) => set((s) => ({ progresso: { ...s.progresso, certificadosExternos: s.progresso.certificadosExternos.filter((c) => c.id !== id) } })),
        registrarGastoTokens: (g) => set((s) => ({ progresso: { ...s.progresso, gastosTokens: [...s.progresso.gastosTokens, g] } })),
        registrarGastoCurso: (ilha, fonte, valorBRL) =>
          set((s) => ({ progresso: { ...s.progresso, gastosCursos: [...s.progresso.gastosCursos.filter((g) => !(g.ilha === ilha && g.fonte === fonte)), ...(valorBRL > 0 ? [{ ilha, fonte, valorBRL, data: diaLocal() }] : [])] } })),
        alternarFonteConcluida: (id) =>
          set((s) => {
            const lista = s.progresso.fontesConcluidas;
            return { progresso: { ...s.progresso, fontesConcluidas: lista.includes(id) ? lista.filter((f) => f !== id) : [...lista, id] } };
          }),
        salvarReforco: (r) => {
          // Erros de exercícios que o reforço novo não tem mais saem da revisão (não dá para abri-los).
          const existentes = new Set(r.licoes.flatMap((l) => l.exercicios.map((e) => `${l.id}:${e.id}`)));
          set((s) => ({
            progresso: {
              ...s.progresso,
              reforcos: { ...s.progresso.reforcos, [r.ilha]: r },
              revisao: s.progresso.revisao.filter((i) => i.ilha !== r.ilha || !i.licao.startsWith('reforco-') || existentes.has(`${i.licao}:${i.exercicio}`)),
            },
          }));
          void salvarArquivoLocal(`ilhas/ilha-${String(r.ilha).padStart(2, '0')}/reforco.json`, JSON.stringify(r, null, 2));
        },
        salvarFontesAtualizadas: (ilha, fontes) =>
          set((s) => ({ progresso: { ...s.progresso, fontesAtualizadas: { ...s.progresso.fontesAtualizadas, [ilha]: { fontes, atualizadoEm: new Date().toISOString() } } } })),
        salvarDiagnostico: (ilha, texto) => set((s) => ({ progresso: { ...s.progresso, diagnosticos: { ...s.progresso.diagnosticos, [ilha]: texto } } })),
        anotarDiario: (texto) => {
          if (temScript(texto)) get().acharSegredo('segredo-xss');
          set((s) => {
            const { progresso, novas } = comConquistas({ ...s.progresso, diario: [...s.progresso.diario, { data: diaLocal(), texto }] });
            return { progresso, notificacoes: [...s.notificacoes, ...notificarConquistas(novas)] };
          });
        },
        ganharXP: (xp, motivo) => set((s) => ({ progresso: { ...s.progresso, xp: [...s.progresso.xp, { data: diaLocal(), xp, motivo }] } })),
        dispensarNotificacao: (id) => set((s) => ({ notificacoes: s.notificacoes.filter((n) => n.id !== id) })),
        notificar: (n) => set((s) => ({ notificacoes: [...s.notificacoes, { ...n, id: ++contadorNotificacao }] })),
        importarProgresso: ({ perfil, config, progresso }) => set({ perfil, config: { ...configuracoesPadrao(), ...config }, progresso: { ...progressoInicial(), ...progresso } }),
        apagarTudo: () => {
          // Quem apaga tudo também sai do ranking e das ligas (se o servidor responder).
          const liga = get().progresso.liga;
          if (liga) void sairDasLigas(liga.codigo).catch(() => {});
          const codigos = Object.values(get().progresso.bugDoDia).flatMap((r) => (r.ranking ? [r.ranking.codigo] : []));
          if (codigos.length) void sairDoRanking(codigos).catch(() => {});
          set({ perfil: null, config: configuracoesPadrao(), segredos: { chaves: {} }, progresso: progressoInicial(), notificacoes: [] });
        },
      };
    },
    {
      name: 'bugquest-ia',
      version: VERSAO_DADOS,
      storage: createJSONStorage(() => armazenamentoLocal),
      merge: (persistido, atual) => mesclarPersistido(persistido, atual),
      partialize: (s) => ({ versao: s.versao, perfil: s.perfil, config: s.config, segredos: s.segredos, progresso: s.progresso }),
      onRehydrateStorage: () => () => useJogo.setState({ carregado: true }),
    },
  ),
);

export const xpTotal = (p: Progresso) => p.xp.reduce((s, e) => s + e.xp, 0);
export { CONQUISTAS };

/** Exportação de backup SEM segredos (chaves e tokens nunca saem). */
export function exportarProgresso() {
  const { perfil, config, progresso } = useJogo.getState();
  return JSON.stringify({ app: 'bugquest-ia', versao: VERSAO_DADOS, exportadoEm: new Date().toISOString(), perfil, config, progresso }, null, 2);
}
