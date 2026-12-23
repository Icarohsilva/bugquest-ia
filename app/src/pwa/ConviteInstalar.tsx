import { useState, type ReactNode } from 'react';
import { MODO_WEB } from '../config';
import { useJogo } from '../estado/loja';
import { instalar, usePwa, type FormaDeInstalar } from './estado';

const PASSOS: Record<Exclude<FormaDeInstalar, 'instalado' | 'botao'>, ReactNode[]> = {
  iphone: [
    'Abriu o link dentro do LinkedIn ou de outro app? Toque no menu ••• e escolha abrir no navegador.',
    'Toque no botão Compartilhar (o quadrado com uma seta para cima).',
    'Role a lista e toque em “Adicionar à Tela de Início”.',
    'Toque em “Adicionar”. O Bugo aparece junto dos seus aplicativos.',
  ],
  android: ['Abriu o link dentro do LinkedIn ou de outro app? Toque no menu ⋮ e escolha abrir no navegador.', 'No Chrome, toque no menu ⋮, no canto de cima.', 'Toque em “Adicionar à tela inicial” ou “Instalar app” e confirme.'],
  computador: ['No Chrome ou no Edge: clique no ícone de instalar, no fim da barra de endereço.', 'No Safari do Mac: abra o menu Arquivo e clique em “Adicionar ao Dock”.', 'No Firefox não há instalação, mas o jogo também abre sem internet depois da primeira visita.'],
};

/**
 * Convite para pôr o jogo na tela inicial (só na versão web).
 * No mapa e no resultado pode ser dispensado; em Configurações fica sempre.
 */
export function ConviteInstalar({ lugar }: { lugar: 'mapa' | 'resultado' | 'config' }) {
  const { forma } = usePwa();
  const dispensado = useJogo((s) => !!s.config.instalarDispensado);
  const atualizar = useJogo((s) => s.atualizarConfig);
  const temPerfil = useJogo((s) => !!s.perfil);
  const [passos, setPassos] = useState(false);
  const fixo = lugar === 'config';
  if (!MODO_WEB || (!fixo && (dispensado || forma === 'instalado' || forma === 'computador'))) return null;
  const id = `instalar-${lugar}`;
  if (forma === 'instalado') {
    return (
      <section className="cartao grid gap-2" aria-labelledby={id}>
        <h2 id={id} className="text-xl font-extrabold">
          📲 Aplicativo
        </h2>
        <p>Você já instalou o BugQuest neste aparelho. Ele abre mesmo sem internet.</p>
      </section>
    );
  }
  return (
    <section className="cartao grid gap-3 border-uva-400" aria-labelledby={id}>
      <h2 id={id} className="text-xl font-extrabold">
        📲 {lugar === 'resultado' ? 'Amanhã tem outro. Deixe a um toque' : 'Instale o BugQuest'}
      </h2>
      <p>O jogo ganha um ícone na sua tela, abre como aplicativo e funciona sem internet. É grátis e não passa por loja.</p>
      <div className="flex flex-wrap items-center gap-3">
        {forma === 'botao' ? (
          <button type="button" className="botao-primario" onClick={() => void instalar().then((aceitou) => (aceitou || !fixo) && atualizar({ instalarDispensado: true }))}>
            Instalar
          </button>
        ) : (
          <button type="button" className="botao-primario" aria-expanded={passos} onClick={() => setPassos((p) => !p)}>
            Ver como instalar
          </button>
        )}
        {!fixo && (
          <button type="button" className="link min-h-11 px-2" onClick={() => atualizar({ instalarDispensado: true })}>
            Agora não
          </button>
        )}
      </div>
      {passos && forma !== 'botao' && (
        <>
          <ol className="list-decimal space-y-1 pl-6">
            {PASSOS[forma].map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ol>
          {forma === 'iphone' && temPerfil && (
            <p className="ajuda">
              No iPhone, o aplicativo guarda os dados separados do navegador. Para levar seu progresso: aqui, abra Configurações e toque em “Exportar backup”. No aplicativo, faça o cadastro, abra Configurações e toque em “Importar backup” com esse arquivo.
            </p>
          )}
        </>
      )}
    </section>
  );
}
