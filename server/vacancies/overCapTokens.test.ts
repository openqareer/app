import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { EXACT_SIZES_TTL_MS, OVER_CAP_TOKENS_TTL_MS, OverCapTokens } from './overCapTokens';

const NOW = Date.parse('2026-12-22T09:00:00Z');

describe('B901: точные размеры корзин переживают перезапуск и живут сутки', () => {
  it('новый процесс берёт размер из базы, а список токенов за потолком копит заново', () => {
    const database = new DatabaseSync(':memory:');
    const first = new OverCapTokens(database);
    expect(first.exactSize('exact group', NOW)).toBeUndefined();
    first.add('group');
    first.rememberExact('exact group', 5_000);

    const second = new OverCapTokens(database);
    expect(second.exactSize('exact group', NOW + OVER_CAP_TOKENS_TTL_MS)).toBe(5_000);
    expect(second.has('group', NOW + OVER_CAP_TOKENS_TTL_MS)).toBe(false);
  });

  it('через сутки размер считается заново', () => {
    const database = new DatabaseSync(':memory:');
    const tokens = new OverCapTokens(database);
    tokens.exactSize('exact group', NOW);
    tokens.rememberExact('exact group', 5_000);
    expect(tokens.exactSize('exact group', NOW + EXACT_SIZES_TTL_MS - 1)).toBe(5_000);
    expect(tokens.exactSize('exact group', NOW + EXACT_SIZES_TTL_MS)).toBeUndefined();
    expect(new OverCapTokens(database).exactSize('exact group', NOW + EXACT_SIZES_TTL_MS)).toBe(
      undefined,
    );
  });
});
