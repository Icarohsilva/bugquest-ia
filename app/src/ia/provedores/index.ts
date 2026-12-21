import { criarAnthropic, MODELO_PADRAO_ANTHROPIC } from './anthropic';
import { criarGemini } from './gemini';
import { criarOllama } from './ollama';
import { criarOpenAI } from './openai';
import { ErroIA, type ConfigProvedor, type ProvedorIA } from './tipos';

export * from './tipos';
export { MODELO_PADRAO_ANTHROPIC };

export const PROVEDORES = [
  { id: 'anthropic', nome: 'Anthropic (Claude)', precisaChave: true, pesquisaWeb: true, ondeObterChave: 'https://console.anthropic.com/settings/keys' },
  { id: 'openai', nome: 'OpenAI', precisaChave: true, pesquisaWeb: false, ondeObterChave: 'https://platform.openai.com/api-keys' },
  { id: 'gemini', nome: 'Google Gemini', precisaChave: true, pesquisaWeb: true, ondeObterChave: 'https://aistudio.google.com/apikey' },
  { id: 'ollama', nome: 'Ollama (local e grátis)', precisaChave: false, pesquisaWeb: false, ondeObterChave: 'https://ollama.com/download' },
] as const;

export function criarProvedor(c: ConfigProvedor): ProvedorIA {
  const modelo = c.modelo.trim();
  switch (c.provedor) {
    case 'anthropic':
      if (!c.chave) throw new ErroIA('Cole sua chave da Anthropic em Configurações.', 'chave');
      return criarAnthropic(c.chave, modelo || MODELO_PADRAO_ANTHROPIC);
    case 'openai':
      if (!c.chave) throw new ErroIA('Cole sua chave da OpenAI em Configurações.', 'chave');
      if (!modelo) throw new ErroIA('Informe o modelo da OpenAI em Configurações.', 'chave');
      return criarOpenAI(c.chave, modelo);
    case 'gemini':
      if (!c.chave) throw new ErroIA('Cole sua chave do Gemini em Configurações.', 'chave');
      if (!modelo) throw new ErroIA('Informe o modelo do Gemini em Configurações.', 'chave');
      return criarGemini(c.chave, modelo);
    case 'ollama':
      if (!modelo) throw new ErroIA('Informe o modelo do Ollama em Configurações (ex.: o nome que aparece em "ollama list").', 'chave');
      return criarOllama(c.urlOllama || 'http://localhost:11434', modelo);
  }
}
