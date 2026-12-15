import { DatabaseSync } from 'node:sqlite';
import { describeLimitStoreContract } from './limitStore.contract';
import { MemoryLimitStore } from './memoryLimitStore';
import { SqliteLimitStore } from './sqliteLimitStore';

describeLimitStoreContract('память', async () => new MemoryLimitStore());
describeLimitStoreContract('SQLite', async () => new SqliteLimitStore(new DatabaseSync(':memory:'), Buffer.alloc(32, 5)));
