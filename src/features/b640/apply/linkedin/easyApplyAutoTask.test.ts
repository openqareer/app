import { describe, expect, it, vi } from 'vitest';
import type { LinkedinAutoApplyTask } from '../../../../../shared/autoApply';
import type { ApplicationQuestionnaire } from '../../../../../shared/applicationQuestionnaire';
import { sendLinkedinTask, type LinkedinTaskSources } from './easyApplyAutoTask';

const RESUME = { kind: 'general' as const, versionId: null, documentId: 'd1', snapshotAt: '2026-12-22T10:00:00.000Z' };
const FILE = { name: 'CV.pdf', type: 'application/pdf', base64: 'JVBERg==' };
const TASK: LinkedinAutoApplyTask = { taskId: 't1', platform: 'linkedin', vacancyId: 'cluster-1', jobId: '42', resume: RESUME };
const FORM = {
  vacancyId: 'cluster-1',
  questions: [
    { id: 'std-phone', text: 'Телефон', required: true, kind: 'text' },
    { id: 'q-1', text: 'Do you know SQL?', required: true, kind: 'text' },
    { id: 'std-years-sql', text: 'Сколько лет опыта: SQL?', required: true, kind: 'text' },
    { id: 'std-salary', text: 'Зарплата', required: true, kind: 'text' },
    { id: 'std-visa-ae', text: 'Нужна ли виза?', required: true, kind: 'text' },
  ],
  answers: [
    { questionId: 'std-phone', text: '+7 900' },
    { questionId: 'q-1', text: 'Yes' },
    { questionId: 'std-years-sql', text: '7' },
    { questionId: 'std-salary', text: '300000' },
    { questionId: 'std-visa-ae', text: 'Да' },
  ],
} as unknown as ApplicationQuestionnaire;

const maySend = async () => true;

const sources = (over: Partial<LinkedinTaskSources> = {}): LinkedinTaskSources => ({
  form: vi.fn(async () => FORM),
  resume: vi.fn(async () => FILE),
  send: vi.fn(async () => ({ outcome: 'sent' as const })),
  ...over,
});

describe('B922: задание LinkedIn', () => {
  it('отправляет контакты и резюме; опыт, зарплата, виза и прежние ответы не уходят', async () => {
    const from = sources();
    expect(await sendLinkedinTask(TASK, maySend, from)).toEqual({ outcome: 'sent' });
    expect(from.resume).toHaveBeenCalledWith('cluster-1', RESUME);
    expect(from.send).toHaveBeenCalledWith({
      jobId: '42',
      payload: {
        fields: [{ key: 'phone', value: '+7 900' }],
        answers: [],
      },
      resume: FILE,
      maySend,
    });
  });

  it('резюме не собралось: чужое вместо него не уходит', async () => {
    const from = sources({ resume: vi.fn(async () => null) });
    expect(await sendLinkedinTask(TASK, maySend, from)).toEqual({ outcome: 'failed', failureCode: 'resume_lost', submitted: false });
    expect(from.send).not.toHaveBeenCalled();
  });

  it.each([
    ['ответы', { form: vi.fn(async () => Promise.reject(new Error('сеть'))) }],
    ['резюме', { resume: vi.fn(async () => Promise.reject(new Error('сеть'))) }],
  ])('%s не загрузились: окно не открывалось, отклик повторится позже', async (_what, over) => {
    const from = sources(over);
    expect(await sendLinkedinTask(TASK, maySend, from)).toEqual({ outcome: 'failed', failureCode: 'not_started', submitted: false });
    expect(from.send).not.toHaveBeenCalled();
  });
});
