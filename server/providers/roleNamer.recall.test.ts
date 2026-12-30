import { describe, expect, it, vi } from 'vitest';
import { CachedRoleNamer, recallNamedRoles } from './roleNamer';

const facts = [{ ref: 'memory:f1', statement: 'Руководил ИИ-проектами' }];
const role = { title: 'AI Consultant', reason: 'по фактам', evidenceRefs: ['memory:f1'] };

describe('B941: прежний ответ модели берётся из кэша без нового вызова', () => {
  it('отдаёт ответ на те же факты любой давности и не отдаёт на другие', async () => {
    const rows = new Map<string, { at: number; roles: (typeof role)[] }>();
    const nameRoles = vi.fn().mockResolvedValue({ roles: [role] });
    const namer = new CachedRoleNamer(
      { nameRoles },
      {
        store: {
          read: (key) => rows.get(key),
          write: (key, entry) => void rows.set(key, entry as never),
        },
      },
    );
    await namer.nameRoles(facts, 'en');
    for (const row of rows.values()) row.at = 0;
    expect(recallNamedRoles(namer, facts, 'en').map((item) => item.title)).toEqual([
      'AI Consultant',
    ]);
    expect(recallNamedRoles(namer, [{ ...facts[0]!, ref: 'memory:other' }], 'en')).toEqual([]);
    expect(recallNamedRoles(namer, facts, 'ru')).toEqual([]);
    expect(nameRoles).toHaveBeenCalledTimes(1);
  });
});
