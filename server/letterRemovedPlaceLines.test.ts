import { describe, expect, it } from 'vitest';
import type { CoverLetterWriter } from './providers/coverLetterWriter';
import { seedResume, setup } from './testHelpers/letterApprovalHarness';

/** B930: строка удалённого места, оставшаяся в памяти до того, как удаление стало её снимать. */
const LINE = 'Сократил ошибки на складе на 47% за год.';
const BODY = 'Добрый день. Сократил ошибки на складе на 47%. Резюме приложено.';
const DRAFT_URL = '/api/v1/candidate/vacancies/cluster-99/letter-draft';

async function stand({ names = false } = {}) {
  const asked: string[] = [];
  const coverLetterWriter: CoverLetterWriter = {
    writeCoverLetter: async (input) => {
      asked.push(JSON.stringify(input));
      const line = names && asked.at(-1)?.includes('47%') ? `${LINE} ` : '';
      const body = `Добрый день. ${line}Готов обсудить платформу, вариант ${'I'.repeat(asked.length)}. Резюме приложено.`;
      return { body, stage: 'openai:gpt-test' };
    },
  };
  const made = await setup(undefined, { coverLetterWriter });
  const { candidates, candidateId, pitch } = made;
  seedResume(candidates, candidateId, 'Head of Platform', ['CSAT вырос с 23% до 68%']);
  candidates.addManualExperienceFact(candidateId, 'old-line', LINE);
  /** «История» помнит место удалённым вместе с этой строкой. */
  const rememberRemoved = () =>
    candidates.profileChangeLog.record({
      ...{ id: 'gone', candidateId, actor: 'candidate', section: 'experience', itemId: 'south' },
      ...{ label: 'Кладовщик · Склад Юг', applied: '', commandId: null },
      previous: JSON.stringify({ id: 'south', bulletMemoryIds: ['old-line'] }),
      createdAt: '2026-12-01T10:00:00.000Z',
    });
  const open = async () => (await pitch()).json().data.emailPitch.body as string;
  return { ...made, asked, open, rememberRemoved };
}

describe('письма и строки удалённого места', () => {
  it('письмо, которое называет эту строку, собирается заново и без неё, запись остаётся', async () => {
    const { asked, open, rememberRemoved, candidates, candidateId } = await stand({ names: true });
    const first = await open();
    expect(asked[0]).toContain('47%');
    rememberRemoved();
    const second = await open();
    expect(second).not.toBe(first);
    expect(asked[1]).not.toContain('47%');
    expect(asked[1]).toContain('68%');
    expect(await open()).toBe(second);
    expect(candidates.getSnapshot(candidateId).memory.map(({ id }) => id)).toContain('old-line');
  });

  it('B952: письмо, где этой строки нет, остаётся прежним', async () => {
    const { asked, open, rememberRemoved } = await stand();
    const first = await open();
    rememberRemoved();
    expect(await open()).toBe(first);
    expect(asked).toHaveLength(1);
  });

  it('правка кандидата и одобренное письмо остаются, как есть, и устаревшими не становятся', async () => {
    const { approve, call, readApproval, rememberRemoved } = await stand();
    expect((await approve({ body: BODY })).statusCode).toBe(200);
    expect((await call('PUT', DRAFT_URL, { body: `${BODY} Жду ответа.` })).statusCode).toBe(200);
    const before = (await readApproval()).json().data;
    rememberRemoved();
    const after = (await readApproval()).json().data;
    expect(after).toEqual(before);
    const fresh = { factsChanged: false, profileChanged: false };
    expect(after.approval).toMatchObject({ body: BODY, ...fresh });
    expect(after.draft).toMatchObject({ body: `${BODY} Жду ответа.`, ...fresh });
  });
});
