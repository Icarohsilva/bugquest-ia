/** Templates de prompt versionados (carregados como texto pelo Vite). */
import curador from './prompts/curador.md?raw';
import geradorIlha from './prompts/gerador-ilha.md?raw';
import reforco from './prompts/reforco.md?raw';
import avaliador from './prompts/avaliador.md?raw';
import notaPrompt from './prompts/nota-prompt.md?raw';
import type { Templates } from './servicos';

export const TEMPLATES: Templates = { curador, geradorIlha, reforco, avaliador, notaPrompt };
