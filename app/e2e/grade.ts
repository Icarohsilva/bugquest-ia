import { readFileSync } from 'node:fs';
import { parseGrade } from '../src/conteudo/parse';

/** A grade do jogo, lida do arquivo (os testes rodam no Node, sem o Vite). */
export const grade = parseGrade(readFileSync(new URL('../../conteudo/grade.yaml', import.meta.url), 'utf8'));
