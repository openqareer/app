// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { click, mount, type Mounted } from '../kit/testDom';
import { MobileSkills } from './ProfileMobileExperience';

vi.mock('../shell/Link', () => ({ Link: () => null }));

let view: Mounted;
afterEach(() => view.unmount());

it('B931: у облака навыков на 390 есть строка «Изменить навыки», она открывает удаление и добавление', () => {
  const draft = { skills: [{ id: 's1', name: 'Kotlin' }] } as unknown as ResumeDraft;
  view = mount(<MobileSkills draft={draft} />);
  click(
    [...view.container.querySelectorAll('button')].find(
      (b) => b.textContent === 'Изменить навыки',
    )!,
  );
  expect(view.container.querySelector('button[aria-label="Убрать навык: Kotlin"]')).toBeTruthy();
  expect(view.container.textContent).toContain('Добавить навык');
});
