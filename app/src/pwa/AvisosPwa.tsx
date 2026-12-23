import { MODO_WEB } from '../config';
import { usePwa } from './estado';

/** Selo "sem internet" do cabeçalho. */
export function SeloSemInternet() {
  const { semInternet } = usePwa();
  if (!MODO_WEB || !semInternet) return null;
  return (
    <span role="status" className="rounded-full bg-slate-200 px-3 py-1 text-xs font-extrabold text-slate-800 dark:bg-slate-700 dark:text-slate-100" title="O jogo funciona. O ranking, a Praça e a IA voltam quando a internet voltar.">
      📴 Sem internet
    </span>
  );
}

/** A versão nova só entra quando a pessoa toca: ninguém perde uma lição pela metade. */
export function AvisoVersaoNova() {
  const { versaoNova } = usePwa();
  if (!MODO_WEB || !versaoNova) return null;
  return (
    <div role="status" className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-limao-400 bg-limao-100 px-4 py-3 text-slate-900">
      <p className="font-bold">✨ Tem versão nova do jogo.</p>
      <button type="button" className="min-h-11 rounded-xl bg-uva-700 px-4 font-extrabold text-white hover:bg-uva-800" onClick={() => window.location.reload()}>
        Atualizar agora
      </button>
    </div>
  );
}
