// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '../b640/kit/testDom';
import { useLetterApproval, type LetterApprovalState } from './vacancyLetterApproval';
import type { VacancyPitchResult } from './vacancyPitchApi';

afterEach(() => vi.unstubAllGlobals());

describe('B952: письмо одобряется вместе с показанным резюме', () => {
  it.each([
    ['показали версию', 'v-2', { shownResumeVersionId: 'v-2' }],
    ['резюме не показывали', null, {}],
  ])('%s', async (_, shown, expected) => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify({ data: {} }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    let approval: LetterApprovalState | undefined;
    const pitch = {
      language: 'ru',
      emailPitch: {},
      usedEvidenceIds: [],
    } as unknown as VacancyPitchResult;
    function Probe() {
      approval = useLetterApproval({
        vacancyId: 'v-1',
        circle: 3,
        language: 'auto',
        tone: 'executive',
        pitch,
        body: 'Письмо.',
        includedWorkplaceIds: [],
        onResumeChanged: () => undefined,
        shownVersionId: () => shown,
      });
      return null;
    }
    const { unmount } = mount(<Probe />);
    await act(() => approval!.approve());
    const { shownResumeVersionId } = JSON.parse(String(fetchMock.mock.calls[0]![1].body));
    expect({ ...(shownResumeVersionId ? { shownResumeVersionId } : {}) }).toEqual(expected);
    unmount();
  });
});

describe('B946: сервер убрал из письма место жительства', () => {
  it('в поле встаёт итоговый текст, письмо ещё не одобрено, письмо не пересобирается', async () => {
    const message = 'Проверьте текст и одобрите его.';
    const error = {
      code: 'letter_text_cleaned',
      message,
      retryable: false,
      details: { body: 'Итог.' },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error }), { status: 409 })),
    );
    const onTextCleaned = vi.fn();
    const onResumeChanged = vi.fn();
    const pitch = {
      language: 'ru',
      emailPitch: {},
      usedEvidenceIds: [],
    } as unknown as VacancyPitchResult;
    let approval: LetterApprovalState | undefined;
    function Probe() {
      approval = useLetterApproval({
        vacancyId: 'v-1',
        circle: 3,
        language: 'auto',
        tone: 'executive',
        pitch,
        body: 'Живу в Дубае. Итог.',
        includedWorkplaceIds: [],
        onResumeChanged,
        onTextCleaned,
      });
      return null;
    }
    const { unmount } = mount(<Probe />);
    await act(() => approval!.approve());
    expect(onTextCleaned).toHaveBeenCalledWith('Итог.');
    expect(onResumeChanged).not.toHaveBeenCalled();
    expect(approval!.saved).toBeNull();
    expect(approval!.error).toBe(message);
    unmount();
  });
});
