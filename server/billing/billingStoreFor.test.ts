import { describe, expect, it, vi } from 'vitest';
import type { ServerConfig } from '../config';
import { billingStoreFor } from './billingStoreFor';
import type { SqliteBillingRepository } from './sqliteBillingRepository';

const repository = { getInvoice: vi.fn(() => null) } as unknown as SqliteBillingRepository;

describe('B859: где лежат деньги', () => {
  it('без выключателя — SQLite', async () => {
    const config = { usersDatabase: { kind: 'sqlite' } } as ServerConfig;
    await billingStoreFor(config, repository)?.getInvoice(1);
    expect(repository.getInvoice).toHaveBeenCalledWith(1);
    expect(billingStoreFor(config, undefined)).toBeUndefined();
  });

  it('с выключателем — PostgreSQL, и при её недоступности ошибка, а не SQLite', async () => {
    vi.mocked(repository.getInvoice).mockClear();
    const config = {
      usersDatabase: { kind: 'postgres', urls: ['postgres://nobody@127.0.0.1:1/none'] },
    } as unknown as ServerConfig;
    await expect(billingStoreFor(config, repository)!.getInvoice(1)).rejects.toThrow();
    expect(repository.getInvoice).not.toHaveBeenCalled();
  });
});
