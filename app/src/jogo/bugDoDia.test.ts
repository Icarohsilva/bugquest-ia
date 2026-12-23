import { describe, expect, it } from 'vitest';
import { ilhasBase } from '../conteudo/repositorio';
import { mesclarPersistido, progressoInicial, useJogo } from '../estado/loja';
import { licoesFeitas } from '../estado/seletores';
import { achouOBug, desafiosDoDia, formatarContagem, formatarTempo, gradeEmojis, sequenciaBugDoDia, tempoDaPartida, textoParaCompartilhar, TOTAL_BUG_DO_DIA, type PartidaDoDia, type ResultadoBugDoDia } from './bugDoDia';
import { diaLocal } from './datas';

describe('Bug do Dia', () => {
  it('sorteia os mesmos desafios para todo mundo no mesmo dia', () => {
    const a = desafiosDoDia('2026-12-25', ilhasBase).map((d) => d.exercicio.id);
    const b = desafiosDoDia('2026-12-25', ilhasBase).map((d) => d.exercicio.id);
    expect(a).toEqual(b);
    expect(desafiosDoDia('2026-12-26', ilhasBase).map((d) => d.exercicio.id)).not.toEqual(a);
  });

  it('tem 5 desafios da Temporada 1, de lições diferentes, terminando com um "Ache o bug"', () => {
    for (const dia of ['2026-12-22', '2027-03-15', '2027-08-09', '2028-02-29']) {
      const d = desafiosDoDia(dia, ilhasBase);
      expect(d).toHaveLength(TOTAL_BUG_DO_DIA);
      expect(d.at(-1)?.exercicio.tipo).toBe('ache-o-bug');
      expect(d.every((x) => x.ilha >= 1 && x.ilha <= 5)).toBe(true);
      expect(d.some((x) => x.exercicio.tipo === 'melhore-o-prompt')).toBe(false);
      expect(new Set(d.map((x) => `${x.ilha}:${x.licao}`)).size).toBe(TOTAL_BUG_DO_DIA);
    }
  });

  it('monta a grade e o texto para compartilhar sem dados pessoais', () => {
    expect(gradeEmojis([true, false, true])).toBe('🟩🟥🟩');
    const t = textoParaCompartilhar({ numero: 7, respostas: [true, true, false, true, true] }, 'https://exemplo.dev/jogar/');
    expect(t).toContain('Bug do Dia #7 · 4/5 · achei o bug');
    expect(t).toContain('🟩🟩🟥🟩🟩');
    expect(t).toContain('https://exemplo.dev/jogar/');
    expect(textoParaCompartilhar({ numero: 7, respostas: [true, true, true, true, false] }, 'x')).toContain('o bug escapou');
  });

  it('conta dias seguidos jogando', () => {
    const r = (numero: number): ResultadoBugDoDia => ({ numero, respostas: [true], em: '' });
    const registro = { '2027-01-01': r(11), '2027-01-02': r(12), '2027-01-03': r(13), '2026-12-30': r(9) };
    expect(sequenciaBugDoDia(registro, '2027-01-03')).toBe(3);
    expect(sequenciaBugDoDia(registro, '2027-01-04')).toBe(3); // ainda dá para jogar hoje
    expect(sequenciaBugDoDia(registro, '2027-01-05')).toBe(0);
  });

  it('mostra tempo e posição no texto do "Ache os bugs", sem dizer o que são os bugs', () => {
    const r = { numero: 9, formato: 'ache-os-bugs' as const, respostas: [true, true, true], tempoMs: 102_400 };
    expect(textoParaCompartilhar(r, 'x').split('\n')[0]).toBe('Bug do Dia #9 · 3/3 em 1:42');
    const ranking = { codigo: 'segredo', apelido: 'ana', estado: 'dentro' as const, posicao: 12, jogadores: 87 };
    const t = textoParaCompartilhar({ ...r, ranking }, 'x');
    expect(t).toContain('3/3 em 1:42 · 12º no ranking');
    expect(t).toContain('Você acha os 3 bugs?');
    expect(t).not.toContain('segredo');
    expect(textoParaCompartilhar({ ...r, ranking: { ...ranking, estado: 'fora' } }, 'x')).not.toContain('ranking');
  });

  it('convida para os 7 erros sem contar quais são', () => {
    const t = textoParaCompartilhar({ numero: 5, formato: 'sete-erros', respostas: Array(7).fill(true), tempoMs: 60_000 }, 'x');
    expect(t).toContain('7/7 em 1:00');
    expect(t).toContain('🟩🟩🟩🟩🟩🟩🟩');
    expect(t).toContain('Você acha os 7 erros? x');
    expect(t).not.toContain('achei o bug');
  });

  it('convida para escrever o teste', () => {
    const t = textoParaCompartilhar({ numero: 4, formato: 'escreva-o-teste', respostas: [true], tempoMs: 95_000 }, 'x');
    expect(t).toContain('Bug do Dia #4 · 1/1 em 1:35');
    expect(t).toContain('Seu teste pega o bug? x');
  });

  it('soma 10 segundos por erro ao tempo', () => {
    expect(tempoDaPartida({ inicioMs: 1000, erros: 2 }, 61_000)).toBe(80_000);
    expect(formatarTempo(80_000)).toBe('1:20');
    expect(formatarTempo(605_000)).toBe('10:05');
  });

  it('sabe se a pessoa achou o bug em cada formato', () => {
    expect(achouOBug({ respostas: [true, false] })).toBe(false);
    expect(achouOBug({ formato: 'ache-os-bugs', respostas: [true, false, false] })).toBe(true);
    expect(achouOBug({ formato: 'ache-os-bugs', respostas: [false, false, false] })).toBe(false);
  });

  it('conta o tempo até o próximo bug', () => {
    expect(formatarContagem(3_723_000)).toBe('01:02:03');
  });

  it('guarda o resultado uma vez por dia, dá XP e conta para a ofensiva, sem virar lição feita', () => {
    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    const registrar = useJogo.getState().registrarBugDoDia;
    registrar({ dia: '2027-01-05', numero: 15, respostas: [true, true, false, true, true], minutos: 2 });
    registrar({ dia: '2027-01-05', numero: 15, respostas: [false, false, false, false, false], minutos: 2 });
    const p = useJogo.getState().progresso;
    expect(p.bugDoDia['2027-01-05'].respostas).toEqual([true, true, false, true, true]);
    expect(p.xp.filter((e) => e.motivo.startsWith('bug-do-dia'))).toEqual([{ data: diaLocal(), xp: 55, motivo: 'bug-do-dia:15' }]);
    expect(p.ofensiva.ultimoDia).toBe(diaLocal());
    expect(p.conquistas['bug-do-dia']).toBeDefined();
    expect(Object.keys(p.licoes)).toHaveLength(0);
    expect(licoesFeitas(p, ilhasBase[1])).toBe(0);
  });

  it('guarda a partida em andamento e a fecha ao registrar o resultado', () => {
    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    const partida: PartidaDoDia = { dia: '2027-01-06', formato: 'ache-os-bugs', inicioMs: 1, achados: [], respostas: [], erros: 0, ranking: { codigo: 'c1', apelido: 'ana_qa' } };
    const j = useJogo.getState();
    j.abrirPartidaDoDia(partida);
    j.atualizarPartidaDoDia({ achados: [4], erros: 1 });
    expect(useJogo.getState().progresso.partidaDoDia).toMatchObject({ achados: [4], erros: 1, ranking: { codigo: 'c1' } });
    expect(useJogo.getState().progresso.apelidoRanking).toBe('ana_qa');
    j.registrarBugDoDia({ dia: '2027-01-06', numero: 16, formato: 'ache-os-bugs', respostas: [true, false, false], tempoMs: 9, erros: 1, ranking: { codigo: 'c1', apelido: 'ana_qa', estado: 'enviando' }, minutos: 1 });
    expect(useJogo.getState().progresso.partidaDoDia).toBeUndefined();
    j.atualizarRankingDoDia('2027-01-06', { estado: 'dentro', posicao: 2 }, 12);
    expect(useJogo.getState().progresso.bugDoDia['2027-01-06']).toMatchObject({ tempoMs: 12, ranking: { estado: 'dentro', posicao: 2, apelido: 'ana_qa' } });
    j.esquecerRanking();
    expect(useJogo.getState().progresso.bugDoDia['2027-01-06'].ranking).toBeUndefined();
    expect(useJogo.getState().progresso.bugDoDia['2027-01-06'].respostas).toEqual([true, false, false]);
  });

  it('abre dados antigos sem bugDoDia', () => {
    const antigo: Partial<ReturnType<typeof progressoInicial>> = progressoInicial();
    delete antigo.bugDoDia;
    const atual = useJogo.getState();
    const r = mesclarPersistido({ progresso: antigo }, atual);
    expect(r.progresso.bugDoDia).toEqual({});
  });
});
