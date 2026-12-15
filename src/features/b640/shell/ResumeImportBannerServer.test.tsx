// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PROFILE_CHANGED } from '../profile/profileChanged';
import { useImportReviewSync } from '../profile/importReviewSync';
import { resetResumeImport } from '../profile/resumeImportStore';
import { mount, type Mounted } from '../kit/testDom';
import { ToastHost } from '../kit/Toast';
import { ResumeImportBanner } from './ResumeImportBanner';

const api = vi.hoisted(() => ({ studio: vi.fn(), setHidden: vi.fn() }));
vi.mock('../../resume/resumeApi', () => ({
  importCandidateResume: vi.fn(),
  getResumeRefinement: vi.fn(),
  getResumeStudio: api.studio,
  setResumeReviewHidden: api.setHidden,
}));
vi.mock('./Link', () => ({
  Link: ({ to, children }: { to: string; children: string }) => <a href={to}>{children}</a>,
}));

function Shell({ node }: { readonly node: string }) {
  useImportReviewSync();
  return <ResumeImportBanner node={node} />;
}

const serverSays = (importReview: { pending: number; hidden: boolean } | null) =>
  api.studio.mockResolvedValue({ importReview });

let view: Mounted | null = null;
const open = async (node = 's07') => {
  view = mount(
    <>
      <Shell node={node} />
      <ToastHost />
    </>,
  );
  await act(async () => undefined);
};
const press = (text: string) =>
  act(async () =>
    [...view!.container.querySelectorAll('button')].find((item) => item.textContent === text)!.click(),
  );

beforeEach(() => {
  api.studio.mockReset();
  api.setHidden.mockReset().mockResolvedValue(undefined);
});
afterEach(() => {
  view?.unmount();
  view = null;
  resetResumeImport();
});

it('B811: непроверенные места после перезагрузки и на другом устройстве дают плашку', async () => {
  serverSays({ pending: 2, hidden: false });
  await open();

  expect(view!.container.textContent).toContain('Резюме прочитано');
  expect(view!.container.querySelector('a')?.getAttribute('href')).toBe('/app/profile/review');
});

it('B811: закрытая плашка не возвращается после перезагрузки', async () => {
  serverSays({ pending: 2, hidden: true });
  await open();

  expect(view!.container.querySelector('.rimp')).toBeNull();
});

it('B811: всё подтверждено или удалено — плашки нет', async () => {
  serverSays({ pending: 0, hidden: false });
  await open();

  expect(view!.container.querySelector('.rimp')).toBeNull();
});

it('B811: резюме без файла плашки не имеет', async () => {
  serverSays(null);
  await open();

  expect(view!.container.querySelector('.rimp')).toBeNull();
});

it('B811: «Скрыть» записывается на сервер, «Показать» возвращает плашку и запись', async () => {
  serverSays({ pending: 1, hidden: false });
  await open();

  await press('Скрыть');
  expect(api.setHidden).toHaveBeenLastCalledWith(true);
  expect(view!.container.querySelector('.rimp')).toBeNull();

  await press('Показать');
  expect(api.setHidden).toHaveBeenLastCalledWith(false);
  expect(view!.container.querySelector('.rimp')).not.toBeNull();
});

it('B811: когда человек подтвердил последнее место, плашка уходит сама', async () => {
  serverSays({ pending: 1, hidden: false });
  await open();
  expect(view!.container.querySelector('.rimp')).not.toBeNull();

  serverSays({ pending: 0, hidden: false });
  await act(async () => {
    window.dispatchEvent(new Event(PROFILE_CHANGED));
  });

  expect(view!.container.querySelector('.rimp')).toBeNull();
});

it('B811: сбой записи «Скрыть» возвращает плашку, а не теряет решение молча', async () => {
  serverSays({ pending: 1, hidden: false });
  api.setHidden.mockRejectedValue(new Error('offline'));
  await open();

  await press('Скрыть');

  expect(view!.container.querySelector('.rimp')).not.toBeNull();
});

it('B811: сбой записи «Показать» возвращает прежнее состояние, а не теряет решение молча', async () => {
  serverSays({ pending: 1, hidden: false });
  await open();
  await press('Скрыть');
  api.setHidden.mockRejectedValue(new Error('offline'));

  await press('Показать');

  expect(api.setHidden).toHaveBeenLastCalledWith(false);
  expect(view!.container.querySelector('.rimp')).toBeNull();
});
