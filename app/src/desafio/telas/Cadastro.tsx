import { useId, useState } from 'react';
import { Alvo } from '../Alvo';
import { Tecla } from '../pecas';
import { contarSobre, DADOS_VAZIOS, validarCadastro, type CampoValidado, type DadosCadastro } from '../sistemas/cadastro';
import type { Bugs } from '../tipos';

const CAMPOS: { id: Exclude<CampoValidado, 'termos'>; nome: string; numerico?: boolean }[] = [
  { id: 'nome', nome: 'Nome' },
  { id: 'email', nome: 'E-mail' },
  { id: 'idade', nome: 'Idade', numerico: true },
  { id: 'senha', nome: 'Senha' },
  { id: 'repetir', nome: 'Repetir senha' },
];

export function Cadastro({ bugs }: { bugs: Bugs }) {
  const [dados, setDados] = useState(DADOS_VAZIOS);
  const [erros, setErros] = useState<ReturnType<typeof validarCadastro> | null>(null);
  const prefixo = useId();
  const mudar = (m: Partial<DadosCadastro>) => {
    setDados((d) => ({ ...d, ...m }));
    setErros(null);
  };
  const criou = erros && Object.values(erros).every((e) => e === null);
  const situacao = (campo: CampoValidado) => (erros ? (erros[campo] ? `❌ ${erros[campo]}` : '✅') : '');

  return (
    <form
      className="grid gap-2"
      noValidate
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        setErros(validarCadastro(dados, bugs));
      }}
    >
      <p className="ajuda">Use dados inventados. Nada daqui é enviado, e as senhas ficam visíveis para facilitar o teste.</p>
      {CAMPOS.map((c) => (
        <Alvo key={c.id} id={c.id} nome={c.nome}>
          <label htmlFor={`${prefixo}${c.id}`} className="rotulo">
            {c.nome}
          </label>
          <input
            id={`${prefixo}${c.id}`}
            className="campo"
            data-testid={c.id}
            value={dados[c.id]}
            onChange={(e) => mudar({ [c.id]: e.target.value })}
            inputMode={c.numerico ? 'numeric' : undefined}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={`${prefixo}${c.id}-s`}
          />
          <p id={`${prefixo}${c.id}-s`} data-testid={`aviso-${c.id}`} className="min-h-6 text-sm font-bold">
            {situacao(c.id)}
          </p>
        </Alvo>
      ))}
      <Alvo id="sobre" nome="Sobre você">
        <label htmlFor={`${prefixo}sobre`} className="rotulo">
          Sobre você
        </label>
        <input id={`${prefixo}sobre`} className="campo" data-testid="sobre" maxLength={50} value={dados.sobre} onChange={(e) => mudar({ sobre: e.target.value })} autoComplete="off" />
        <p className="text-right text-sm font-bold" data-testid="contador">{contarSobre(dados.sobre, bugs)}/50</p>
      </Alvo>
      <Alvo id="termos" nome="Termos">
        <label className="flex min-h-10 items-center gap-2 font-bold">
          <input type="checkbox" className="size-5" data-testid="termos" checked={dados.termos} onChange={(e) => mudar({ termos: e.target.checked })} />
          Aceito os termos
        </label>
        <p className="min-h-6 text-sm font-bold" data-testid="aviso-termos">{situacao('termos')}</p>
      </Alvo>
      <div className="flex flex-wrap items-center gap-2">
        <Tecla type="submit" className="border-uva-600!">
          Criar conta
        </Tecla>
        <Tecla
          onClick={() => {
            setDados(DADOS_VAZIOS);
            setErros(null);
          }}
        >
          Limpar
        </Tecla>
        <p role="status" className="font-extrabold" data-testid="resultado">
          {criou ? '🎉 Conta criada!' : erros ? 'Conta não criada.' : ''}
        </p>
      </div>
    </form>
  );
}
