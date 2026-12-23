/**
 * Mini app do exercício "Teste o app": um formulário descrito em YAML. O `esperado` segue
 * as regras; o app de verdade tem, antes dele, os casos do `defeito`. Vale o primeiro caso
 * em que todas as condições batem.
 */
export type Entrada = Record<string, string | number>;

export interface CasoMiniApp {
  quando: { campo: string; op: '=' | '!=' | '<' | '<=' | '>' | '>='; valor: string | number }[];
  mostra: string;
}

export type CampoMiniApp = { id: string; rotulo: string; tipo: 'numero' } | { id: string; rotulo: string; tipo: 'escolha'; opcoes: string[] };

export interface MiniApp {
  campos: CampoMiniApp[];
  esperado: CasoMiniApp[];
  defeito: CasoMiniApp[];
}

const COMPARAR: Record<CasoMiniApp['quando'][number]['op'], (a: string | number, b: string | number) => boolean> = {
  '=': (a, b) => a === b,
  '!=': (a, b) => a !== b,
  '<': (a, b) => a < b,
  '<=': (a, b) => a <= b,
  '>': (a, b) => a > b,
  '>=': (a, b) => a >= b,
};

const primeiro = (casos: CasoMiniApp[], e: Entrada) => casos.find((c) => c.quando.every((q) => COMPARAR[q.op](e[q.campo], q.valor)))?.mostra ?? '';

/** O que a regra pede. */
export const saidaEsperada = (app: MiniApp, e: Entrada): string => primeiro(app.esperado, e);
/** O que o app mostra de verdade, com o defeito. */
export const saidaDoApp = (app: MiniApp, e: Entrada): string => primeiro([...app.defeito, ...app.esperado], e);

export const falhou = (app: MiniApp, e: Entrada): boolean => saidaDoApp(app, e) !== saidaEsperada(app, e);

/** Uma entrada que revela o defeito, procurada nos limites das condições e nos vizinhos deles. */
export function acharFalha(app: MiniApp): Entrada | undefined {
  const valores = (campo: CampoMiniApp): (string | number)[] => {
    if (campo.tipo === 'escolha') return campo.opcoes;
    const limites = [...app.defeito, ...app.esperado].flatMap((c) => c.quando).flatMap((q) => (q.campo === campo.id && typeof q.valor === 'number' ? [q.valor, q.valor - 1, q.valor + 1] : []));
    return [...new Set([...limites, 0])];
  };
  const entradas = app.campos.reduce<Entrada[]>((lista, campo) => lista.flatMap((e) => valores(campo).map((v) => ({ ...e, [campo.id]: v }))), [{}]);
  return entradas.find((e) => falhou(app, e));
}

export const descreverEntrada = (app: MiniApp, e: Entrada): string => app.campos.map((c) => `${c.rotulo}: ${e[c.id]}`).join(' · ');

/** Aceita só número inteiro, como o campo pede. */
export const lerInteiro = (texto: string): number | undefined => (/^-?\d{1,9}$/.test(texto.trim()) ? Number(texto) : undefined);
