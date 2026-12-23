import type { Mudanca, Parte, TelaDosErros } from './tipos';

/** Os pedaços que valem como acerto para esta diferença. */
export function alvosDe(m: Mudanca): string[] {
  if ('mudar' in m) return Object.keys(m.mudar);
  return 'trocar' in m ? m.trocar : [m.incluir.id];
}

function aplicar(fileiras: Parte[][], m: Mudanca): Parte[][] {
  if ('mudar' in m) return fileiras.map((f) => f.map((p) => (m.mudar[p.id] ? { ...p, ...m.mudar[p.id] } : p)));
  if ('trocar' in m) {
    const [a, b] = m.trocar.map((id) => fileiras.flat().find((p) => p.id === id)!);
    return fileiras.map((f) => f.map((p) => (p.id === a.id ? b : p.id === b.id ? a : p)));
  }
  return fileiras.map((f) => f.flatMap((p) => (p.id === m.depoisDe ? [p, m.incluir] : [p])));
}

/** Como a tela "ficou" com as diferenças sorteadas. */
export const telaComErros = (tela: TelaDosErros, numeros: readonly number[]): Parte[][] => numeros.reduce((f, n) => aplicar(f, tela.diferencas[n]), tela.fileiras);

/** O que está escrito ou marcado num pedaço, em palavras. */
export function descrever(p: Parte): string {
  switch (p.tipo) {
    case 'icone':
      return `desenho de ${p.valor}`;
    case 'opcao':
      return `${p.texto}, ${p.ligado ? 'escolhido' : 'não escolhido'}`;
    case 'caixa':
      return `${p.texto}, ${p.ligado ? 'marcado' : 'desmarcado'}`;
    case 'botao':
      return p.ligado ? `${p.texto}` : `${p.texto}, desligado`;
    case 'linha':
    case 'campo':
      return `${p.texto}: ${p.valor}`;
    case 'barra':
      return `${p.texto}: ${p.n}%`;
    case 'estrelas':
      return `${p.n} de 5 estrelas`;
    default:
      return p.texto ?? '';
  }
}

/** Para as respostas do dia: o que mudou, comparando o combinado com o que ficou. */
export function explicar(tela: TelaDosErros, numero: number): { frase: string; explicacao: string } {
  const m = tela.diferencas[numero];
  const antes = tela.fileiras.flat();
  if ('incluir' in m) return { frase: `${m.incluir.nome}: sobrando`, explicacao: `"${m.incluir.texto}" não existe no combinado.` };
  const [a, b] = alvosDe(m).map((id) => antes.find((p) => p.id === id)!);
  if ('trocar' in m) return { frase: `${a.nome} e ${b.nome}: trocados de lugar`, explicacao: `O combinado é "${a.texto}" antes de "${b.texto}".` };
  const depois = telaComErros(tela, [numero]).flat();
  const par = (p: Parte) => ({ era: descrever(p), ficou: descrever(depois.find((x) => x.id === p.id)!) });
  return b
    ? { frase: `${a.nome} e ${b.nome}: escolha errada`, explicacao: `O combinado é "${par(a).era}". Ficou "${par(b).ficou}".` }
    : { frase: `${a.nome}: diferente`, explicacao: `O combinado é "${par(a).era}". Ficou "${par(a).ficou}".` };
}
