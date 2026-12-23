import { describe, expect, it } from 'vitest';
import type { ProfilePackageLineView, ProfilePackageView } from '../../../../shared/profilePackage';
import { draftOf, toggled, withDraft, withEdit, type PackageDecisions } from './packageModel';

type Pack = Pick<ProfilePackageView, 'id' | 'lines'>;
const line = (id: string, over: Partial<ProfilePackageLineView> = {}): ProfilePackageLineView => ({
  id,
  kind: 'result',
  group: 'Склад',
  text: `Строка ${id}`,
  ...over,
});
const NONE: PackageDecisions = new Map();
const FIRST: Pack = { id: 'p1', lines: [line('l1'), line('l2'), line('l3')] };
const SECOND: Pack = {
  id: 'p2',
  lines: [
    line('l1', { text: 'Новая' }),
    line('l2', { continues: ['p1:l1'] }),
    line('l3', { continues: ['p1:l2'] }),
  ],
};
const decidedFirst = () => {
  const draft = withEdit('l2', 'Мой текст', toggled(FIRST.lines[0]!, draftOf(FIRST, NONE)));
  return withDraft(FIRST, draft, NONE);
};

describe('решения кандидата переживают новый рассказ', () => {
  it('выключенная остаётся выключенной, поправленная поправленной, новая включена', () => {
    const { excluded, edits } = draftOf(SECOND, decidedFirst());
    expect([...excluded]).toEqual(['l2']);
    expect([...edits]).toEqual([['l3', 'Мой текст']]);
  });

  it('решение в новой карточке сильнее прежнего и идёт дальше по цепочке', () => {
    const before = decidedFirst();
    const on = toggled(SECOND.lines[1]!, draftOf(SECOND, before));
    const after = withDraft(SECOND, withEdit('l3', undefined, on), before);
    expect(draftOf(SECOND, after)).toEqual({ excluded: new Set(), edits: new Map() });
    const third: Pack = {
      id: 'p3',
      lines: [
        line('l1', { continues: ['p2:l2', 'p1:l1'] }),
        line('l2', { continues: ['p2:l3', 'p1:l2'] }),
      ],
    };
    expect(draftOf(third, after)).toEqual({ excluded: new Set(), edits: new Map() });
    // Второй пакет никто не трогал: решает первый.
    expect(draftOf(third, before).excluded).toEqual(new Set(['l1']));
  });

  it('недописанная правка не переходит, решение внесённого пакета приходит с сервера', () => {
    const blank = withDraft(FIRST, withEdit('l2', '  ', draftOf(FIRST, NONE)), NONE);
    expect(draftOf(FIRST, blank).edits.get('l2')).toBe('  ');
    expect(draftOf(SECOND, blank).edits.size).toBe(0);
    const kept: Pack = {
      id: 'p4',
      lines: [line('l1', { kept: { off: true } }), line('l2', { kept: { text: 'Мой' } })],
    };
    expect(draftOf(kept, NONE)).toEqual({
      excluded: new Set(['l1']),
      edits: new Map([['l2', 'Мой']]),
    });
    const on = withDraft(kept, toggled(kept.lines[0]!, draftOf(kept, NONE)), NONE);
    expect(draftOf(kept, on).excluded.size).toBe(0);
  });
});
