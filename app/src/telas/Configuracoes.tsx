import { useState } from 'react';
import { perfilPublico, progressoPublico } from '../comunidade/publico';
import { ErroGitHub, sincronizar } from '../comunidade/github';
import { grade, ilhasBase } from '../conteudo/repositorio';
import { baixarArquivo } from '../estado/armazenamento';
import { exportarProgresso, useJogo, xpTotal } from '../estado/loja';
import { ilhaDesbloqueada } from '../estado/seletores';
import type { IdProvedor } from '../estado/tipos';
import { formatarBRL, MODELOS_ANTHROPIC } from '../ia/custo';
import { PROVEDORES } from '../ia/provedores';
import { AvisoWeb } from '../componentes/AvisoWeb';
import { MODO_WEB } from '../config';
import { ConviteInstalar } from '../pwa/ConviteInstalar';
import { mapaDeDominio } from '../jogo/dominio';
import { URL_REPO } from '../config';

export function TelaConfiguracoes() {
  const { perfil, config, segredos, progresso } = useJogo();
  const atualizarPerfil = useJogo((s) => s.atualizarPerfil);
  const atualizarConfig = useJogo((s) => s.atualizarConfig);
  const acharSegredo = useJogo((s) => s.acharSegredo);
  const atualizarSegredos = useJogo((s) => s.atualizarSegredos);
  const importar = useJogo((s) => s.importarProgresso);
  const apagarTudo = useJogo((s) => s.apagarTudo);
  const [status, setStatus] = useState('');
  const [urlPR, setUrlPR] = useState('');
  const [erroSync, setErroSync] = useState('');
  const [sincronizando, setSincronizando] = useState(false);
  if (!perfil) return null;
  const provInfo = PROVEDORES.find((p) => p.id === config.provedor)!;

  async function sincronizarAgora() {
    if (!perfil) return;
    setErroSync('');
    setUrlPR('');
    const usuario = config.comunidade.usuarioGithub.trim();
    if (!usuario || !segredos.tokenGithub) return setErroSync('Preencha seu usuário do GitHub e o token antes de sincronizar.');
    setSincronizando(true);
    try {
      const ilhas = grade.ilhas.map((i) => i.numero).filter((n) => ilhaDesbloqueada(n, progresso) && (ilhasBase[n] || progresso.ilhasGeradas[n]));
      const dominio = Object.fromEntries(mapaDeDominio(progresso, grade, ilhas).filter((d) => d.pct !== null).map((d) => [`${d.ilha}:${d.topico}`, d.pct as number]));
      const arquivos = [
        { caminho: `alunos/${usuario}/perfil.json`, conteudo: JSON.stringify(perfilPublico(perfil, config, xpTotal(progresso)), null, 2) + '\n' },
        { caminho: `alunos/${usuario}/progresso.json`, conteudo: JSON.stringify(progressoPublico(progresso, config, dominio), null, 2) + '\n' },
      ];
      const r = await sincronizar({
        token: segredos.tokenGithub,
        arquivos,
        titulo: `Sincroniza progresso de @${usuario}`,
        corpo: 'Sincronização automática pelo botão do BugQuest.IA. Só altera arquivos em `alunos/' + usuario + '/`.',
        aoProgredir: setStatus,
      });
      setUrlPR(r.urlPR);
      setStatus('Pronto! O robô do repositório confere e faz o merge sozinho em alguns minutos.');
    } catch (e) {
      setErroSync(e instanceof ErroGitHub || e instanceof Error ? e.message : String(e));
      setStatus('');
    } finally {
      setSincronizando(false);
    }
  }

  function importarArquivo(f: File | undefined) {
    if (!f) return;
    void f.text().then((t) => {
      try {
        const d = JSON.parse(t);
        if (d.app !== 'bugquest-ia' || !d.perfil || !d.progresso) throw new Error();
        if (confirm('Importar este backup substitui o progresso atual desta máquina. Continuar?')) importar(d);
      } catch {
        alert('Este arquivo não é um backup do BugQuest.IA.');
      }
    });
  }

  return (
    <div className="grid gap-6">
      <h1 className="titulo-tela">⚙️ Configurações</h1>

      <ConviteInstalar lugar="config" />

      <section className="cartao grid gap-3 md:grid-cols-2" aria-labelledby="perfil">
        <h2 id="perfil" className="text-xl font-extrabold md:col-span-2">
          Perfil e ritmo
        </h2>
        <label className="grid gap-1">
          <span className="rotulo">Nome (vai no certificado)</span>
          <input className="campo" value={perfil.nome} onChange={(e) => atualizarPerfil({ nome: e.target.value })} />
        </label>
        <label className="grid gap-1">
          <span className="rotulo">Apelido (aparece na Praça)</span>
          <input className="campo" value={perfil.apelido} onChange={(e) => atualizarPerfil({ apelido: e.target.value })} />
        </label>
        <label className="grid gap-1">
          <span className="rotulo">Horas por semana: {perfil.horasPorSemana}</span>
          <input type="range" min={1} max={20} value={perfil.horasPorSemana} onChange={(e) => atualizarPerfil({ horasPorSemana: Number(e.target.value) })} />
        </label>
        <label className="grid gap-1">
          <span className="rotulo">Data-meta (opcional)</span>
          <input type="date" className="campo" value={perfil.dataMeta ?? ''} onChange={(e) => atualizarPerfil({ dataMeta: e.target.value || undefined })} />
        </label>
        <label className="grid gap-1 md:col-span-2">
          <span className="rotulo">Objetivo</span>
          <input className="campo" value={perfil.objetivo} onChange={(e) => atualizarPerfil({ objetivo: e.target.value })} />
        </label>
      </section>

      <section className="cartao grid gap-3" aria-labelledby="orcamento">
        <h2 id="orcamento" className="text-xl font-extrabold">
          Orçamento de cursos
        </h2>
        <label className="grid gap-1">
          <span className="rotulo">Por ilha: {formatarBRL(config.orcamentoPorIlha)}</span>
          <input type="range" min={0} max={100} step={5} value={config.orcamentoPorIlha} onChange={(e) => atualizarConfig({ orcamentoPorIlha: Number(e.target.value) })} />
        </label>
        <label className="grid gap-1">
          <span className="rotulo">Idioma das fontes</span>
          <select className="campo" value={config.idiomaFontes} onChange={(e) => atualizarConfig({ idiomaFontes: e.target.value as 'pt-BR' | 'pt-BR-en' })}>
            <option value="pt-BR">Só português</option>
            <option value="pt-BR-en">Português e inglês</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-5 accent-uva-600" checked={config.aceitaSemCertificado} onChange={(e) => atualizarConfig({ aceitaSemCertificado: e.target.checked })} />
          Aceito fontes sem certificado
        </label>
      </section>

      <section className="cartao grid gap-3" aria-labelledby="ia">
        <h2 id="ia" className="text-xl font-extrabold">
          Inteligência artificial
        </h2>
        <fieldset className="grid gap-2">
          <legend className="rotulo mb-1">Modo</legend>
          {(
            [
              ['chave-propria', 'Modo A: usar minha chave de API (ou o Ollama grátis) dentro do jogo'],
              ['claude-code', MODO_WEB ? 'Modo B: usar o Claude Code no terminal (só na versão instalada)' : 'Modo B: usar o Claude Code no terminal (sem chave no jogo)'],
              ['depois', 'Decidir depois (a Ilha 1 funciona sem IA)'],
            ] as const
          ).map(([v, r]) => (
            <label key={v} className="flex items-center gap-2">
              <input type="radio" name="modo-ia" className="size-5 accent-uva-600" checked={config.modoIA === v} disabled={MODO_WEB && v === 'claude-code'} onChange={() => atualizarConfig({ modoIA: v })} />
              {r}
            </label>
          ))}
        </fieldset>
        {config.modoIA === 'chave-propria' && (
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1">
              <span className="rotulo">Provedor</span>
              <select className="campo" value={config.provedor} onChange={(e) => atualizarConfig({ provedor: e.target.value as IdProvedor, modelo: e.target.value === 'anthropic' ? MODELOS_ANTHROPIC[0].id : '' })}>
                {PROVEDORES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              <span className="rotulo">Modelo</span>
              {config.provedor === 'anthropic' ? (
                <select className="campo" value={config.modelo || MODELOS_ANTHROPIC[0].id} onChange={(e) => atualizarConfig({ modelo: e.target.value })}>
                  {MODELOS_ANTHROPIC.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                    </option>
                  ))}
                </select>
              ) : (
                <input className="campo" placeholder={config.provedor === 'ollama' ? 'ex.: o nome que aparece em "ollama list"' : 'nome exato do modelo no painel do provedor'} value={config.modelo} onChange={(e) => atualizarConfig({ modelo: e.target.value })} />
              )}
            </label>
            {provInfo.precisaChave ? (
              <label className="grid gap-1 md:col-span-2">
                <span className="rotulo">Chave de API</span>
                <input type="password" autoComplete="off" className="campo" value={segredos.chaves[config.provedor] ?? ''} onChange={(e) => atualizarSegredos({ chaves: { [config.provedor]: e.target.value } })} />
                <span className="ajuda">
                  Fica só neste navegador e só é enviada para o provedor escolhido. Crie a sua em{' '}
                  <a className="link" href={provInfo.ondeObterChave} target="_blank" rel="noreferrer">
                    {provInfo.ondeObterChave}
                  </a>
                  .
                </span>
              </label>
            ) : (
              <>
              <label className="grid gap-1 md:col-span-2">
                <span className="rotulo">Endereço do Ollama</span>
                <input className="campo" value={config.urlOllama} onChange={(e) => atualizarConfig({ urlOllama: e.target.value })} />
              </label>
              <AvisoWeb tipo="ollama" />
              </>
            )}
            <label className="grid gap-1">
              <span className="rotulo">Cotação do dólar (R$)</span>
              <input type="number" step="0.01" min={1} className="campo" value={config.cotacaoDolar} onChange={(e) => {
                  // Valor-limite: cotação zero, negativa ou absurda não é aceita (e vale um segredo).
                  const v = Number(e.target.value);
                  if (e.target.value === '') return;
                  if (!(v > 0) || v > 100) {
                    acharSegredo('segredo-limite');
                    return;
                  }
                  atualizarConfig({ cotacaoDolar: v });
                }} />
            </label>
          </div>
        )}
      </section>

      <section className="cartao grid gap-3" aria-labelledby="aparencia">
        <h2 id="aparencia" className="text-xl font-extrabold">
          Aparência e sons
        </h2>
        <label className="grid gap-1">
          <span className="rotulo">Tema</span>
          <select className="campo" value={config.tema} onChange={(e) => atualizarConfig({ tema: e.target.value as 'sistema' | 'claro' | 'escuro' })}>
            <option value="sistema">Igual ao sistema</option>
            <option value="claro">Claro</option>
            <option value="escuro">Escuro</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-5 accent-uva-600" checked={config.sons} onChange={(e) => atualizarConfig({ sons: e.target.checked })} />
          Sons de acerto e erro
        </label>
      </section>

      <section className="cartao grid gap-3" aria-labelledby="comunidade">
        <h2 id="comunidade" className="text-xl font-extrabold">
          🤝 Modo comunidade (opcional)
        </h2>
        <p className="ajuda">Para as ligas da semana, basta entrar com um apelido na Praça: não precisa de nada daqui. Seus dados ficam só nesta máquina. Ao sincronizar, vão para o repositório público apenas: usuário do GitHub, apelido, nível, XP por semana, ofensiva, ilhas concluídas (com a data e um código que identifica a entrega, sem o texto), a data do seu cadastro e o que você marcar abaixo. Nunca vão nome, objetivo, chaves, entregas, diário ou gastos.</p>
        <label className="grid gap-1">
          <span className="rotulo">Seu usuário do GitHub</span>
          <input className="campo" value={config.comunidade.usuarioGithub} onChange={(e) => atualizarConfig({ comunidade: { ...config.comunidade, usuarioGithub: e.target.value.trim() } })} />
        </label>
        {(
          [
            ['participaRanking', 'Aparecer no ranking geral da Praça'],
            ['mostrarNotas', 'Mostrar minhas notas'],
            ['publicarConquistas', 'Publicar certificados e mapa de domínio'],
          ] as const
        ).map(([k, r]) => (
          <label key={k} className="flex items-center gap-2">
            <input type="checkbox" className="size-5 accent-uva-600" checked={config.comunidade[k]} onChange={(e) => atualizarConfig({ comunidade: { ...config.comunidade, [k]: e.target.checked } })} />
            {r}
          </label>
        ))}
        <label className="grid gap-1">
          <span className="rotulo">Token do GitHub</span>
          <input type="password" autoComplete="off" className="campo" value={segredos.tokenGithub ?? ''} onChange={(e) => atualizarSegredos({ tokenGithub: e.target.value.trim() })} />
        </label>
        <details>
          <summary className="cursor-pointer font-bold">Passo a passo para criar o token</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-6 text-sm">
            <li>Entre no GitHub e abra github.com/settings/tokens.</li>
            <li>Clique em “Generate new token” e escolha “Generate new token (classic)”.</li>
            <li>Em “Note”, escreva “BugQuest.IA”. Em “Expiration”, escolha 90 dias.</li>
            <li>Marque só o escopo “public_repo”. Nada além disso.</li>
            <li>Clique em “Generate token”, copie o código que começa com “ghp_” e cole no campo acima.</li>
            <li>Clique em “Sincronizar agora”. Quando aparecer o link do Pull Request, deu certo.</li>
          </ol>
        </details>
        <button type="button" className="botao-primario justify-self-start" disabled={sincronizando} onClick={() => void sincronizarAgora()}>
          {sincronizando ? 'Sincronizando…' : 'Sincronizar agora'}
        </button>
        {status && (
          <p role="status" className="text-sm font-bold">
            {status}
          </p>
        )}
        {urlPR && (
          <a className="link" href={urlPR} target="_blank" rel="noreferrer">
            Ver meu Pull Request
          </a>
        )}
        {erroSync && (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {erroSync}
          </p>
        )}
      </section>

      <section className="cartao grid gap-3" aria-labelledby="dados">
        <h2 id="dados" className="text-xl font-extrabold">
          Meus dados
        </h2>
        <p className="ajuda">
          Com <code>npm run dev</code>, uma cópia do progresso fica em <code>meu-progresso/progresso.json</code>. O backup abaixo não inclui chaves nem tokens.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="botao-secundario" onClick={() => baixarArquivo(`bugquest-backup-${new Date().toISOString().slice(0, 10)}.json`, exportarProgresso())}>
            Exportar backup
          </button>
          <label className="botao-secundario cursor-pointer">
            Importar backup
            <input type="file" accept=".json" className="sr-only" onChange={(e) => importarArquivo(e.target.files?.[0])} />
          </label>
          <button
            type="button"
            className="botao-perigo"
            onClick={() => {
              if (confirm('Apagar TODO o progresso, perfil e chaves desta máquina? Isso não tem volta. Exporte um backup antes, se quiser.')) apagarTudo();
            }}
          >
            Apagar tudo
          </button>
        </div>
        <p className="ajuda">
          Código aberto em{' '}
          <a className="link" href={URL_REPO} target="_blank" rel="noreferrer">
            {URL_REPO}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
