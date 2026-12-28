import { useEffect } from 'react';
import { EnviarLiga } from './componentes/EnviarLiga';
import { Mascote } from './componentes/Mascote';
import { Notificacoes } from './componentes/Notificacoes';
import { Topo } from './componentes/Topo';
import { useJogo } from './estado/loja';
import { useConteudoLocal } from './estado/seletores';
import { ilhasBase } from './conteudo/repositorio';
import { AvisoVersaoNova } from './pwa/AvisosPwa';
import { useRota, type Rota } from './rotas';
import { TelaAvaliacao } from './telas/Avaliacao';
import { TelaBugDoDia } from './telas/BugDoDia';
import { TelaCacada } from './telas/Cacada';
import { TelaChefao } from './telas/Chefao';
import { TelaCertificados } from './telas/Certificados';
import { TelaConfiguracoes } from './telas/Configuracoes';
import { TelaIlha } from './telas/Ilha';
import { TelaLicao } from './telas/Licao';
import { Mapa } from './telas/Mapa';
import { TelaMentor } from './telas/Mentor';
import { TelaNaoEncontrada } from './telas/NaoEncontrada';
import { TelaRelampago } from './telas/Relampago';
import { useSegredoConsole } from './jogo/segredoConsole';
import { Onboarding } from './telas/Onboarding';
import { TelaPraca } from './telas/Praca';

function Tela({ rota }: { rota: Rota }) {
  switch (rota.tela) {
    case 'ilha':
      return <TelaIlha key={rota.ilha} ilha={rota.ilha} />;
    case 'licao':
      return <TelaLicao key={`${rota.ilha}-${rota.licao}`} modo={{ tipo: 'licao', ilha: rota.ilha, licao: rota.licao }} />;
    case 'revisao':
      return <TelaLicao key="revisao" modo={{ tipo: 'revisao' }} />;
    case 'reaquecimento':
      return <TelaLicao key="reaquecimento" modo={{ tipo: 'reaquecimento' }} />;
    case 'avaliacao':
      return <TelaAvaliacao key={rota.ilha} ilha={rota.ilha} />;
    case 'chefao':
      return <TelaChefao key={rota.ilha} ilha={rota.ilha} />;
    case 'certificados':
      return <TelaCertificados />;
    case 'mentor':
      return <TelaMentor />;
    case 'praca':
      return <TelaPraca />;
    case 'config':
      return <TelaConfiguracoes />;
    case 'bug-do-dia':
      return <TelaBugDoDia />;
    case 'cacada':
      return <TelaCacada />;
    case 'relampago':
      return <TelaRelampago />;
    case 'duelo':
      return <TelaRelampago key={rota.codigo} codigo={rota.codigo} />;
    case 'nao-encontrada':
      return <TelaNaoEncontrada />;
    default:
      return <Mapa />;
  }
}

function useTema() {
  const tema = useJogo((s) => s.config.tema);
  useEffect(() => {
    const consulta = window.matchMedia?.('(prefers-color-scheme: dark)');
    const aplicar = () => document.documentElement.classList.toggle('dark', tema === 'escuro' || (tema === 'sistema' && !!consulta?.matches));
    aplicar();
    consulta?.addEventListener?.('change', aplicar);
    return () => consulta?.removeEventListener?.('change', aplicar);
  }, [tema]);
}

export function App() {
  const carregado = useJogo((s) => s.carregado);
  const temPerfil = useJogo((s) => !!s.perfil);
  const aoAbrir = useJogo((s) => s.aoAbrir);
  const carregarLocais = useConteudoLocal((s) => s.carregar);
  const rota = useRota();
  useTema();
  useSegredoConsole(carregado && temPerfil);

  useEffect(() => {
    if (!carregado) return;
    aoAbrir();
    void carregarLocais();
  }, [carregado, aoAbrir, carregarLocais]);

  if (!carregado) {
    return (
      <div className="grid min-h-screen place-items-center" role="status">
        <Mascote humor="pensando" tamanho={96} className="animate-pulse" />
        <span className="sr-only">Carregando…</span>
      </div>
    );
  }

  if (!temPerfil) {
    // Sem cadastro dá para jogar o Bug do Dia, o modo relâmpago e os duelos: são os primeiros 5 minutos de quem chega pelo link.
    // E a primeira lição também: quem chega pelo link experimenta antes de se cadastrar.
    const primeira = ilhasBase[1]?.licoes[0];
    const ehPrimeiraLicao = rota.tela === 'licao' && !!primeira && rota.ilha === 1 && rota.licao === primeira.id;
    if (rota.tela === 'bug-do-dia' || rota.tela === 'relampago' || rota.tela === 'duelo' || ehPrimeiraLicao) {
      return (
        <>
          <AvisoVersaoNova />
          <main id="conteudo" className="mx-auto max-w-2xl px-4 py-8">
            <Tela rota={rota} />
          </main>
          <Notificacoes />
        </>
      );
    }
    return (
      <>
        <AvisoVersaoNova />
        <main id="conteudo" className="mx-auto max-w-2xl px-4 py-8">
          <Onboarding />
        </main>
        <Notificacoes />
      </>
    );
  }

  const imersiva = rota.tela === 'licao' || rota.tela === 'revisao' || rota.tela === 'reaquecimento' || rota.tela === 'bug-do-dia' || rota.tela === 'chefao' || rota.tela === 'relampago' || rota.tela === 'duelo';
  return (
    <>
      {!imersiva && <Topo rota={rota} />}
      <EnviarLiga />
      <AvisoVersaoNova />
      <main id="conteudo" tabIndex={-1} className={`mx-auto px-4 py-6 ${imersiva ? 'max-w-2xl' : 'max-w-4xl'}`}>
        <Tela rota={rota} />
      </main>
      <Notificacoes />
    </>
  );
}
