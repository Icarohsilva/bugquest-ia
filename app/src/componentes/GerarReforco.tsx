/**
 * Reforço com IA: 1 lição extra por tópico escolhido (máximo 2), ao lado do conteúdo oficial.
 * Mostra a estimativa de custo ANTES de gerar e registra o gasto real depois.
 */
import { useEffect, useRef, useState } from 'react';
import { grade, ilhasBase } from '../conteudo/repositorio';
import { useJogo } from '../estado/loja';
import { conteudoDaIlha, useConteudoLocal } from '../estado/seletores';
import { diaLocal } from '../jogo/datas';
import { mapaDeDominio, topicosFracos } from '../jogo/dominio';
import { estimar } from '../ia/custo';
import { criarProvedor, ErroIA } from '../ia/provedores';
import { gerarReforco, promptReforco } from '../ia/servicos';
import { TEMPLATES } from '../ia/templates';
import { EstadoErro, EstadoGerando, EstimativaCusto, PassosModoB, useRegistrarGasto } from './PecasGeracao';

const SAIDA_ESPERADA = 8000;
const MAX_TOPICOS = 2;

export function GerarReforco({ ilha }: { ilha: number }) {
  const { config, segredos, perfil, progresso } = useJogo();
  const salvar = useJogo((s) => s.salvarReforco);
  const locais = useConteudoLocal((s) => s.ilhas);
  const registrar = useRegistrarGasto();
  const ilhaGrade = grade.ilhas.find((i) => i.numero === ilha);
  const linhas = mapaDeDominio(progresso, grade, [ilha]);
  const [marcados, setMarcados] = useState<string[]>(() => topicosFracos(linhas).slice(0, MAX_TOPICOS).map((l) => l.topico));
  const [etapa, setEtapa] = useState<'inicio' | 'gerando' | 'erro' | 'ok'>('inicio');
  const [status, setStatus] = useState('');
  const [erro, setErro] = useState('');
  const abortar = useRef<AbortController | null>(null);
  // Ao sair da tela no meio da geração, cancela o pedido em andamento.
  useEffect(() => () => abortar.current?.abort(), []);
  const oficial = conteudoDaIlha(ilha, progresso, locais);
  if (!ilhaGrade || !perfil || !oficial) return null;

  if (config.modoIA !== 'chave-propria') {
    const n = String(ilha).padStart(2, '0');
    return <PassosModoB titulo={`Gerar o reforço da Ilha ${ilha} pelo Claude Code (Modo B)`} comando={`/reforco ${ilha}`} arquivo={`meu-progresso/ilhas/ilha-${n}/reforco.json`} />;
  }

  const hoje = diaLocal();
  const topicos = ilhaGrade.topicosObrigatorios
    .filter((t) => marcados.includes(t.id))
    .map((t) => ({ id: t.id, titulo: t.titulo, pct: linhas.find((l) => l.topico === t.id)?.pct ?? null }));
  const nivel = { nivel: perfil.nivelDeclarado, objetivo: perfil.objetivo };
  const exemploLicao = ilhasBase[1].licoes[0];
  const est = estimar(
    config.provedor,
    config.modelo || 'claude-opus-5-5',
    promptReforco({ templates: TEMPLATES, ilhaGrade, topicos, licoesOficiais: oficial.licoes.map((l) => ({ titulo: l.titulo, resumo: l.resumo })), perfil: nivel, hoje, exemploLicao }),
    SAIDA_ESPERADA,
    config.cotacaoDolar,
  );
  const limite = marcados.length >= MAX_TOPICOS;

  const alternar = (id: string) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length < MAX_TOPICOS ? [...m, id] : m));

  async function gerar() {
    if (!oficial) return;
    setEtapa('gerando');
    setErro('');
    const controle = new AbortController();
    abortar.current = controle;
    try {
      const provedor = criarProvedor({ provedor: config.provedor, modelo: config.modelo, chave: segredos.chaves[config.provedor], urlOllama: config.urlOllama });
      setStatus('✍️ Escrevendo as lições de reforço… (pode levar alguns minutos)');
      const { reforco, respostas } = await gerarReforco({
        provedor,
        templates: TEMPLATES,
        grade,
        oficial,
        topicos,
        perfil: nivel,
        hoje,
        exemploLicao,
        sinal: controle.signal,
        aoTentar: (n) => n > 1 && setStatus(`🔧 Corrigindo o formato (tentativa ${n} de 3)…`),
      });
      if (controle.signal.aborted) return;
      registrar('reforco', respostas);
      salvar(reforco);
      setEtapa('ok');
    } catch (e) {
      if (controle.signal.aborted) return; // cancelado de propósito: sem mensagem de erro
      setErro(e instanceof ErroIA || e instanceof Error ? e.message : String(e));
      setEtapa('erro');
    }
  }

  return (
    <div className="cartao grid gap-3" aria-live="polite">
      <h3 className="text-lg font-extrabold">Reforço com IA</h3>
      {etapa === 'inicio' && (
        <>
          <p>Escolha 1 ou 2 tópicos para praticar mais. Eu crio uma lição extra para cada um, por outro ângulo que o das lições oficiais, e ela não muda o seu avanço na trilha.</p>
          <fieldset className="grid gap-2">
            <legend className="mb-1 font-bold">Tópicos da ilha</legend>
            {ilhaGrade.topicosObrigatorios.map((t) => {
              const pct = linhas.find((l) => l.topico === t.id)?.pct ?? null;
              const marcado = marcados.includes(t.id);
              return (
                <label key={t.id} className="flex items-center gap-2">
                  <input type="checkbox" className="size-5 accent-limao-500" checked={marcado} disabled={!marcado && limite} onChange={() => alternar(t.id)} />
                  {t.titulo} ({pct === null ? 'ainda sem dados' : `${pct}% de domínio`})
                </label>
              );
            })}
          </fieldset>
          {marcados.length === 0 && <p className="ajuda">Escolha 1 ou 2 tópicos.</p>}
          {limite && <p className="ajuda">Limite de {MAX_TOPICOS} tópicos por reforço.</p>}
          <EstimativaCusto est={est} />
          <button type="button" className="botao-primario justify-self-start" disabled={marcados.length === 0} onClick={() => void gerar()}>
            Gerar reforço
          </button>
        </>
      )}
      {etapa === 'gerando' && <EstadoGerando status={status} aoCancelar={() => {
          abortar.current?.abort();
          setEtapa('inicio');
        }} />}
      {etapa === 'erro' && <EstadoErro erro={erro} aoTentarDeNovo={() => setEtapa('inicio')} />}
      {etapa === 'ok' && (
        <>
          <p className="font-bold text-limao-700 dark:text-limao-300">Pronto! Reforço salvo e validado. 🎉 A lição está na lista acima.</p>
          <button type="button" className="botao-secundario justify-self-start" onClick={() => setEtapa('inicio')}>
            Gerar outro reforço
          </button>
        </>
      )}
    </div>
  );
}
