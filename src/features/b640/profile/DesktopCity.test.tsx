// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { click, mount, type Mounted } from '../kit/testDom';
import { DesktopCity } from './DesktopCity';

const saved: ResumeDraft[] = [];
vi.mock('../../resume/resumeApi', () => ({
  saveResumeStudioDraft: vi.fn(async (draft: ResumeDraft) => {
    saved.push(draft);
    return { draft };
  }),
}));
vi.mock('./ExperienceEditScreen', () => ({
  PROFILE_CHANGED: 'test-profile-changed',
  freshDraft: async () => ({ candidate: { contact: { location: 'Dubai', links: [] } } }),
}));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const withCity = { candidate: { contact: { location: 'Dubai' } } } as ResumeDraft;

it('B811: город в шапке 1440 можно стереть: пустое поле сохраняется без города и без источника', async () => {
  view = mount(<DesktopCity draft={withCity} />);
  click([...view.container.querySelectorAll('button')].find((b) => b.textContent?.includes('Изменить'))!);
  const field = view.container.querySelector<HTMLInputElement>('input#mx-city')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, '');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const save = [...view.container.querySelectorAll('button')].find((b) => b.textContent === 'Сохранить город')!;
  expect(save.disabled).toBe(false);
  await act(async () => {
    view!.container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  const contact = saved.at(-1)?.candidate.contact;
  expect(contact && 'location' in contact).toBe(false);
  expect(saved.at(-1)?.candidate.locationOrigin).toBeUndefined();
});
