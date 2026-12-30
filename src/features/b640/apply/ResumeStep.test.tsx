// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ResumeDocument } from '../../resume/resumeTypes';
import { click, mount, type Mounted } from '../kit/testDom';
import { PROFILE_CHANGED } from '../profile/profileChanged';
import { ResumeStep } from './ResumeStep';

vi.mock('../kit', async (original) => ({
  ...(await original<object>()),
  Link: ({ children, to }: { children?: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));
const api = vi.hoisted(() => ({
  getResumeEdits: vi.fn(),
  decideResumeEdit: vi.fn(),
  saveResumeTemplate: vi.fn(),
  templateSaved: vi.fn(),
}));
vi.mock('./model/resumeEditsApi', () => api);
const preview = vi.hoisted(() => ({ loadLetterResumePreview: vi.fn() }));
vi.mock('../../vacancies/vacancyLetterResumePreview', () => preview);

const item = (value: string) => ({ value, memoryId: 'm', sourceMessageIds: [], reviewFlags: [] });
const sheet = (title: string) =>
  ({
    contact: { fullName: 'Мила Пример', location: null, links: [] },
    experience: [
      {
        id: 'e',
        title: item(title),
        employer: item('Финтех Лаб'),
        location: null,
        startDate: item('2021-01'),
        endDate: null,
        current: { ...item(''), value: true },
        bullets: [item('Команда из 9 человек')],
      },
    ],
    education: [],
    languages: [],
  }) as unknown as ResumeDocument;

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  vi.resetAllMocks();
});

describe('o03: смена языка резюме (B785)', () => {
  it('пока лист переводится, вместо прежнего листа виден каркас; затем — новый лист', async () => {
    preview.loadLetterResumePreview.mockResolvedValue({
      kind: 'targeted',
      title: 'Резюме под вакансию',
      text: '',
      document: sheet('Руководитель группы'),
      choice: { versionId: 'v-ru' },
    });
    api.getResumeEdits.mockResolvedValue({ edits: [], lang: 'ru' });
    let finish: (value: unknown) => void = () => undefined;
    api.decideResumeEdit.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    view = mount(
      <ResumeStep
        vacancyId="v"
        approved={null}
        confirmed={false}
        onConfirm={async () => undefined}
        dock={null}
        onDocument={() => undefined}
        onShown={() => undefined}
      />,
    );
    await flush();
    const { container } = view;
    expect(container.querySelector('.cv-doc')?.textContent).toContain('Руководитель группы');
    click(container.querySelector('button[aria-label="English"]'));
    expect(container.querySelector('[aria-label="Резюме переводится"]')).not.toBeNull();
    expect(container.querySelector('.cv-doc')).toBeNull();
    preview.loadLetterResumePreview.mockResolvedValue({
      kind: 'targeted',
      title: 'Резюме под вакансию',
      text: '',
      document: sheet('Team Lead'),
      choice: { versionId: 'v-en' },
    });
    api.getResumeEdits.mockResolvedValue({ edits: [], lang: 'en' });
    await act(async () => finish({ edits: [], lang: 'en' }));
    await flush();
    expect(container.querySelector('[aria-label="Резюме переводится"]')).toBeNull();
    expect(container.querySelector('.cv-doc')?.textContent).toContain('Team Lead');
  });
});

describe('o03: факты о местах работы ещё не проверены (B845)', () => {
  const step = () => (
    <ResumeStep
      vacancyId="v"
      approved={null}
      confirmed={false}
      onConfirm={async () => undefined}
      dock={null}
      onDocument={() => undefined}
      onShown={() => undefined}
    />
  );

  it('зовёт проверить факты, а не говорит, что мест работы нет', async () => {
    preview.loadLetterResumePreview.mockResolvedValue({
      kind: 'none',
      title: 'Резюме',
      text: '',
      awaitsReview: true,
    });
    view = mount(step());
    await flush();
    const text = view.container.textContent ?? '';
    expect(text).toContain('Проверьте факты');
    expect(text).not.toContain('Резюме не из чего собрать');
    expect(view.container.querySelector('[aria-label="Пояснение"]')).toBeNull();
    const link = view.container.querySelector('a');
    expect(link?.textContent).toContain('Проверить факты');
    expect(link?.getAttribute('href')).toContain('/app/profile');
  });

  it('после правки профиля перечитывает резюме', async () => {
    preview.loadLetterResumePreview.mockResolvedValue({ kind: 'none', title: 'Резюме', text: '' });
    view = mount(step());
    await flush();
    expect(preview.loadLetterResumePreview).toHaveBeenCalledTimes(1);
    act(() => void window.dispatchEvent(new Event(PROFILE_CHANGED)));
    await flush();
    expect(preview.loadLetterResumePreview).toHaveBeenCalledTimes(2);
  });
});

describe('B975: шаблон отклика', () => {
  const RESUME = { kind: 'master', versionId: null, documentId: 'd1', snapshotAt: '' } as const;
  const open = async (template: string) => {
    preview.loadLetterResumePreview.mockResolvedValue({
      kind: 'master',
      title: 'Резюме',
      text: '',
      document: sheet('Руководитель группы'),
      choice: { digest: 'x' },
    });
    api.getResumeEdits.mockResolvedValue({ edits: [], lang: null, template });
    view = mount(
      <ResumeStep
        vacancyId="v"
        approved={RESUME}
        confirmed
        onConfirm={async () => undefined}
        dock={null}
        onDocument={() => undefined}
        onShown={() => undefined}
      />,
    );
    await flush();
  };
  const select = () => view!.container.querySelector('select')!;
  const choose = async (value: string) => {
    act(() => {
      select().value = value;
      select().dispatchEvent(new Event('change', { bubbles: true }));
    });
    await flush();
  };

  it('открывается сохранённым и сохраняет новый выбор', async () => {
    api.saveResumeTemplate.mockResolvedValue(undefined);
    await open('compact');
    expect(select().value).toBe('compact');
    await choose('modern');
    expect(api.saveResumeTemplate).toHaveBeenCalledWith('v', 'modern');
    expect(select().value).toBe('modern');
  });

  it('не сохранился — на экране снова прежний', async () => {
    api.saveResumeTemplate.mockRejectedValue(new Error('сеть'));
    await open('compact');
    await choose('modern');
    expect(select().value).toBe('compact');
  });
});

describe('состав резюме под вакансию', () => {
  const item1 = {
    id: 'experience:a',
    section: 'experience',
    place: { id: 'e', name: 'Финтех Лаб' },
    text: 'Первая строка',
  };
  const item2 = { ...item1, id: 'experience:b', text: 'Вторая строка' };
  const state = (included: object[], left: object[], changed: boolean) => ({
    edits: [],
    lang: 'ru',
    template: 'strict',
    composition: { included, left, changed },
  });

  it.each([
    ['одобренное просит новую сверку', true],
    ['неодобренное собирается на месте', false],
  ])('вытесненная строка раскрывает «Не вошло»; %s', async (_name, isApproved) => {
    preview.loadLetterResumePreview.mockResolvedValue({
      kind: 'targeted',
      title: 'Резюме под вакансию',
      text: '',
      document: sheet('Руководитель группы'),
      choice: { versionId: 'v-1' },
    });
    const after = state([item1], [{ ...item2, displaced: true }], true);
    api.getResumeEdits.mockResolvedValue(after);
    api.getResumeEdits.mockResolvedValueOnce(state([item1, item2], [], false));
    api.decideResumeEdit.mockResolvedValue(after);
    const onComposed = vi.fn();
    const approved = {
      kind: 'targeted',
      versionId: 'v-1',
      documentId: 'd',
      snapshotAt: '',
    } as const;
    view = mount(
      <ResumeStep
        vacancyId="v"
        approved={isApproved ? approved : null}
        confirmed={isApproved}
        onConfirm={async () => undefined}
        dock={null}
        onDocument={() => undefined}
        onShown={() => undefined}
        onComposed={onComposed}
      />,
    );
    await flush();
    click(view.container.querySelector('button[aria-label="Убрать: Первая строка"]'));
    await flush();
    const lists = [...view.container.querySelectorAll('details')];
    expect(lists.map(({ open }) => open)).toEqual([false, true]);
    expect(lists[1]?.textContent).toContain('Убрано, чтобы хватило места');
    expect(api.decideResumeEdit).toHaveBeenCalledWith('v', {
      action: 'remove',
      id: 'experience:a',
    });
    expect(onComposed).toHaveBeenCalledTimes(isApproved ? 1 : 0);
  });
});
