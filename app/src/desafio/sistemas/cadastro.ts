import type { Bugs, Sistema } from '../tipos';

export const cadastro: Sistema = {
  id: 'cadastro',
  titulo: 'Formulário de cadastro',
  emoji: '📝',
  resumo: 'Tente cadastrar dados certos e errados e veja o que ele aceita.',
  regras: [
    'Nome: pelo menos 3 letras. Espaços não contam.',
    'E-mail: precisa de @ e de um ponto depois do @.',
    'Idade: de 18 a 99, incluindo o 18 e o 99.',
    'Senha: 8 caracteres ou mais, com pelo menos um número.',
    'Repetir senha: precisa ser igual à senha.',
    'É obrigatório aceitar os termos.',
    'O contador mostra quantos caracteres há em "Sobre você", com os espaços.',
    'Ao clicar em Criar conta, cada campo mostra ✅ ou o erro.',
  ],
  bugs: [
    { id: 'nome-curto', alvo: 'nome', frase: 'Aceita nome com 2 letras', explicacao: 'O mínimo é 3 letras. "Jo" não deveria passar.' },
    { id: 'nome-espacos', alvo: 'nome', frase: 'Aceita nome só com espaços', explicacao: 'Espaços não contam como letras. Tente sempre um campo preenchido com nada além de espaços.' },
    { id: 'email-ponto', alvo: 'email', frase: 'Aceita e-mail sem ponto depois do @', explicacao: '"ana@site" deveria ser recusado: falta o ponto depois do @.' },
    { id: 'idade-minima', alvo: 'idade', frase: 'Recusa quem tem exatamente 18 anos', explicacao: 'A regra inclui o 18. O valor exato do limite precisa ser testado.' },
    { id: 'idade-maxima', alvo: 'idade', frase: 'Aceita idade acima de 99', explicacao: 'O máximo é 99. Com 100 ou 150, deveria dar erro.' },
    { id: 'senha-numero', alvo: 'senha', frase: 'Aceita senha sem nenhum número', explicacao: 'A senha precisa de pelo menos um número.' },
    { id: 'senha-curta', alvo: 'senha', frase: 'Aceita senha com 7 caracteres', explicacao: 'O mínimo é 8. Um a menos deveria ser recusado.' },
    { id: 'repetir', alvo: 'repetir', frase: 'Aceita uma repetição diferente da senha', explicacao: 'Os dois campos precisam ser iguais, mas o segundo nunca era comparado.' },
    { id: 'termos', alvo: 'termos', frase: 'Deixa criar a conta sem aceitar os termos', explicacao: 'Aceitar os termos é obrigatório.' },
    { id: 'contador', alvo: 'sobre', frase: 'O contador não conta os espaços', explicacao: '"oi tudo" tem 7 caracteres com o espaço, mas o contador mostrava 6.' },
  ],
};

export interface DadosCadastro {
  nome: string;
  email: string;
  idade: string;
  senha: string;
  repetir: string;
  termos: boolean;
  sobre: string;
}

export const DADOS_VAZIOS: DadosCadastro = { nome: '', email: '', idade: '', senha: '', repetir: '', termos: false, sobre: '' };

export type CampoValidado = 'nome' | 'email' | 'idade' | 'senha' | 'repetir' | 'termos';

/** Devolve o erro de cada campo, ou null quando está certo. */
export function validarCadastro(d: DadosCadastro, bugs: Bugs): Record<CampoValidado, string | null> {
  const letras = d.nome.replace(/\s/g, '').length;
  const soEspacos = d.nome.length > 0 && letras === 0;
  const nomeOk = soEspacos ? bugs.has('nome-espacos') : letras >= (bugs.has('nome-curto') ? 2 : 3);
  const emailOk = (bugs.has('email-ponto') ? /^[^\s@]+@[^\s@]+$/ : /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/).test(d.email.trim());
  const idade = /^\d+$/.test(d.idade.trim()) ? Number(d.idade) : NaN;
  const idadeOk = (bugs.has('idade-minima') ? idade > 18 : idade >= 18) && (bugs.has('idade-maxima') || idade <= 99);
  const tamanhoOk = d.senha.length >= (bugs.has('senha-curta') ? 7 : 8);
  const numeroOk = bugs.has('senha-numero') || /\d/.test(d.senha);
  return {
    nome: nomeOk ? null : 'Escreva pelo menos 3 letras.',
    email: emailOk ? null : 'E-mail inválido.',
    idade: idadeOk ? null : 'A idade vai de 18 a 99.',
    senha: !tamanhoOk ? 'Use 8 caracteres ou mais.' : !numeroOk ? 'Inclua pelo menos um número.' : null,
    repetir: !d.repetir ? 'Repita a senha.' : bugs.has('repetir') || d.repetir === d.senha ? null : 'As senhas não são iguais.',
    termos: d.termos || bugs.has('termos') ? null : 'Aceite os termos para continuar.',
  };
}

export function contarSobre(texto: string, bugs: Bugs): number {
  return bugs.has('contador') ? texto.replace(/\s/g, '').length : texto.length;
}
