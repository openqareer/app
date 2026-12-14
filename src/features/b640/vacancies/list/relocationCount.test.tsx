// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { click, mount } from '../../kit/testDom';
import { getSortedMatchedPage } from '../b640Api';
import { EMPTY_FILTERS } from './filterModel';
import { makeItem } from './fixtures';
import { useVacancyList } from './useVacancyList';

const pool = vi.hoisted(() => ({
  matched: [] as unknown[],
  total: 300,
  complete: false,
  loading: false,
  failed: false,
  reading: false,
}));

vi.mock('../../../vacancies/useMatchedPool', () => ({ useMatchedPool: () => pool }));
vi.mock('../../../vacancies/useCurrencyRates', () => ({ useCurrencyRates: () => undefined }));
vi.mock('../../account/usePreferredMoneyCurrency', () => ({
  usePreferredMoneyCurrency: () => undefined,
}));
vi.mock('../../shell/ShellContext', () => ({ useShell: () => ({ search: '' }) }));
vi.mock('../b640Api', () => ({ getSortedMatchedPage: vi.fn(), getFirstListPage: vi.fn() }));

const links = { byCluster: new Map() } as never;
const HIDDEN: ReadonlySet<string> = new Set();

function Probe() {
  const list = useVacancyList(links, HIDDEN);
  return (
    <div>
      <button id="reloc" onClick={() => list.setFilters({ ...EMPTY_FILTERS, reloc: true })} />
      <output data-known={String(list.countKnown)} data-count={list.count}>
        {list.all.length}
      </output>
    </div>
  );
}

describe('B850: заголовок «N вакансий» с «С переездом»', () => {
  it('число сервера видно до дочитывания и равно числу строк после него', async () => {
    const rows = [makeItem({ id: 'a' }), makeItem({ id: 'b' })];
    vi.mocked(getSortedMatchedPage).mockResolvedValue({ rows, total: 2, nextOffset: null });
    const view = mount(<Probe />);
    click(view.container.querySelector('#reloc')!);
    await act(async () => {});
    const output = view.container.querySelector('output')!;
    expect(output.dataset.known).toBe('true');
    expect(output.dataset.count).toBe('2');
    expect(output.textContent).toBe('2');
    view.unmount();
  });
});
