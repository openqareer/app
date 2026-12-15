// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { mount, type Mounted } from '../kit/testDom';
import { AboutEdit } from './AboutEdit';
import { ProfileLists } from './ProfileLists';

vi.mock('../shell/Link', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock('./useSearchRoles', () => ({ useRolesTotal: () => 0 }));
vi.mock('./profileExtrasApi', () => ({}));

const LINES = [
  '- Руководил верфью восемь лет и сдал двенадцать судов.',
  '- Строил команды инженеров в трёх городах.',
  '- Готов к переезду в порт на севере.',
];
const ABOUT = LINES.join('\n');

let shown: Mounted | null = null;
afterEach(() => shown?.unmount());

it('B811: «О себе» 1440 — каждая строка файла отдельным абзацем', () => {
  shown = mount(<AboutEdit about={ABOUT} />);
  const paragraphs = [...shown.container.querySelectorAll('p')].map((p) => p.textContent);
  expect(paragraphs).toEqual(LINES);
});

it('B811: «О себе» 390 — каждая строка файла отдельным абзацем', () => {
  const draft = { candidate: { about: ABOUT, contact: { links: [] } }, experience: [], education: [], courses: [], languages: [] } as unknown as ResumeDraft;
  shown = mount(<ProfileLists draft={draft} />);
  const paragraphs = [...shown.container.querySelectorAll('.prec-about')].map((p) => p.textContent);
  expect(paragraphs).toEqual(LINES);
});
