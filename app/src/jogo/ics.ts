/** Gera um arquivo .ics com as sessões de estudo do plano (nada sai da máquina). */
import { deDia, diaLocal, somarDias } from './datas';

export function gerarICS(args: { inicio: string; semanas: number; dias: number[]; hora: string; minutos: number; titulo: string }): string {
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BugQuest.IA//Plano de estudos//PT-BR', 'CALSCALE:GREGORIAN'];
  const [h, m] = args.hora.split(':').map(Number);
  const carimbo = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  for (let i = 0; i < args.semanas * 7; i++) {
    const dia = somarDias(args.inicio, i);
    if (!args.dias.includes(deDia(dia).getDay())) continue;
    const ini = deDia(dia);
    ini.setHours(h, m, 0, 0);
    const fim = new Date(ini.getTime() + args.minutos * 60_000);
    const fmt = (d: Date) => `${diaLocal(d).replace(/-/g, '')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
    linhas.push(
      'BEGIN:VEVENT',
      `UID:bugquest-${dia}-${i}@bugquest-ia`,
      `DTSTAMP:${carimbo}`,
      `DTSTART:${fmt(ini)}`,
      `DTEND:${fmt(fim)}`,
      `SUMMARY:${args.titulo}`,
      'DESCRIPTION:Sessão de estudos da trilha BugQuest.IA. Abra o jogo com npm run dev.',
      'END:VEVENT',
    );
  }
  linhas.push('END:VCALENDAR');
  return linhas.join('\r\n');
}
