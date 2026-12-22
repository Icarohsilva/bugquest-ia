import { describe, expect, it } from 'vitest';
import { ilhasBase } from '../conteudo/repositorio';
import { mesclarPersistido, progressoInicial, useJogo } from '../estado/loja';
import { licoesFeitas } from '../estado/seletores';
import { desafiosDoDia, formatarContagem, gradeEmojis, msAteOProximo, numeroDoBug, sequenciaBugDoDia, textoParaCompartilhar, TOTAL_BUG_DO_DIA, type ResultadoBugDoDia } from './bugDoDia';

describe('Bug do Dia', () => {
  it('numera a partir de 22/12/2026', () => {
    expect(numeroDoBug('2026-12-22')).toBe(1);
    expect(numeroDoBug('2027-01-01')).toBe(11);
    expect(numeroDoBug('2026-12-01')).toBe(1);
  });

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

  it('conta o tempo até o próximo bug', () => {
    expect(msAteOProximo(new Date(2027, 0, 1, 23, 59, 0))).toBe(60_000);
    expect(formatarContagem(3_723_000)).toBe('01:02:03');
  });

  it('guarda o resultado uma vez por dia, dá XP e conta para a ofensiva, sem virar lição feita', () => {
    useJogo.setState({ progresso: progressoInicial(), notificacoes: [] });
    const registrar = useJogo.getState().registrarBugDoDia;
    registrar({ dia: '2027-01-05', numero: 15, respostas: [true, true, false, true, true], minutos: 2 });
    registrar({ dia: '2027-01-05', numero: 15, respostas: [false, false, false, false, false], minutos: 2 });
    const p = useJogo.getState().progresso;
    expect(p.bugDoDia['2027-01-05'].respostas).toEqual([true, true, false, true, true]);
    expect(p.xp.filter((e) => e.motivo.startsWith('bug-do-dia'))).toEqual([{ data: '2027-01-05', xp: 55, motivo: 'bug-do-dia:15' }]);
    expect(p.ofensiva.ultimoDia).toBe('2027-01-05');
    expect(p.conquistas['bug-do-dia']).toBeDefined();
    expect(Object.keys(p.licoes)).toHaveLength(0);
    expect(licoesFeitas(p, ilhasBase[1])).toBe(0);
  });

  it('abre dados antigos sem bugDoDia', () => {
    const antigo: Partial<ReturnType<typeof progressoInicial>> = progressoInicial();
    delete antigo.bugDoDia;
    const atual = useJogo.getState();
    const r = mesclarPersistido({ progresso: antigo }, atual);
    expect(r.progresso.bugDoDia).toEqual({});
  });
});
