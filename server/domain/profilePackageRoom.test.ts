import { describe, expect, it } from 'vitest';
import { PROFILE_PACKAGE_MAX_LINES, PROFILE_PACKAGE_TEXT_MAX } from '../../shared/profilePackage';
import type { PackageLine } from './profilePackage';
import { packageCard, restoreCard } from './profilePackageCard';
import { sourceMark } from './profilePackageContinuity';
import { packageOutputSchema } from './profilePackagePrompt';
import { buildPackageRequest } from './profilePackageRequest';
import { NO_ROOM_TEXT_CHARS, withoutRoom } from './profilePackageRoom';
import { EMPTY_RESUME_DRAFT, type ResumeDraft } from './resumeDraft';

const DRAFT = { ...EMPTY_RESUME_DRAFT } as ResumeDraft;
const TOLD = 'I run a bakery.';
const ADDED = 'I mentor new bakers and know Excel.';
const NEWS = 'Mentors new bakers.';

const line = (over: Partial<PackageLine>): PackageLine =>
  ({ id: 'l1', kind: 'about', group: '', text: '', sourceFactIds: [], ...over }) as PackageLine;
const fresh = (over: Partial<PackageLine>) => line({ source: [sourceMark(ADDED)], ...over });
const added = (card: PackageLine[]) =>
  buildPackageRequest({
    ...{ draft: DRAFT, memory: [], today: '2026-12-24' },
    ...{ story: `${TOLD}\n${ADDED}`, card: packageCard([card]), added: ADDED },
  });
/** Текст раздела такой длины, что новому предложению места не остаётся. */
const filled = (size: number) => `Runs a bakery${' bread'.repeat(1_000)}`.slice(0, size);
const skills = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    line({ id: `l${index + 1}`, kind: 'skill', text: `Skill ${index + 1}` }),
  );

describe('новое, которому не хватило места', () => {
  it.each(['about', 'project'] as const)('раздел %s полон: называет, что не вошло', (kind) => {
    const group = kind === 'project' ? 'Breadline' : '';
    const slot = line({ kind, group, text: filled(PROFILE_PACKAGE_TEXT_MAX - 5) });
    const told = [fresh({ id: 'l2', kind, group, text: `Runs a bakery. ${NEWS}` })];
    expect(withoutRoom(added([slot]), told, [slot])).toEqual([
      { where: kind, group, texts: [NEWS] },
    ]);
  });

  it('место есть или новое уже стоит: говорить не о чем', () => {
    const short = line({ text: 'Runs a bakery.' });
    const told = [fresh({ id: 'l2', text: NEWS })];
    expect(withoutRoom(added([short]), told, [short])).toEqual([]);
    const full = line({ text: `${NEWS} ${filled(PROFILE_PACKAGE_TEXT_MAX - 25)}` });
    expect(withoutRoom(added([full]), told, [full])).toEqual([]);
  });

  it('пакет полон: прежние навыки остаются, новый уступает место и назван', () => {
    const card = skills(PROFILE_PACKAGE_MAX_LINES);
    const request = added(card);
    const told = [fresh({ id: 'l900', kind: 'skill', text: 'Excel' })];
    const { lines } = restoreCard(request, packageOutputSchema.parse({}), { lines: told }, []);
    expect(lines).toHaveLength(PROFILE_PACKAGE_MAX_LINES);
    expect(new Set(lines.map(({ text }) => text))).toEqual(new Set(card.map(({ text }) => text)));
    expect(withoutRoom(request, told, lines)).toEqual([
      { where: 'package', group: '', texts: ['Excel'] },
    ]);
  });

  it('первый рассказ длиннее пакета: строки сверх предела тоже названы, длинные коротко', () => {
    const request = buildPackageRequest({
      ...{ draft: DRAFT, memory: [], today: '2026-12-24', story: TOLD },
    });
    const lines = skills(PROFILE_PACKAGE_MAX_LINES);
    const long = line({ id: 'x', kind: 'result', text: `Baked ${'rye '.repeat(100)}` });
    const [room] = withoutRoom(request, [...lines, long], lines);
    expect(room?.where).toBe('package');
    expect(room?.texts).toHaveLength(1);
    expect(room!.texts[0]!.length).toBeLessThanOrEqual(NO_ROOM_TEXT_CHARS);
  });

  it('прежняя программа не уходит вместе с новой, к которой её вернули', () => {
    const tools = line({ id: 't1', kind: 'tools', group: 'Breadline', text: 'SAP' });
    const card = [tools, ...skills(PROFILE_PACKAGE_MAX_LINES - 1)];
    const told = [
      fresh({ id: 'l900', kind: 'tools', group: 'Breadline', text: 'Jira' }),
      fresh({ id: 'l901', kind: 'skill', text: 'Excel' }),
    ];
    const request = added(card);
    const { lines } = restoreCard(request, packageOutputSchema.parse({}), { lines: told }, []);
    expect(lines).toHaveLength(PROFILE_PACKAGE_MAX_LINES);
    expect(lines.find(({ kind }) => kind === 'tools')?.text).toBe('Jira, SAP');
    expect(withoutRoom(request, told, lines)[0]?.texts).toEqual(['Excel']);
  });

  it('пересказ стоящего не называет, другое число называет', () => {
    const stood = line({ id: 'r', kind: 'result', text: 'Сократил долю брака на 12%.' });
    const lines = [stood, ...skills(PROFILE_PACKAGE_MAX_LINES - 1)];
    const said = (text: string) =>
      withoutRoom(added([]), [fresh({ id: 'x', kind: 'result', text })], lines);
    expect(said('Снизил брак на 12%.')).toEqual([]);
    expect(said('Снизил брак на 15%.')[0]?.texts).toEqual(['Снизил брак на 15%.']);
  });
});
