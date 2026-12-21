import { useState } from 'react';
import { Mascote } from '../componentes/Mascote';
import { grade } from '../conteudo/repositorio';
import { baixarArquivo } from '../estado/armazenamento';
import { useJogo } from '../estado/loja';
import { formatarData } from '../jogo/datas';
import { FRASE_OBRIGATORIA, svgCertificado, textoPost, urlLinkedIn } from '../jogo/certificado';
import type { Certificado } from '../schemas';

async function svgParaPng(svg: string): Promise<string> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((ok, falha) => {
      img.onload = () => ok();
      img.onerror = () => falha(new Error('Não consegui desenhar o certificado.'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1131;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function corDo(c: Certificado) {
  if (c.tipo === 'temporada') return grade.temporadas.find((t) => t.numero === c.referencia)?.cor;
  if (c.tipo === 'ilha') {
    const t = grade.ilhas.find((i) => i.numero === c.referencia)?.temporada;
    return grade.temporadas.find((x) => x.numero === t)?.cor;
  }
  return '#7c3aed';
}

function CartaoCertificado({ c }: { c: Certificado }) {
  const [copiado, setCopiado] = useState('');
  const svg = svgCertificado(c, corDo(c));
  const nome = `certificado-bugquest-${c.tipo}-${c.referencia}`;
  async function png() {
    const dataUrl = await svgParaPng(svg);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${nome}.png`;
    a.click();
  }
  async function pdf() {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.addImage(await svgParaPng(svg), 'PNG', 0, 0, 297, 210);
    doc.setProperties({ title: `Certificado BugQuest.IA: ${c.titulo}`, subject: FRASE_OBRIGATORIA });
    doc.save(`${nome}.pdf`);
  }
  async function copiar(texto: string, qual: string) {
    await navigator.clipboard.writeText(texto);
    setCopiado(qual);
    setTimeout(() => setCopiado(''), 2500);
  }
  return (
    <li className="cartao grid gap-3">
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700" dangerouslySetInnerHTML={{ __html: svg.replace('width="1600" height="1131"', 'width="100%" height="auto"') }} />
      <p className="font-extrabold">{c.titulo}</p>
      <p className="ajuda">
        {formatarData(c.data)} · {c.cargaHoras} h · ID {c.id}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao-secundario" onClick={() => void png()}>
          Baixar PNG
        </button>
        <button type="button" className="botao-secundario" onClick={() => void pdf()}>
          Baixar PDF
        </button>
        <button type="button" className="botao-secundario" onClick={() => baixarArquivo(`${nome}.svg`, svg, 'image/svg+xml')}>
          Baixar SVG
        </button>
        <a className="botao-primario" href={urlLinkedIn(c)} target="_blank" rel="noreferrer">
          Adicionar ao LinkedIn
        </a>
        <button type="button" className="botao-secundario" onClick={() => void copiar(textoPost(c), 'post')}>
          {copiado === 'post' ? 'Copiado! ✓' : 'Copiar post'}
        </button>
      </div>
      <details>
        <summary className="cursor-pointer font-bold">Passo a passo para o LinkedIn</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-6 text-sm">
          <li>Clique em “Adicionar ao LinkedIn” (abre o LinkedIn já com os dados preenchidos).</li>
          <li>Confira o nome, a organização “Comunidade BugQuest.IA” e o ID de verificação.</li>
          <li>Clique em “Salvar”. Pronto: ele aparece em “Licenças e certificados”.</li>
          <li>Para postar, clique em “Copiar post”, abra “Começar publicação” no LinkedIn, cole e anexe o PNG.</li>
        </ol>
      </details>
    </li>
  );
}

export function TelaCertificados() {
  const progresso = useJogo((s) => s.progresso);
  const adicionar = useJogo((s) => s.adicionarCertificadoExterno);
  const remover = useJogo((s) => s.removerCertificadoExterno);
  const [form, setForm] = useState({ titulo: '', plataforma: '', data: '', link: '' });
  const [arquivo, setArquivo] = useState<{ nome: string; dataUrl: string } | undefined>();

  function lerArquivo(f: File | undefined) {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) return alert('Arquivo maior que 2 MB. Prefira um link.');
    const r = new FileReader();
    r.onload = () => setArquivo({ nome: f.name, dataUrl: String(r.result) });
    r.readAsDataURL(f);
  }

  return (
    <div className="grid gap-6">
      <h1 className="titulo-tela">📜 Certificados</h1>
      <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        Os certificados do BugQuest.IA são <strong>certificados de conclusão de trilha comunitária</strong>, sem valor de pós-graduação e sem reconhecimento do MEC. Eles mostram o que você estudou e podem ser verificados pelo ID.
      </p>
      {progresso.certificados.length === 0 ? (
        <div className="cartao flex items-center gap-4">
          <Mascote humor="pensando" tamanho={80} />
          <p>Seu primeiro certificado chega quando você for aprovado(a) na avaliação prática da Ilha 1. Bora?</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {[...progresso.certificados].reverse().map((c) => (
            <CartaoCertificado key={c.id} c={c} />
          ))}
        </ul>
      )}

      <section className="cartao grid gap-3" aria-labelledby="externos">
        <h2 id="externos" className="text-xl font-extrabold">
          Meus certificados externos
        </h2>
        <p className="ajuda">Guarde aqui os certificados dos cursos da curadoria (ficam só na sua máquina).</p>
        <form
          className="grid gap-2 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.titulo || !form.plataforma || !form.data) return;
            adicionar({ id: crypto.randomUUID(), titulo: form.titulo, plataforma: form.plataforma, data: form.data, link: form.link || undefined, arquivo });
            setForm({ titulo: '', plataforma: '', data: '', link: '' });
            setArquivo(undefined);
          }}
        >
          <label className="grid gap-1">
            <span className="rotulo">Nome do curso</span>
            <input className="campo" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
          </label>
          <label className="grid gap-1">
            <span className="rotulo">Plataforma</span>
            <input className="campo" required value={form.plataforma} onChange={(e) => setForm({ ...form, plataforma: e.target.value })} />
          </label>
          <label className="grid gap-1">
            <span className="rotulo">Data de conclusão</span>
            <input className="campo" type="date" required value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
          </label>
          <label className="grid gap-1">
            <span className="rotulo">Link de verificação (opcional)</span>
            <input className="campo" type="url" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
          </label>
          <label className="grid gap-1 md:col-span-2">
            <span className="rotulo">Arquivo (PDF ou imagem, opcional)</span>
            <input className="campo" type="file" accept=".pdf,image/*" onChange={(e) => lerArquivo(e.target.files?.[0])} />
          </label>
          <button type="submit" className="botao-primario justify-self-start">
            Adicionar
          </button>
        </form>
        <ul className="grid gap-2">
          {progresso.certificadosExternos.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              <span className="flex-1">
                <strong>{c.titulo}</strong> · {c.plataforma} · {formatarData(c.data)}
              </span>
              {c.link && (
                <a className="link" href={c.link} target="_blank" rel="noreferrer">
                  verificar
                </a>
              )}
              {c.arquivo && (
                <a className="link" href={c.arquivo.dataUrl} download={c.arquivo.nome}>
                  arquivo
                </a>
              )}
              <button type="button" className="link" onClick={() => remover(c.id)} aria-label={`Remover ${c.titulo}`}>
                remover
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
