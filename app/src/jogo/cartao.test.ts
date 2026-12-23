import { describe, expect, it } from 'vitest';
import { CONQUISTAS } from './conquistas';
import { ALTURA_CARTAO, dadosDoCartao, LARGURA_CARTAO, svgCartaoConquista, svgCartaoResultado, textoPostConquista } from './cartao';
import { progressoInicial } from '../estado/loja';
import { apresentar, nomeDoDesafio, respostasDoDesafio } from '../desafio/apresentacao';
import { desafioDoDia } from './agenda';

const comum = CONQUISTAS.find((c) => !c.secreta)!;
const secreta = CONQUISTAS.find((c) => c.secreta)!;

function progressoCom(id: string) {
  const p = progressoInicial();
  return { ...p, conquistas: { [id]: '2026-12-20' }, ofensiva: { ...p.ofensiva, atual: 4 } };
}

describe('cartão de conquista', () => {
  it('tem o formato de post do LinkedIn (4:5) e traz conquista, nome, nível e o link do jogo', () => {
    const d = dadosDoCartao(comum, 'Ana', progressoCom(comum.id));
    const svg = svgCartaoConquista(d);
    expect([LARGURA_CARTAO, ALTURA_CARTAO]).toEqual([1080, 1350]);
    expect(svg).toContain('width="1080" height="1350"');
    expect(svg).toContain(comum.titulo);
    expect(svg).toContain(comum.descricao);
    expect(svg).toContain('Ana');
    expect(svg).toContain(d.nivel);
    expect(svg).toContain('20 de dezembro de 2026');
    expect(svg).toContain('4 dias de ofensiva');
    expect(svg).toContain('icarohsilva.github.io/bugquest-ia/jogar');
  });

  it('não entrega como achar uma conquista secreta', () => {
    const d = dadosDoCartao(secreta, 'Ana', progressoCom(secreta.id));
    const svg = svgCartaoConquista(d);
    expect(svg).toContain('CONQUISTA SECRETA DESBLOQUEADA');
    expect(svg).toContain(secreta.titulo);
    expect(svg).not.toContain(secreta.descricao);
    expect(svg).toContain('Consegue achar também?');
    expect(textoPostConquista(d)).not.toContain(secreta.descricao);
  });

  it('escapa o nome do aluno para não quebrar a imagem', () => {
    const svg = svgCartaoConquista(dadosDoCartao(comum, 'Ana <b>&</b> "Bia"', progressoCom(comum.id)));
    expect(svg).toContain('Ana &lt;b&gt;&amp;&lt;/b&gt; &quot;Bia&quot;');
    expect(svg).not.toContain('<b>');
  });

  it('o texto do post nunca chama a trilha de pós-graduação e traz o link para jogar', () => {
    const texto = textoPostConquista(dadosDoCartao(comum, 'Ana', progressoCom(comum.id)));
    expect(texto).toContain(comum.titulo);
    expect(texto).toContain('https://icarohsilva.github.io/bugquest-ia/jogar/');
    expect(texto).toMatch(/#QA/);
    expect(texto.toLowerCase()).not.toMatch(/pós-graduação|especialização|lato sensu|mec\b/);
  });
});

describe('cartão do resultado do Bug do Dia', () => {
  const dia = '2026-12-26';
  const desafio = desafioDoDia(dia);
  const base = { numero: 5, formato: 'sete-erros' as const, respostas: [true, true, true, true, true, true, false], em: '', tempoMs: 102_000 };
  const ranking = { codigo: 'segredo', apelido: 'ana_qa', estado: 'dentro' as const, posicao: 12, jogadores: 87 };

  it('traz desafio, placar, tempo, posição, data e convite', () => {
    const svg = svgCartaoResultado({ ...base, ranking }, dia, apresentar(desafio));
    for (const t of ['width="1080" height="1350"', 'BUG DO DIA #5', '7 erros', '6/7 em 1:42', 'ana_qa · 12º de 87 no ranking', '26 de dezembro de 2026', 'Você acha os 7 erros?', 'icarohsilva.github.io/bugquest-ia/jogar']) expect(svg).toContain(t);
    expect(svg.match(/fill="#4d7c0f"/g)).toHaveLength(6);
    expect(svg.match(/fill="#be123c"/g)).toHaveLength(1);
  });

  it('não conta as respostas, nem o código da partida, nem o apelido de quem ficou fora', () => {
    const svg = svgCartaoResultado({ ...base, ranking }, dia, apresentar(desafio));
    expect(svg).not.toContain('segredo');
    for (const r of respostasDoDesafio(desafio)) for (const t of [r.frase, r.explicacao]) expect(svg).not.toContain(t);
    expect(svgCartaoResultado({ ...base, ranking: { ...ranking, estado: 'fora' } }, dia, apresentar(desafio))).not.toContain('ana_qa');
  });

  it('é um SVG válido em todos os formatos, sem "undefined"', () => {
    for (const d of ['2026-12-23', '2026-12-25', '2026-12-26', '2026-12-28']) {
      const x = desafioDoDia(d);
      const svg = svgCartaoResultado({ numero: 1, formato: x.formato, respostas: Array(x.total).fill(true), em: '' }, d, apresentar(x));
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
      expect(svg + nomeDoDesafio(x)).not.toContain('undefined');
    }
  });
});
