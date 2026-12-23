import { useEffect, useState } from 'react';
import { stringify } from 'yaml';
import { sincronizar } from '../comunidade/github';
import { Ligas, type PlacarDasLigas } from '../componentes/Ligas';
import { desafiosAtivos, grade } from '../conteudo/repositorio';
import { URL_DISCUSSIONS, URL_PAGES, URL_REPO } from '../config';
import { baixarArquivo } from '../estado/armazenamento';
import { useJogo } from '../estado/loja';
import { diaLocal, formatarData } from '../jogo/datas';
import { DesafioSchema, formatarErros, XP_DESAFIO } from '../schemas';

interface LinhaPlacar {
  usuario: string;
  apelido: string;
  nivel: string;
  xpSemana: number;
  xpTotal: number;
  ofensiva: number;
  ilhas: number;
  alertas?: string[];
}
interface Placar extends PlacarDasLigas {
  geradoEm: string;
  ranking: LinhaPlacar[];
}
interface Praca {
  geradoEm: string;
  discussoes: { titulo: string; url: string; categoria: string; autor: string; comentarios: number; criadaEm: string }[];
  feed: { texto: string; data: string }[];
}

function useJsonRemoto<T>(url: string) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    let vivo = true;
    fetch(url, { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => vivo && setDados(d))
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
    };
  }, [url]);
  return { dados, erro };
}

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);

