// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProfilePackageView } from '../../../../shared/profilePackage';
import { CoachApiError } from '../../coach/apiClient';
import { savePackageDraft } from './consultantApi';
import { draftsSaved, usePackageDecisions, type PackageDecisionState } from './packageDraftSync';
import { toggled, type PackageDraft } from './packageModel';

vi.mock('./consultantApi', () => ({ savePackageDraft: vi.fn() }));
const save = vi.mocked(savePackageDraft);
const line = (id: string) => ({
  id,
  kind: 'result' as const,
  group: 'Склад',
  text: `Строка ${id}`,
});
const pack = (over: Partial<ProfilePackageView> = {}): ProfilePackageView => ({
  ...{ id: 'p1', messageId: 'u1', messageIds: ['u1'], status: 'proposed' },
  lines: [line('l1'), line('l2')],
  ...over,
});
const off = (...ids: string[]): PackageDraft => ({ excluded: new Set(ids), edits: new Map() });

let root: Root;
/** Лента с карточками: `state` — решения на экране, `show` — пришёл новый снимок. */
function open(packages: ProfilePackageView[]) {
  const seen: { state?: PackageDecisionState } = {};
  function Probe({ items }: { readonly items: ProfilePackageView[] }) {
    seen.state = usePackageDecisions(items);
    return null;
  }
  root = createRoot(document.createElement('div'));
  const show = (items: ProfilePackageView[]) => act(() => root.render(<Probe items={items} />));
  show(packages);
  const change = (pack: ProfilePackageView, draft: PackageDraft) =>
    act(() => seen.state!.change(pack, draft));
  return { show, change };
}

describe('решения по карточке уходят на сервер', () => {
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    save.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    act(() => root.unmount());
    vi.unstubAllGlobals();
  });

  it('каждое изменение сохраняется, открытие карточки ничего не пишет', async () => {
    const item = pack();
    const { change } = open([item]);
    expect(save).not.toHaveBeenCalled();
    change(item, toggled(item.lines[0]!, off()));
    await draftsSaved();
    expect(save.mock.calls).toEqual([['p1', off('l1')]]);
    change(item, off());
    await draftsSaved();
    expect(save).toHaveBeenLastCalledWith('p1', off());
  });

  it('пока запрос в пути, копится только последнее; после ухода с экрана оно доходит', async () => {
    let free = () => undefined as void;
    save.mockImplementationOnce(() => new Promise<void>((resolve) => (free = resolve)));
    const item = pack();
    const { change } = open([item]);
    for (const draft of [off('l1'), off('l1', 'l2'), off('l2')]) change(item, draft);
    act(() => root.unmount());
    free();
    await draftsSaved();
    expect(save.mock.calls.map(([, draft]) => draft)).toEqual([off('l1'), off('l2')]);
  });

  it('решённое в последний миг достаётся карточке, которая сменила прежнюю', async () => {
    const item = pack();
    const { change, show } = open([item]);
    save.mockRejectedValueOnce(new CoachApiError('нет', 'package_not_found', false));
    change(item, off('l1'));
    await draftsSaved();
    const lines = [
      { ...line('l1'), continues: ['p1:l2'] },
      { ...line('l2'), continues: ['p1:l1'] },
    ];
    show([pack({ id: 'p2', lines })]);
    await draftsSaved();
    expect(save.mock.calls).toEqual([
      ['p1', off('l1')],
      ['p2', off('l2')],
    ]);
  });

  it('связи нет: решение уходит со следующим чтением ленты', async () => {
    vi.useFakeTimers();
    save.mockRejectedValue(new TypeError('Failed to fetch'));
    const item = pack();
    const { change, show } = open([item]);
    change(item, off('l1'));
    await vi.advanceTimersByTimeAsync(2_000);
    save.mockReset().mockResolvedValue(undefined);
    show([pack()]);
    await vi.advanceTimersByTimeAsync(0);
    expect(save.mock.calls).toEqual([['p1', off('l1')]]);
    show([pack()]);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('зависшее сохранение ленту не держит', async () => {
    vi.useFakeTimers();
    let free = () => undefined as void;
    save.mockImplementationOnce(() => new Promise<void>((resolve) => (free = resolve)));
    const item = pack();
    open([item]).change(item, off('l1'));
    const read = vi.fn();
    void draftsSaved().then(read);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(read).toHaveBeenCalled();
    free();
    await vi.advanceTimersByTimeAsync(0);
  });

  it('обрыв связи повторяется один раз, решённая карточка не пишется', async () => {
    vi.useFakeTimers();
    save.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const item = pack();
    const { change, show } = open([item]);
    change(item, off('l1'));
    await vi.advanceTimersByTimeAsync(2_000);
    expect(save).toHaveBeenCalledTimes(2);
    show([pack({ status: 'applied' })]);
    change(item, off('l2'));
    await vi.advanceTimersByTimeAsync(2_000);
    expect(save).toHaveBeenCalledTimes(2);
  });
});
