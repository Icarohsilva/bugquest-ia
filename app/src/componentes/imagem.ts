/** Desenha um SVG num canvas e devolve o PNG. Usado pelos certificados e pelos cartões de conquista. */
export async function svgParaBlob(svg: string, largura: number, altura: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((ok, falha) => {
      img.onload = () => ok();
      img.onerror = () => falha(new Error('Não consegui desenhar a imagem.'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    canvas.getContext('2d')!.drawImage(img, 0, 0, largura, altura);
    return await new Promise<Blob>((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error('Não consegui gerar o PNG.'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function svgParaPng(svg: string, largura: number, altura: number): Promise<string> {
  const blob = await svgParaBlob(svg, largura, altura);
  return await new Promise<string>((ok) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(leitor.result as string);
    leitor.readAsDataURL(blob);
  });
}

export function baixarBlob(nome: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