function ProporDesafio() {
  const { config, segredos } = useJogo();
  const [f, setF] = useState({ titulo: '', ilha: '', tema: '', enunciado: '', entregaveis: '', criterios: '', nivel: 'facil' as 'facil' | 'medio' | 'dificil' });
  const [msg, setMsg] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const usuario = config.comunidade.usuarioGithub;

  function montar() {
    const d = {
      id: `${slug(f.titulo)}-${Date.now().toString(36)}`,
      titulo: f.titulo.trim(),
      ...(f.ilha ? { ilha: Number(f.ilha) } : {}),
      tema: f.tema.trim(),
      enunciado: f.enunciado.trim(),
      entregaveis: f.entregaveis.split('\n').map((l) => l.trim()).filter(Boolean),
      criteriosAceite: f.criterios.split('\n').map((l) => l.trim()).filter(Boolean),
      nivel: f.nivel,
      xpSugerido: XP_DESAFIO[f.nivel],
      autor: usuario || 'seu-usuario',
      criadoEm: diaLocal(),
    };
    const v = DesafioSchema.safeParse(d);
    setErros(v.success ? [] : formatarErros(v.error));
    return v.success ? v.data : null;
  }

  async function enviar() {
    const d = montar();
    if (!d) return;
    if (!usuario || !segredos.tokenGithub) {
      setMsg('Para enviar direto, preencha usuário e token do GitHub em Configurações. Ou baixe o arquivo e siga o passo a passo.');
      return;
    }
    try {
      const r = await sincronizar({ token: segredos.tokenGithub, arquivos: [{ caminho: `desafios/propostos/${d.id}.yaml`, conteudo: stringify(d) }], titulo: `Desafio proposto: ${d.titulo}`, corpo: 'Proposta de desafio enviada pelo BugQuest.IA. A pré-revisão automática roda na Action.', aoProgredir: setMsg });
      setMsg(`Proposta enviada! Acompanhe em ${r.urlPR}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  const campo = (k: keyof typeof f, rotulo: string, multi = false) => (
    <label className="grid gap-1">
      <span className="rotulo">{rotulo}</span>
      {multi ? <textarea className="campo min-h-20" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /> : <input className="campo" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}
    </label>
  );

  return (
    <details className="cartao">
      <summary className="cursor-pointer text-lg font-extrabold">✍️ Propor um desafio</summary>
      <div className="mt-3 grid gap-3">
        <p className="ajuda">
          Regras: até 2 propostas por semana. Fácil vale {XP_DESAFIO.facil} XP, médio {XP_DESAFIO.medio} e difícil {XP_DESAFIO.dificil}. Se for aprovado, você ganha 100 XP + 5 por pessoa que resolver (até 300).
        </p>
        {campo('titulo', 'Título')}
        <label className="grid gap-1">
          <span className="rotulo">Ilha relacionada (opcional)</span>
          <select className="campo" value={f.ilha} onChange={(e) => setF({ ...f, ilha: e.target.value })}>
            <option value="">Nenhuma</option>
            {grade.ilhas.map((i) => (
              <option key={i.numero} value={i.numero}>
                Ilha {i.numero}: {i.titulo}
              </option>
            ))}
          </select>
        </label>
        {campo('tema', 'Tema')}
        {campo('enunciado', 'Enunciado (mínimo 40 caracteres)', true)}
        {campo('entregaveis', 'Entregáveis (um por linha)', true)}
        {campo('criterios', 'Critérios de aceite (um por linha, mínimo 2)', true)}
        <label className="grid gap-1">
          <span className="rotulo">Nível</span>
          <select className="campo" value={f.nivel} onChange={(e) => setF({ ...f, nivel: e.target.value as typeof f.nivel })}>
            <option value="facil">Fácil</option>
            <option value="medio">Médio</option>
            <option value="dificil">Difícil</option>
          </select>
        </label>
        {erros.length > 0 && (
          <ul role="alert" className="list-disc pl-6 text-sm text-rose-700 dark:text-rose-300">
            {erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="botao-primario" onClick={() => void enviar()}>
            Enviar proposta (abre PR)
          </button>
          <button
            type="button"
            className="botao-secundario"
            onClick={() => {
              const d = montar();
              if (d) baixarArquivo(`${d.id}.yaml`, stringify(d), 'text/yaml');
            }}
          >
            Baixar arquivo .yaml
          </button>
        </div>
        {msg && (
          <p role="status" className="text-sm font-bold break-all">
            {msg}
          </p>
        )}
        <details>
          <summary className="cursor-pointer text-sm font-bold">Enviar sem token, pelo site do GitHub</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-6 text-sm">
            <li>Clique em “Baixar arquivo .yaml”.</li>
            <li>
              Abra {URL_REPO}/tree/main/desafios/propostos e clique em “Add file” → “Upload files”.
            </li>
            <li>Arraste o arquivo baixado, escreva uma mensagem curta e escolha “Create a new branch … and start a pull request”.</li>
            <li>Clique em “Propose changes” e depois em “Create pull request”.</li>
          </ol>
        </details>
      </div>
    </details>
  );
}

export function TelaPraca() {
  const placar = useJsonRemoto<Placar>(`${URL_PAGES}/placar.json`);
  const praca = useJsonRemoto<Praca>(`${URL_PAGES}/praca.json`);
  const usuario = useJogo((s) => s.config.comunidade.usuarioGithub);

  return (
    <div className="grid gap-6">
      <header>
        <h1 className="titulo-tela">🏛️ Praça da comunidade</h1>
        <p className="ajuda">Ranking, discussões e desafios. Tudo vem do repositório público. Seus dados só aparecem aqui se você sincronizar no Modo comunidade.</p>
      </header>

      {placar.dados?.ligas && <Ligas placar={placar.dados} />}

      <section className="cartao grid gap-3" aria-labelledby="ranking">
        <h2 id="ranking" className="text-xl font-extrabold">
          📊 Ranking geral da semana
        </h2>
        {placar.erro ? (
          <p className="ajuda">Não consegui carregar o ranking agora (você está offline ou o GitHub Pages ainda não foi publicado). Tente mais tarde.</p>
        ) : !placar.dados ? (
          <p className="ajuda">Carregando…</p>
        ) : placar.dados.ranking.length === 0 ? (
          <p className="ajuda">Ninguém no ranking ainda. Ative “Aparecer no ranking e nas ligas da semana” em Configurações e sincronize!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Ranking semanal por XP</caption>
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th scope="col">#</th>
                  <th scope="col">Pessoa</th>
                  <th scope="col">Nível</th>
                  <th scope="col">XP na semana</th>
                  <th scope="col">Ofensiva</th>
                  <th scope="col">Ilhas</th>
                </tr>
              </thead>
              <tbody>
                {placar.dados.ranking.map((l, i) => (
                  <tr key={l.usuario} className={`border-b border-slate-100 dark:border-slate-800 ${l.usuario === usuario ? 'bg-uva-50 font-bold dark:bg-uva-900/30' : ''}`}>
                    <td>{i + 1}</td>
                    <td>
                      {l.apelido} <span className="ajuda">@{l.usuario}</span>
                      {l.alertas?.length ? (
                        <span className="ml-1" title={l.alertas.join('; ')}>
                          ⚠️
                        </span>
                      ) : null}
                    </td>
                    <td>{l.nivel}</td>
                    <td>{l.xpSemana}</td>
                    <td>🔥 {l.ofensiva}</td>
                    <td>{l.ilhas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="ajuda mt-2">Atualizado em {new Date(placar.dados.geradoEm).toLocaleString('pt-BR')}. ⚠️ indica dados que o robô antifraude quer conferir.</p>
          </div>
        )}
      </section>

      <section className="cartao grid gap-3" aria-labelledby="desafios">
        <h2 id="desafios" className="text-xl font-extrabold">
          🧩 Desafios ativos
        </h2>
        {desafiosAtivos.length === 0 ? (
          <p className="ajuda">Ainda não há desafios ativos. Proponha o primeiro!</p>
        ) : (
          <ul className="grid gap-3">
            {desafiosAtivos.map((d) => (
              <li key={d.id} className="rounded-2xl border-2 border-slate-200 p-3 dark:border-slate-700">
                <p className="font-extrabold">
                  {d.titulo} <span className="ajuda">· {d.nivel} · {XP_DESAFIO[d.nivel]} XP · por @{d.autor}</span>
                </p>
                <p className="text-sm whitespace-pre-line">{d.enunciado}</p>
                <a className="link text-sm" href={`${URL_REPO}/blob/main/desafios/ativos/${d.id}.yaml`} target="_blank" rel="noreferrer">
                  Ver detalhes e como entregar
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ProporDesafio />

      <section className="cartao grid gap-3" aria-labelledby="discussoes">
        <h2 id="discussoes" className="text-xl font-extrabold">
          💬 Discussões recentes
        </h2>
        {praca.dados && praca.dados.discussoes.length > 0 ? (
          <ul className="grid gap-2">
            {praca.dados.discussoes.slice(0, 10).map((d) => (
              <li key={d.url}>
                <a className="link" href={d.url} target="_blank" rel="noreferrer">
                  {d.titulo}
                </a>{' '}
                <span className="ajuda">
                  · {d.categoria} · @{d.autor} · {d.comentarios} comentário(s) · {formatarData(d.criadaEm.slice(0, 10))}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="ajuda">Nenhuma discussão carregada.</p>
        )}
        <a className="botao-secundario justify-self-start" href={URL_DISCUSSIONS} target="_blank" rel="noreferrer">
          Abrir as Discussions no GitHub
        </a>
      </section>

      {praca.dados && praca.dados.feed.length > 0 && (
        <section className="cartao grid gap-2" aria-labelledby="feed">
          <h2 id="feed" className="text-xl font-extrabold">
            📣 Acontecendo na trilha
          </h2>
          <ul className="grid gap-1">
            {praca.dados.feed.slice(0, 15).map((f, i) => (
              <li key={i} className="text-sm">
                <span className="ajuda">{formatarData(f.data)}:</span> {f.texto}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
