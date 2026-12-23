/** Sons curtos gerados na hora (Web Audio): sem arquivos, sem rede. */
let ctx: AudioContext | null = null;

function tocar(notas: [number, number][], tipo: OscillatorType = 'sine') {
  try {
    ctx ??= new AudioContext();
    let t = ctx.currentTime;
    for (const [freq, dur] of notas) {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      osc.type = tipo;
      osc.frequency.value = freq;
      ganho.gain.setValueAtTime(0.12, t);
      ganho.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(ganho).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
      t += dur * 0.8;
    }
  } catch {
    /* sem áudio: tudo bem */
  }
}

export const somAcerto = () => tocar([[660, 0.12], [990, 0.2]]);
export const somErro = () => tocar([[220, 0.18], [180, 0.25]], 'triangle');
export const somGolpe = () => tocar([[160, 0.07], [660, 0.1], [990, 0.18]], 'square');
export const somVitoria = () => tocar([[523, 0.14], [659, 0.14], [784, 0.14], [1047, 0.35]]);
