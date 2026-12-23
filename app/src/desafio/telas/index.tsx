import type { ComponentType } from 'react';
import type { IdSistema } from '../../jogo/agenda';
import type { Bugs } from '../tipos';
import { Cadastro } from './Cadastro';
import { Cafeteria } from './Cafeteria';
import { Caixa } from './Caixa';
import { Cinema } from './Cinema';
import { Estrela } from './Estrela';
import { Robo } from './Robo';

export const TELAS: Record<IdSistema, ComponentType<{ bugs: Bugs }>> = { cafeteria: Cafeteria, cadastro: Cadastro, estrela: Estrela, caixa: Caixa, robo: Robo, cinema: Cinema };
