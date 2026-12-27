import { describe, expect, it, vi } from 'vitest';
import { careerRoleId, type ProposedRole } from '../../shared/roleProposals';
import { readStoredCandidateWorkspace } from '../domain/candidateWorkspace';
import type { RouteDeps } from './deps';
import { careerRolesWithCandidateChoices, persistCareerRoles } from './careerRoleSync';
import type { RoleContext } from './vacancyRoleContext';

type CandidateStore = RouteDeps['candidateStore'];

const role = (title: string, refs = ['memory:f1']): ProposedRole => ({
  id: careerRoleId(title),
  title,
  origin: 'model',
  reason: 'по профилю',
  evidenceRefs: refs,
  confirmation: { state: 'not-found' },
  family: null,
});

const stored = (title: string, evidenceRefs?: string[]) => ({
  id: careerRoleId(title),
  title,
  ...(evidenceRefs ? { evidenceRefs } : {}),
});

function deps(
  careerRoles: ReturnType<typeof stored>[],
  { rejected = [] as string[], facts = ['f1'] } = {},
) {
  let saved = {
    campaign: {
      roles: ['VP of Engineering'],
      regions: [],
      revision: 1,
      updatedAt: 'x',
      careerRoles,
    },
  };
  return {
    candidateStore: {
      getCandidateWorkspace: () => saved,
      saveCandidateWorkspace: vi.fn((_id: string, next: typeof saved) => (saved = next)),
      getSnapshot: () => ({ memory: facts.map((id) => ({ id, status: 'confirmed' })) }),
      getConsultantRejections: () =>
        rejected.map((title) => ({ proposalKey: `career-role:${careerRoleId(title)}` })),
    } as never,
  };
}

const savedCampaign = (input: ReturnType<typeof deps>) =>
  (input.candidateStore as CandidateStore).getCandidateWorkspace('c1')!.campaign!;

const titles = (input: ReturnType<typeof deps>, proposals: ProposedRole[]) =>
  careerRolesWithCandidateChoices(input, 'c1', {
    proposals,
    matched: [],
    confirmedSkills: [],
  } as unknown as RoleContext)
    .filter((item) => item.origin !== 'candidate')
    .map((item) => item.title);

describe('B941: пересборка не убирает показанные роли', () => {
  it('первый пересмотр после выката ничего не убирает: берёт и прежний ответ модели', () => {
    const input = deps([stored('Head of IT')], { rejected: ['AI Solutions Architect'] });
    const context = {
      proposals: [role('Head of AI')],
      shownBefore: [
        stored('AI Consultant', ['memory:f1']),
        stored('AI Solutions Architect'),
        stored('Head of IT'),
      ],
      matched: [],
      confirmedSkills: [],
    } as unknown as RoleContext;
    const shown = careerRolesWithCandidateChoices(input, 'c1', context);
    expect(shown.filter((item) => item.origin !== 'candidate').map((item) => item.title)).toEqual([
      'Head of AI',
      'Head of IT',
      'AI Consultant',
    ]);
    persistCareerRoles(input, 'c1', shown);
    const campaign = savedCampaign(input);
    expect(campaign.careerRolesKept).toBe(true);
    // Дальше список хранится сам: прежний ответ больше не подмешивается.
    const later = careerRolesWithCandidateChoices(input, 'c1', {
      ...context,
      proposals: [],
      shownBefore: [stored('Transformation Director')],
    } as unknown as RoleContext);
    expect(later.map((item) => item.title)).not.toContain('Transformation Director');
  });

  it('держит роль, которой нет в новом назывании, и добавляет новую', () => {
    const input = deps([stored('AI Consultant'), stored('Head of IT')]);
    expect(titles(input, [role('Head of IT'), role('Head of AI')])).toEqual([
      'Head of IT',
      'Head of AI',
      'AI Consultant',
    ]);
  });

  it('близкое название той же роли остаётся одной строкой под прежним именем', () => {
    const input = deps([stored('Head of Product')]);
    expect(titles(input, [role('Head of Product & Engineering')])).toEqual(['Head of Product']);
  });

  it('отклонённая роль и роль без оставшихся фактов уходят', () => {
    const input = deps(
      [
        stored('AI Consultant'),
        stored('Head of IT', ['memory:gone']),
        stored('Head of AI', ['memory:f1']),
      ],
      { rejected: ['AI Consultant'] },
    );
    expect(titles(input, [])).toEqual(['Head of AI']);
  });

  it.each([
    'Founder',
    'Co-Founder',
    'Business Owner',
    'Основатель',
    'Собственник бизнеса',
    'Founder / Owner',
  ])('названия владельца бизнеса не предлагаются: %s', (title) => {
    expect(titles(deps([stored(title)]), [role(title), role('Head of IT')])).toEqual([
      'Head of IT',
    ]);
  });

  it.each(['Founder & CTO', 'Product Owner', 'Founding Engineer'])('%s остаётся ролью', (title) => {
    expect(titles(deps([]), [role(title)])).toEqual([title]);
  });

  it('поправленный кандидатом факт роль держит, а пустой профиль снимает все показанные', () => {
    const corrected = deps([stored('AI Consultant', ['memory:f1'])]);
    (corrected.candidateStore as CandidateStore).getSnapshot = (() => ({
      memory: [{ id: 'f1', status: 'corrected' }],
    })) as never;
    expect(titles(corrected, [])).toEqual(['AI Consultant']);
    const cleared = deps([stored('AI Consultant', ['memory:f1']), stored('Head of IT')], {
      facts: [],
    });
    expect(titles(cleared, [])).toEqual([]);
  });

  it('при полном списке новая роль не вытесняет прежнюю', () => {
    const old = 'абвгдежзиклмнопрстуф'
      .split('')
      .map((letter) => stored(`Профессия ${letter}${letter}${letter}`));
    const shown = titles(deps(old), [role('Head of AI')]);
    expect(shown).toHaveLength(20);
    expect(shown).not.toContain('Head of AI');
  });

  it('запоминает опору роли, и такая запись читается обратно', () => {
    const input = deps([stored('Head of IT')]);
    expect(persistCareerRoles(input, 'c1', [role('Head of IT')])).toBe(true);
    const campaign = savedCampaign(input);
    expect(campaign.careerRoles).toEqual([stored('Head of IT', ['memory:f1'])]);
    expect(() =>
      readStoredCandidateWorkspace({
        targetDirection: '',
        constraints: '',
        regions: [],
        campaign: { ...campaign, roles: [], updatedAt: new Date().toISOString() },
      }),
    ).not.toThrow(/evidenceRefs/);
  });
});
