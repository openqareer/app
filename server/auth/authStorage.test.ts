import { describe, expect, it } from 'vitest';
import type { ServerConfig } from '../config';
import { authStorageFor, UsersDatabaseUnavailableError } from './authStorage';

const secret = Buffer.alloc(32, 7);
const configOf = (usersDatabase: ServerConfig['usersDatabase']) => ({ usersDatabase }) as ServerConfig;

describe('B859: выбор хранилищ входа по флагу', () => {
  it('without the flag nothing is chosen: the login stays on SQLite', async () => {
    expect(await authStorageFor(configOf(undefined), secret)).toBeUndefined();
    expect(await authStorageFor(configOf({ kind: 'sqlite' }), secret)).toBeUndefined();
  });

  it('with the flag and no reachable PostgreSQL the server refuses to start, with no fallback to SQLite', async () => {
    const config = configOf({ kind: 'postgres', urls: ['postgres://nobody:none@127.0.0.1:1/users'] });
    await expect(authStorageFor(config, secret)).rejects.toBeInstanceOf(UsersDatabaseUnavailableError);
    await expect(authStorageFor(config, secret)).rejects.toThrow(/возврата на SQLite нет/u);
  }, 60_000);
});
