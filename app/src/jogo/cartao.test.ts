import { describe, expect, it } from 'vitest';
import { CONQUISTAS } from './conquistas';
import { ALTURA_CARTAO, dadosDoCartao, LARGURA_CARTAO, svgCartaoConquista, textoPostConquista } from './cartao';
import { progressoInicial } from '../estado/loja';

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
