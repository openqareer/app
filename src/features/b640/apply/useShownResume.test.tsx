// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as bridge from '../../../services/desktop/desktopBridge';
import { CoachApiError } from '../../coach/apiClient';
import * as letterApi from '../../vacancies/vacancyLetterApi';
import * as atsDesktop from './ats/atsDesktop';
import { PROFILE_CHANGED } from '../profile/profileChanged';
import { useShownResume, type ShownResume } from './useShownResume';

type Approved = Parameters<typeof useShownResume>[1];

const roots: Array<ReturnType<typeof createRoot>> = [];

type Read = Parameters<typeof useShownResume>[3];

async function mount(first: Approved, firstRead?: Read) {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const result: { current: ShownResume } = { current: null as never };
  const gates: string[] = [];
  function Harness({ value, read }: { readonly value: Approved; readonly read?: Read }) {
    result.current = useShownResume('c', value, undefined, read);
    gates.push(result.current.gate);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  roots.push(root);
  const render = (value: Approved, read?: Read) =>
    act(async () => root.render(<Harness value={value} {...(read ? { read } : {})} />));
  await render(first, firstRead);
  return { result, gates, render };
}

const resume = (versionId: string) => ({
  kind: 'targeted' as const,
  versionId,
  documentId: `doc-${versionId}`,
  snapshotAt: '2026-11-25T00:00:00.000Z',
});
const approved = (versionId: string) =>
  ({ documentId: 'letter', applicationId: 'a', resume: resume(versionId) }) as Approved;
const prepare = (versionId: string, replaceable = true) =>
  vi
    .spyOn(letterApi, 'prepareVacancyLetterResume')
    .mockResolvedValue({ ready: true, versionId, replaceable });

describe('показанная версия резюме (B785)', () => {
  afterEach(() => {
    roots.splice(0).forEach((root) => act(() => root.unmount()));
    vi.restoreAllMocks();
  });

  it('новая версия закрывает отправку, пока её не одобрят; уходит ровно она', async () => {
    prepare('v2');
    const attach = vi.spyOn(letterApi, 'attachLetterResume').mockResolvedValue(resume('v2'));
    const value = approved('v1');
    const { result, gates } = await mount(value);
    expect(gates[0]).toBe('checking');
    expect(gates).not.toContain('open');
    expect(result.current.gate).toBe('changed');
    expect(result.current.shown?.versionId).toBe('v2');
    expect(result.current.attached?.versionId).toBe('v1');
    // К моменту нажатия собралась бы уже третья: прикладывается показанная.
    await act(() => result.current.approve({ versionId: 'v2' }));
    expect(attach).toHaveBeenCalledWith('c', { versionId: 'v2' });
    expect(result.current.gate).toBe('open');
    expect(result.current.attached?.versionId).toBe('v2');
  });

  it('отказ сервера не открывает отправку', async () => {
    prepare('v2');
    vi.spyOn(letterApi, 'attachLetterResume').mockRejectedValue(new Error('409'));
    const value = approved('v1');
    const { result } = await mount(value);
    expect(result.current.gate).toBe('changed');
    await expect(result.current.approve({ versionId: 'v2' })).rejects.toThrow('409');
    expect(result.current.gate).toBe('changed');
  });

  it('письмо одобрено с другой версией, чем видел кандидат: её одобряют отдельно', async () => {
    prepare('v3');
    const { result, render } = await mount(null);
    await act(() => result.current.approve({ versionId: 'v2' }));
    const value = approved('v3');
    await render(value);
    expect(result.current.gate).toBe('changed');
    await act(() => result.current.approve({ versionId: 'v3' }));
    expect(result.current.gate).toBe('open');
  });

  it('резюме показали, профиль изменился, письмо одобрили: уходит показанное, новое одобряют отдельно', async () => {
    prepare('v3');
    const { result, render } = await mount(null);
    act(() => result.current.see({ versionId: 'v2' }));
    await render(approved('v2'));
    expect(result.current.attached?.versionId).toBe('v2');
    expect(result.current.gate).toBe('changed');
    expect(result.current.shown?.versionId).toBe('v3');
  });

  it('к письму приложилось резюме, которого кандидат не видел: отправка ждёт, показ после одобрения её не открывает', async () => {
    prepare('v3');
    const { result, render } = await mount(null);
    act(() => result.current.see({ versionId: 'v2' }));
    await render(approved('v3'));
    act(() => result.current.see({ versionId: 'v3' }));
    expect(result.current.gate).toBe('changed');
    await act(() => result.current.approve({ versionId: 'v3' }));
    expect(result.current.gate).toBe('open');
  });

  it.each([
    ['та же версия', () => prepare('v1')],
    ['менять нельзя', () => prepare('v2', false)],
    [
      'сборка не удалась',
      () => vi.spyOn(letterApi, 'prepareVacancyLetterResume').mockRejectedValue(new Error('503')),
    ],
  ])('%s: остаётся одобренная', async (_, mock) => {
    mock();
    const value = approved('v1');
    const { result } = await mount(value);
    expect(result.current.gate).toBe('open');
    expect(result.current.shown?.versionId).toBe('v1');
  });

  it.each([
    ['разошлось с профилем до открытия: второй раз не спрашиваем', true, true, 0],
    ['профиль поправили в другой вкладке после чтения одобрения', false, true, 1],
    ['резюме пересобралось само', false, false, 1],
  ])('%s: сборка одна, новая версия ждёт одобрения', async (_name, before, now, asked) => {
    const built = prepare('v2');
    const letter = (outdated: boolean) =>
      ({ ...approved('v1')!, ...(outdated ? { resumeOutdated: true } : {}) }) as never;
    const read = vi
      .spyOn(letterApi, 'readStoredLetter')
      .mockResolvedValue({ approval: letter(now) });
    const { result, render } = await mount(null, { pending: true, stored: null });
    expect(result.current.gate).toBe('checking');
    expect(built).not.toHaveBeenCalled();
    await render(approved('v1'), { pending: false, stored: letter(before) });
    expect(result.current.gate).toBe('changed');
    expect(result.current.attached?.versionId).toBe('v1');
    expect(result.current.shown?.versionId).toBe('v2');
    expect(result.current.outdated).toBe(now);
    expect(built).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledTimes(asked);
  });

  const unbuilt = () =>
    vi.spyOn(letterApi, 'prepareVacancyLetterResume').mockRejectedValue(new Error('503'));
  const stored = (resumeOutdated?: true) =>
    vi.spyOn(letterApi, 'readStoredLetter').mockResolvedValue({
      approval: { ...approved('v1')!, ...(resumeOutdated ? { resumeOutdated } : {}) } as never,
    });

  it.each([
    ['строку убрали или исправили в профиле', true as const, true],
    ['резюме пересобралось само', undefined, false],
  ])('новая версия, %s: причину называем только известную', async (_name, changed, outdated) => {
    prepare('v2');
    stored(changed);
    const { result } = await mount(approved('v1'));
    expect(result.current.gate).toBe('changed');
    expect(result.current.outdated).toBe(outdated);
  });

  it('профиль правят при открытом экране: новое резюме объяснено, после одобрения строки нет', async () => {
    const asked = prepare('v1');
    stored();
    const { result } = await mount(approved('v1'));
    expect(result.current.outdated).toBe(false);
    asked.mockResolvedValue({ ready: true, versionId: 'v2', replaceable: true });
    await act(async () => void window.dispatchEvent(new Event(PROFILE_CHANGED)));
    expect(result.current.outdated).toBe(true);
    vi.spyOn(letterApi, 'attachLetterResume').mockResolvedValue(resume('v2'));
    asked.mockResolvedValue({ ready: true, versionId: 'v2', replaceable: true });
    await act(() => result.current.approve({ versionId: 'v2' }));
    expect(result.current.gate).toBe('open');
    expect(result.current.outdated).toBe(false);
  });

  it('факт исправили, а новое резюме не собралось: отправка закрыта до повтора', async () => {
    const failing = unbuilt();
    stored(true);
    const { result, gates } = await mount(approved('v1'));
    expect(result.current.gate).toBe('failed');
    failing.mockResolvedValue({ ready: true, versionId: 'v2', replaceable: true });
    await act(async () => result.current.retry());
    expect(result.current.gate).toBe('changed');
    expect(gates).not.toContain('open');
  });

  it('весь опыт убран, собирать не из чего: прежнее резюме не уходит', async () => {
    vi.spyOn(letterApi, 'prepareVacancyLetterResume').mockResolvedValue({
      ready: false,
      versionId: null,
      replaceable: true,
    });
    stored(true);
    expect((await mount(approved('v1'))).result.current.gate).toBe('failed');
  });

  it('сервис не ответил, строки резюме в профиле на месте: отправка открыта', async () => {
    unbuilt();
    stored();
    expect((await mount(approved('v1'))).result.current.gate).toBe('open');
  });

  it('сети нет: отправку держит только правка профиля на этом экране', async () => {
    unbuilt();
    vi.spyOn(letterApi, 'readStoredLetter').mockRejectedValue(new Error('offline'));
    const { result } = await mount(approved('v1'));
    expect(result.current.gate).toBe('open');
    await act(async () => void window.dispatchEvent(new Event(PROFILE_CHANGED)));
    expect(result.current.gate).toBe('failed');
  });

  it('состав одобренного изменили, а новое не собралось и сети нет: прежнее не уходит', async () => {
    unbuilt();
    vi.spyOn(letterApi, 'readStoredLetter').mockRejectedValue(new Error('offline'));
    const { result } = await mount(approved('v1'));
    await act(async () => result.current.recompose());
    expect(result.current.gate).toBe('failed');
    expect(result.current.outdated).toBe(false);
  });

  it('состав изменили раньше, новое не собралось: сервер помнит, что прежнее ждёт одобрения', async () => {
    unbuilt();
    vi.spyOn(letterApi, 'readStoredLetter').mockResolvedValue({
      approval: { ...approved('v1')!, resumeRecomposed: true } as never,
    });
    expect((await mount(approved('v1'))).result.current.gate).toBe('failed');
  });

  it('нажатие без подтверждения: версия не пересобирается', async () => {
    vi.spyOn(bridge, 'isTauriEnvironment').mockReturnValue(true);
    vi.spyOn(atsDesktop, 'readAtsAttempt').mockResolvedValue({ result: 'unconfirmed' } as never);
    const asked = prepare('v2');
    const value = approved('v1');
    const { result } = await mount(value);
    expect(result.current.gate).toBe('open');
    expect(asked).not.toHaveBeenCalled();
    expect(result.current.shown?.versionId).toBe('v1');
  });
});

describe('письмо одобрено без резюме', () => {
  afterEach(() => {
    roots.splice(0).forEach((root) => act(() => root.unmount()));
    vi.restoreAllMocks();
  });

  const bare = () => ({ documentId: 'letter', applicationId: 'a', resume: null }) as Approved;

  it('сбой при сборке держит отправку закрытой; повтор просит одобрить резюме', async () => {
    const failing = vi
      .spyOn(letterApi, 'prepareVacancyLetterResume')
      .mockRejectedValue(new Error('503'));
    const { result, gates } = await mount(bare());
    expect(result.current.gate).toBe('failed');
    failing.mockResolvedValue({ ready: true, versionId: null, replaceable: true });
    await act(async () => result.current.retry());
    expect(result.current.gate).toBe('changed');
    expect(gates).not.toContain('open');
  });

  it('прикладывать нечего: отправка открыта', async () => {
    vi.spyOn(letterApi, 'prepareVacancyLetterResume').mockResolvedValue({
      ready: false,
      versionId: null,
      replaceable: true,
    });
    expect((await mount(bare())).result.current.gate).toBe('open');
  });
});

describe('общее резюме (B922)', () => {
  afterEach(() => {
    roots.splice(0).forEach((root) => act(() => root.unmount()));
    vi.restoreAllMocks();
  });

  const general = (documentId: string) => ({
    kind: 'master' as const,
    versionId: null,
    documentId,
    snapshotAt: '2026-12-24T00:00:00.000Z',
  });
  const approvedGeneral = (documentId = 'd1') =>
    ({ documentId: 'letter', applicationId: 'a', resume: general(documentId) }) as Approved;
  const stored = (digest: string, changed: boolean) =>
    ({ digest, changed, document: {} }) as Awaited<ReturnType<typeof letterApi.readGeneralResume>>;
  const missing = () =>
    vi
      .spyOn(letterApi, 'readGeneralResume')
      .mockRejectedValue(new CoachApiError('нет', letterApi.APPROVED_RESUME_MISSING, false));

  it('профиль не менялся: отправка открыта', async () => {
    vi.spyOn(letterApi, 'readGeneralResume').mockResolvedValue(stored('old', false));
    const value = approvedGeneral();
    const { result, gates } = await mount(value);
    expect(gates[0]).toBe('checking');
    expect(result.current.gate).toBe('open');
    expect(result.current.shown).toBe(result.current.attached);
  });

  it('профиль изменился: отправка закрыта, пока не одобрят показанное', async () => {
    const read = vi.spyOn(letterApi, 'readGeneralResume').mockResolvedValue(stored('old', true));
    const attach = vi.spyOn(letterApi, 'attachLetterResume').mockResolvedValue(general('d2'));
    const value = approvedGeneral();
    const { result, gates } = await mount(value);
    expect(gates).not.toContain('open');
    expect(result.current.gate).toBe('changed');
    expect(result.current.shown).toBeNull();
    expect(result.current.attached?.documentId).toBe('d1');
    read.mockResolvedValue(stored('new', false));
    await act(() => result.current.approve({ digest: 'new' }));
    expect(attach).toHaveBeenCalledWith('c', { digest: 'new' });
    expect(result.current.gate).toBe('open');
    expect(result.current.attached?.documentId).toBe('d2');
  });

  it('профиль изменился при открытом экране: отправка закрывается', async () => {
    const read = vi.spyOn(letterApi, 'readGeneralResume').mockResolvedValue(stored('old', false));
    const value = approvedGeneral();
    const { result } = await mount(value);
    expect(result.current.gate).toBe('open');
    read.mockResolvedValue(stored('old', true));
    await act(async () => void window.dispatchEvent(new Event(PROFILE_CHANGED)));
    expect(result.current.gate).toBe('changed');
  });

  it('письмо одобрено с другим текстом, чем видел кандидат: его одобряют отдельно', async () => {
    vi.spyOn(letterApi, 'readGeneralResume').mockResolvedValue(stored('new', false));
    const attach = vi.spyOn(letterApi, 'attachLetterResume');
    const { result, render } = await mount(null);
    await act(() => result.current.approve({ digest: 'old' }));
    await render(approvedGeneral());
    expect(result.current.gate).toBe('changed');
    await act(() => result.current.approve({ digest: 'new' }));
    expect(result.current.gate).toBe('open');
    expect(attach).not.toHaveBeenCalled();
  });

  it.each([
    ['снимок пропал', approvedGeneral],
    ['старый отклик без резюме', () => ({ ...approvedGeneral(), resume: null }) as Approved],
  ])('%s: отклик возвращается на одобрение', async (_, make) => {
    missing();
    vi.spyOn(letterApi, 'prepareVacancyLetterResume').mockResolvedValue({
      ready: true,
      versionId: null,
      replaceable: true,
    });
    const value = make();
    const { result } = await mount(value);
    expect(result.current.gate).toBe('changed');
    expect(result.current.shown).toBeNull();
  });

  it('резюме нет вовсе: отправка открыта', async () => {
    vi.spyOn(letterApi, 'prepareVacancyLetterResume').mockResolvedValue({ ready: false });
    const value = { ...approvedGeneral(), resume: null } as Approved;
    const { result } = await mount(value);
    expect(result.current.gate).toBe('open');
  });
});
