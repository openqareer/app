import { describe, expect, it } from 'vitest';
import { closesOldList, OldListTwins, splitOldList } from './oldListTwins';

const board = (id: string, over: { enabled?: boolean; lastStatus?: 'healthy' | 'error' } = {}) => ({
  id,
  enabled: true,
  ...over,
});
const registry = (...sources: ReturnType<typeof board>[]) =>
  new Map(sources.map((source) => [source.id, source]));

const OLD_ORACLE = 'src-fh-oracle-fa-exhh-saasfaprod1-fa-ocs-oraclecloud-com-cx-1';
const NEW_ORACLE = 'ats-oracle-fa-exhh-saasfaprod1.fa.ocs.oraclecloud.com/CX_1';

describe('B886 · старые списки, которые уже читает новая доска', () => {
  it.each([
    [OLD_ORACLE, NEW_ORACLE],
    ['src-fh-icims-dohertyinc', 'ats-icims-dohertyinc'],
    ['src-fh-jobvite-Acme', 'ats-jobvite-acme'],
  ])('%s читается через %s', (old, twin) => {
    const sources = registry(board(old), board(twin));
    const twins = new OldListTwins(sources.keys());

    expect(twins.isReadByBoard(old, sources)).toBe(true);
    expect(twins.oldListsOf(twin)).toEqual([old]);
  });

  it('доски нет, она выключена или не читается — старый список читается сам', () => {
    const alone = registry(board(OLD_ORACLE));
    expect(new OldListTwins(alone.keys()).isReadByBoard(OLD_ORACLE, alone)).toBe(false);
    for (const over of [{ enabled: false }, { lastStatus: 'error' as const }]) {
      const sources = registry(board(OLD_ORACLE), board(NEW_ORACLE, over));
      expect(new OldListTwins(sources.keys()).isReadByBoard(OLD_ORACLE, sources)).toBe(false);
    }
  });

  it('доска, заведённая позже, тоже становится парой; прочие источники пар не имеют', () => {
    const sources = registry(board(OLD_ORACLE), board('ats-greenhouse-acme'), board('src-fh-sber'));
    const twins = new OldListTwins(sources.keys());
    sources.set(NEW_ORACLE, board(NEW_ORACLE));
    twins.add(NEW_ORACLE);
    twins.add(NEW_ORACLE);

    expect(twins.isReadByBoard(OLD_ORACLE, sources)).toBe(true);
    expect(twins.oldListsOf(NEW_ORACLE)).toEqual([OLD_ORACLE]);
    expect(twins.isReadByBoard('src-fh-sber', sources)).toBe(false);
    expect(twins.oldListsOf('ats-greenhouse-acme')).toEqual([]);
  });
});

describe('B886 · что доска говорит о старом списке', () => {
  const links = ['1', '2', '3'].map((n) => ({ id: `old-${n}`, url: `https://x.test/${n}` }));

  it('показанные доской подтверждены, остальные ушли', () => {
    const { seen, gone } = splitOldList('old', links, 'new', ['new-1', 'new-3', 'new-9']);
    expect(seen.map(({ id }) => id)).toEqual(['old-1', 'old-3']);
    expect(gone.map(({ id }) => id)).toEqual(['old-2']);
  });

  it.each([
    ['ats-oracle-acme/cx', 3, 3, true],
    ['ats-oracle-acme/cx', 2, 3, false],
    ['ats-oracle-acme/cx', 0, 1, false],
    ['ats-jobvite-acme', 9, 1, false],
    ['ats-icims-acme', 9, 1, false],
  ])('%s: найдено %i, пропало %i — снимать: %s', (boardId, seen, gone, closes) => {
    expect(closesOldList(boardId, seen, gone)).toBe(closes);
  });
});
