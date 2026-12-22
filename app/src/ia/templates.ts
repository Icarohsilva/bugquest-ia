/** Templates de prompt versionados (carregados como texto pelo Vite). */
import curador from './prompts/curador.md?raw';
import reforco from './prompts/reforco.md?raw';
import avaliador from './prompts/avaliador.md?raw';
import notaPrompt from './prompts/nota-prompt.md?raw';
import cacada from './prompts/cacada.md?raw';
import type { Templates } from './servicos';

export const TEMPLATES: Templates = { curador, reforco, avaliador, notaPrompt, cacada };
