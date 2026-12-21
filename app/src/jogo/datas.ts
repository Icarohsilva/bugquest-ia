/** Datas sempre no fuso local do aluno, no formato AAAA-MM-DD. */
export function diaLocal(d: Date = new Date()): string {
  const a = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${a}-${m}-${dia}`;
}

export function deDia(dia: string): Date {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function somarDias(dia: string, n: number): string {
  const d = deDia(dia);
  d.setDate(d.getDate() + n);
  return diaLocal(d);
}

/** Diferença em dias inteiros (b - a). */
export function diasEntre(a: string, b: string): number {
  const ms = deDia(b).getTime() - deDia(a).getTime();
  return Math.round(ms / 86_400_000);
}

/** Semana ISO 8601 no formato AAAA-Www. */
export function semanaISO(d: Date = new Date()): string {
  const data = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const diaSemana = data.getUTCDay() || 7;
  data.setUTCDate(data.getUTCDate() + 4 - diaSemana);
  const inicioAno = new Date(Date.UTC(data.getUTCFullYear(), 0, 1));
  const semana = Math.ceil(((data.getTime() - inicioAno.getTime()) / 86_400_000 + 1) / 7);
  return `${data.getUTCFullYear()}-W${String(semana).padStart(2, '0')}`;
}

export function formatarData(dia: string): string {
  return deDia(dia).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export function formatarMesAno(d: Date): string {
  return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}
