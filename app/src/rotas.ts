import { useEffect, useState } from 'react';

export type Rota =
  | { tela: 'mapa' }
  | { tela: 'ilha'; ilha: number }
  | { tela: 'licao'; ilha: number; licao: string }
  | { tela: 'revisao' }
  | { tela: 'reaquecimento' }
  | { tela: 'avaliacao'; ilha: number }
  | { tela: 'chefao'; ilha: number }
  | { tela: 'certificados' }
  | { tela: 'mentor' }
  | { tela: 'praca' }
  | { tela: 'config' }
  | { tela: 'bug-do-dia' }
  | { tela: 'cacada' }
  | { tela: 'relampago' }
  | { tela: 'duelo'; codigo: string }
  | { tela: 'nao-encontrada' };

export function lerRota(hash: string): Rota {
  const partes = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const n = Number(partes[1]);
  switch (partes[0]) {
    case 'ilha':
      return Number.isInteger(n) && n >= 1 && n <= 18 ? { tela: 'ilha', ilha: n } : { tela: 'mapa' };
    case 'licao':
      return Number.isInteger(n) && partes[2] ? { tela: 'licao', ilha: n, licao: partes[2] } : { tela: 'mapa' };
    case 'avaliacao':
      return Number.isInteger(n) ? { tela: 'avaliacao', ilha: n } : { tela: 'mapa' };
    case 'chefao':
      return Number.isInteger(n) && n >= 1 && n <= 18 ? { tela: 'chefao', ilha: n } : { tela: 'mapa' };
    case 'duelo':
      return { tela: 'duelo', codigo: partes[1] ?? '' };
    case 'revisao':
    case 'reaquecimento':
    case 'certificados':
    case 'mentor':
    case 'praca':
    case 'config':
    case 'bug-do-dia':
    case 'cacada':
    case 'relampago':
      return { tela: partes[0] };
    case undefined:
      return { tela: 'mapa' };
    default:
      // Endereço que não existe: mostra a página de "não encontrado" (e um segredo).
      return { tela: 'nao-encontrada' };
  }
}

export function caminho(r: Rota): string {
  switch (r.tela) {
    case 'mapa':
      return '#/';
    case 'ilha':
      return `#/ilha/${r.ilha}`;
    case 'licao':
      return `#/licao/${r.ilha}/${r.licao}`;
    case 'avaliacao':
      return `#/avaliacao/${r.ilha}`;
    case 'chefao':
      return `#/chefao/${r.ilha}`;
    case 'duelo':
      return `#/duelo/${r.codigo}`;
    default:
      return `#/${r.tela}`;
  }
}

export const ir = (r: Rota) => {
  window.location.hash = caminho(r);
};

export function useRota(): Rota {
  const [rota, setRota] = useState(() => lerRota(window.location.hash));
  useEffect(() => {
    const aoMudar = () => {
      setRota(lerRota(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  return rota;
}
