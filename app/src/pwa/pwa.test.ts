import { describe, expect, it } from 'vitest';
import { formaDeInstalar } from './estado';

const base = { agente: '', toques: 0, comoApp: false, temConvite: false };

describe('como instalar em cada aparelho', () => {
  it.each([
    ['iphone', { agente: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)' }],
    ['iphone', { agente: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', toques: 5 }],
    ['computador', { agente: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }],
    ['android', { agente: 'Mozilla/5.0 (Linux; Android 16; Pixel 7)' }],
    ['computador', { agente: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }],
    ['botao', { agente: 'Mozilla/5.0 (Linux; Android 16; Pixel 7)', temConvite: true }],
    ['instalado', { agente: 'Mozilla/5.0 (iPhone)', comoApp: true, temConvite: true }],
  ] as const)('%s: %o', (forma, a) => expect(formaDeInstalar({ ...base, ...a })).toBe(forma));
});
