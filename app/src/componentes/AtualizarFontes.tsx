/**
 * Atualiza só a curadoria de fontes de uma ilha (Modo A) ou explica o Modo B.
 * Mostra a estimativa de custo ANTES de gerar e registra o gasto real depois.
 */
import { useEffect, useRef, useState } from 'react';
import { fontesConhecidas, grade } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { diaLocal } from '../jogo/datas';
import { estimar } from '../ia/custo';
import { criarProvedor, ErroIA } from '../ia/provedores';
import { curarFontes, promptCurador, type PreferenciasCuradoria } from '../ia/servicos';
import { TEMPLATES } from '../ia/templates';
import { EstadoErro, EstadoGerando, EstimativaCusto, PassosModoB, useRegistrarGasto } from './PecasGeracao';

const SAIDA_ESPERADA = 4000;

export function AtualizarFontes({ ilha, aoTerminar }: { ilha: number; aoTerminar?: () => void }) {
  const { config, segredos } = useJogo();
  const salvar = useJogo((s) => s.salvarFontesAtualizadas);
  const registrar = useRegistrarGasto();
  const [etapa, setEtapa] = useState<'inicio' | 'gerando' | 'erro' | 'ok'>('inicio');
  const [status, setStatus] = useState('');
  const [erro, setErro] = useState('');
  const abortar = useRef<AbortController | null>(null);
  // Ao sair da tela no meio da geração, cancela o pedido em andamento.
  useEffect(() => () => abortar.current?.abort(), []);
  const ilhaGrade = grade.ilhas.find((i) => i.numero === ilha);
  if (!ilhaGrade) return null;

  if (config.modoIA !== 'chave-propria') {
    const n = String(ilha).padStart(2, '0');
    return <PassosModoB titulo="Atualizar a curadoria pelo Claude Code" comando={`/atualizar-curadoria ${ilha}`} arquivo={`meu-progresso/ilhas/ilha-${n}/conteudo.json`} />;
  }

  const prefs: PreferenciasCuradoria = { orcamento: config.orcamentoPorIlha, idiomas: config.idiomaFontes, formatos: config.formatos, aceitaSemCertificado: config.aceitaSemCertificado };
  const hoje = diaLocal();
  const est = estimar(config.provedor, config.modelo || 'claude-opus-5-5', promptCurador(TEMPLATES, ilhaGrade, prefs, fontesConhecidas(), hoje), SAIDA_ESPERADA, config.cotacaoDolar);

  async function atualizar() {
    setEtapa('gerando');
    setErro('');
    const controle = new AbortController();
    abortar.current = controle;
    try {
      const provedor = criarProvedor({ provedor: config.provedor, modelo: config.modelo, chave: segredos.chaves[config.provedor], urlOllama: config.urlOllama });
      setStatus(provedor.suportaPesquisaWeb ? '🔎 O Curador está pesquisando fontes atuais na web…' : '📚 Separando as fontes verificadas pela comunidade (Ollama não pesquisa na web)…');
      const { fontes, respostas } = await curarFontes({ provedor, templates: TEMPLATES, grade, ilha, prefs, fontesConhecidas: fontesConhecidas(), hoje, sinal: controle.signal });
      if (controle.signal.aborted) return;
      registrar('curadoria', respostas);
      salvar(ilha, fontes);
      setEtapa('ok');
      aoTerminar?.();
    } catch (e) {
      if (controle.signal.aborted) return; // cancelado de propósito: sem mensagem de erro
      setErro(e instanceof ErroIA || e instanceof Error ? e.message : String(e));
      setEtapa('erro');
    }
  }

  return (
    <div className="cartao grid gap-3" aria-live="polite">
      <h3 className="text-lg font-extrabold">Atualizar esta ilha</h3>
      {etapa === 'inicio' && (
        <>
          <p>Pesquiso de novo as fontes, respeitando seu orçamento atual. As lições oficiais não mudam.</p>
          <EstimativaCusto est={est} orcamento={config.orcamentoPorIlha} />
          <button type="button" className="botao-primario justify-self-start" onClick={() => void atualizar()}>
            Atualizar curadoria
          </button>
        </>
      )}
      {etapa === 'gerando' && <EstadoGerando status={status} aoCancelar={() => {
          abortar.current?.abort();
          setEtapa('inicio');
        }} />}
      {etapa === 'erro' && <EstadoErro erro={erro} aoTentarDeNovo={() => setEtapa('inicio')} />}
      {etapa === 'ok' && <p className="font-bold text-limao-700 dark:text-limao-300">Pronto! Fontes atualizadas. 🎉</p>}
    </div>
  );
}
