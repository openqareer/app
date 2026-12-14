import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoachApiError } from '../coach/apiClient';
import { RoleSkillAssessmentActions } from './RoleSkillAssessmentActions';
import * as api from './roleSkillAssessmentApi';
import { initialRoleSkillAssessmentState } from './roleSkillAssessmentState';

vi.mock('./roleSkillAssessmentApi');

const run = {
  id: 'run-1',
  revision: 4,
  status: 'cases',
  cases: [{ assessmentCase: { id: 'case-1' } }],
  lastRequest: { id: 'from-run', digest: 'x' },
};

function setup() {
  const patches: Array<Record<string, unknown>> = [];
  const currents: unknown[] = [];
  const requestRef: ConstructorParameters<typeof RoleSkillAssessmentActions>[2] = {};
  const busyRef = { current: false };
  const actions = new RoleSkillAssessmentActions(
    { ...initialRoleSkillAssessmentState, current: { state: 'run', run } as never },
    (action) => {
      if (action.type === 'patch') patches.push(action.values as Record<string, unknown>);
      if (action.type === 'current') currents.push(action.current);
    },
    requestRef,
    busyRef,
  );
  return { actions, patches, currents, busyRef };
}

afterEach(() => vi.resetAllMocks());

describe('B851: «Отозвать» пересмотр', () => {
  it('отзывает идущий пересмотр, а его поздний отказ не показывается', async () => {
    let reject: (reason: unknown) => void = () => undefined;
    vi.mocked(api.appealRoleAssessmentCase).mockReturnValue(
      new Promise((_, fail) => (reject = fail)),
    );
    const restored = { state: 'run', run: { ...run, revision: 6 } } as never;
    vi.mocked(api.withdrawRoleAssessmentAppeal).mockResolvedValue(restored);
    const { actions, patches, currents, busyRef } = setup();

    const sent = actions.appealCase('Пропущен контекст', 'case-1');
    expect(await actions.withdrawAppeal('case-1')).toBe(true);
    const appealId = vi.mocked(api.appealRoleAssessmentCase).mock.calls[0]![0].requestId;
    expect(vi.mocked(api.withdrawRoleAssessmentAppeal).mock.calls[0]![0]).toMatchObject({
      appealRequestId: appealId,
      caseId: 'case-1',
    });
    expect(busyRef.current).toBe(false);

    reject(new CoachApiError('конфликт', 'assessment_revision_conflict', true));
    expect(await sent).toBe(false);
    expect(currents).toEqual([restored]);
    expect(patches.filter((values) => values.error)).toEqual([]);
  });

  it('после перезагрузки берёт запрос пересмотра из прогона', async () => {
    vi.mocked(api.withdrawRoleAssessmentAppeal).mockResolvedValue({ state: 'run', run } as never);
    const { actions } = setup();
    await actions.withdrawAppeal('case-1');
    expect(vi.mocked(api.withdrawRoleAssessmentAppeal).mock.calls[0]![0].appealRequestId).toBe(
      'from-run',
    );
  });

  it('отозвать не вышло — ошибка на месте, прогон перечитывается', async () => {
    vi.mocked(api.withdrawRoleAssessmentAppeal).mockRejectedValue(new Error('offline'));
    vi.mocked(api.getCurrentRoleSkillAssessment).mockResolvedValue({ state: 'run', run } as never);
    const { actions, patches } = setup();
    expect(await actions.withdrawAppeal('case-1')).toBe(false);
    expect(patches.some((values) => values.error)).toBe(true);
    expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalled();
  });
});
