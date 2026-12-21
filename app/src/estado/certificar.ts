/**
 * Emite os certificados que o aluno acabou de conquistar:
 * da ilha aprovada, da temporada (se todas as ilhas dela foram concluídas)
 * e da trilha completa (se as 18 ilhas foram concluídas).
 */
import { grade } from '../conteudo/repositorio';
import { criarCertificado } from '../jogo/certificado';
import { diaLocal } from '../jogo/datas';
import type { Certificado } from '../schemas';
import { useJogo } from './loja';
import { ilhasConcluidas, melhorAvaliacao, temporadaConcluida } from './seletores';

export async function emitirCertificadosPendentes(): Promise<Certificado[]> {
  const { perfil, progresso, adicionarCertificado } = useJogo.getState();
  if (!perfil) return [];
  const novos: Certificado[] = [];
  const ja = (tipo: Certificado['tipo'], ref: number) => progresso.certificados.some((c) => c.tipo === tipo && c.referencia === ref);
  const resumo = { avaliacoes: progresso.avaliacoes.filter((a) => a.aprovado).map((a) => ({ ilha: a.ilha, nota: a.nota, hash: a.hashEntrega })) };
  const hoje = diaLocal();

  for (const n of ilhasConcluidas(progresso)) {
    if (ja('ilha', n)) continue;
    const info = grade.ilhas.find((i) => i.numero === n);
    const melhor = melhorAvaliacao(progresso, n);
    if (!info || !melhor) continue;
    novos.push(await criarCertificado({ tipo: 'ilha', referencia: n, titulo: `Ilha ${n}: ${info.titulo}`, nome: perfil.nome, cargaHoras: info.cargaHoras, data: hoje, nota: Math.round(melhor.nota * 10) / 10 }, resumo));
  }
  for (const t of grade.temporadas) {
    if (ja('temporada', t.numero) || !temporadaConcluida(t.numero, progresso)) continue;
    const horas = grade.ilhas.filter((i) => i.temporada === t.numero).reduce((s, i) => s + i.cargaHoras, 0);
    novos.push(await criarCertificado({ tipo: 'temporada', referencia: t.numero, titulo: `Temporada ${t.numero}: ${t.titulo}`, nome: perfil.nome, cargaHoras: horas, data: hoje }, resumo));
  }
  if (!ja('trilha', 0) && ilhasConcluidas(progresso).length === grade.ilhas.length) {
    const horas = grade.ilhas.reduce((s, i) => s + i.cargaHoras, 0);
    novos.push(await criarCertificado({ tipo: 'trilha', referencia: 0, titulo: 'Trilha completa de Testes de Software com IA', nome: perfil.nome, cargaHoras: horas, data: hoje }, resumo));
  }
  novos.forEach(adicionarCertificado);
  return novos;
}
