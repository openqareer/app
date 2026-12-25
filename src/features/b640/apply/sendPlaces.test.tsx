// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';

/** B975: все места, где одобренное резюме уходит или скачивается, берут файл из одной выдачи. */
const net = vi.hoisted(() => ({ calls: [] as { path: string; body: unknown }[] }));
const FILE = { fullName: 'Мила Пример', type: 'application/pdf', base64: 'JVBERg==' };
const RESUME = { kind: 'targeted', versionId: 'v-1', documentId: 'doc-1', snapshotAt: '' } as const;

const json = (data: unknown) =>
  new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } });

function answer(path: string): Response {
  if (path.endsWith('/approved-resumes/doc-1/file')) return json(FILE);
  if (path.endsWith('/letter-approvals/latest')) return json({ approval: { resume: RESUME } });
  if (path.endsWith('/questionnaire')) return json({ vacancyId: 'v1', questions: [], answers: [] });
  if (path.endsWith('/resume/versions/v-1')) {
    const document = { contact: { fullName: 'Мила Пример', links: [] } };
    return json({ version: { id: 'v-1', snapshot: { document } }, currentMasterRevision: 'r' });
  }
  if (path.endsWith('/documents/doc-1/download')) return json({});
  throw new Error(`лишний запрос: ${path}`);
}

vi.mock('../../coach/apiClient', async (original) => ({
  ...(await original<object>()),
  apiFetch: vi.fn(async (path: string, init?: { body?: string }) => {
    net.calls.push({ path, body: init?.body ? JSON.parse(init.body) : null });
    return answer(path);
  }),
}));
vi.mock('../../vacancies/vacancyLetterResumePreview', () => ({
  loadLetterResumePreview: async () => ({ kind: 'targeted', document: { id: 'sheet' } }),
}));
vi.mock('../../resume/resumeApi', () => ({
  getResumeStudio: async () => ({
    projection: { master: { contact: { fullName: 'Мила Пример', links: [] } } },
  }),
}));
vi.mock('./data/autoApplyApi', () => ({
  takeLinkedinByHand: async () => 'taken',
  settleByHand: async () => undefined,
}));
vi.mock('./linkedin/sentWatch', () => ({ stopSentWatch: vi.fn(), useSentWatch: vi.fn() }));
vi.mock('../../../services/desktop/desktopBridge', async (original) => ({
  ...(await original<object>()),
  isTauriEnvironment: () => true,
}));
const linkedin = vi.hoisted(() => ({ runEasyApplyInSession: vi.fn(), send: vi.fn() }));
vi.mock('./linkedin/easyApplyDesktop', () => linkedin);
vi.mock('./linkedin/easyApplyAuto', () => ({ sendEasyApplyInBackground: linkedin.send }));
const ats = vi.hoisted(() => ({ runAtsForm: vi.fn() }));
vi.mock('./ats/atsRun', async (original) => ({ ...(await original<object>()), ...ats }));

const { sendSession } = await import('./ats/atsSession');
const { sendLinkedinTask } = await import('./linkedin/easyApplyAutoTask');
const { useEasyApplyFill } = await import('./linkedin/EasyApplyFill');
const { ResumePdfButton } = await import('../messages/ResumePdfButton');
const { downloadSentResume } = await import('../responses/data/sentMaterialsApi');
const { ResumeItem } = await import('./ManualSendStep');

let view: Mounted | null = null;
const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 5)));
const pressIn = async (label: string) => {
  const buttons = [...view!.container.querySelectorAll('button')];
  click(buttons.find((item) => (item.textContent || item.getAttribute('aria-label')) === label)!);
  await flush();
};

const saved: string[] = [];
beforeEach(() => {
  net.calls.length = 0;
  saved.length = 0;
  vi.clearAllMocks();
  linkedin.runEasyApplyInSession.mockResolvedValue({
    outcome: 'ready',
    failureCode: null,
    missing: 0,
  });
  URL.createObjectURL = () => 'blob:file';
  URL.revokeObjectURL = () => undefined;
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download);
  });
});
afterEach(() => {
  view?.unmount();
  view = null;
  vi.restoreAllMocks();
});

const ATS_FILE = { name: 'Мила Пример.pdf', type: 'application/pdf', base64: 'JVBERg==' };

async function sendCompanyForm(automatic?: true) {
  await sendSession(
    { form: { adapter: 'teamtailor', fields: [], step: 'submit' }, facts: {} } as never,
    {
      vacancyId: 'v1',
      employer: 'Acme',
      approved: { applicationId: 'a', resume: RESUME },
      letterText: '',
      draft: {},
      ...(automatic ? { automatic } : {}),
    },
    {} as never,
  );
  expect(ats.runAtsForm.mock.calls[0]![1]).toMatchObject({ resume: ATS_FILE });
}

function EasyApply() {
  const { button } = useEasyApplyFill({
    url: 'https://www.linkedin.com/jobs/view/777',
    payload: () => ({ fields: [], answers: [] }),
    primary: true,
    onSent: () => undefined,
    resume: { vacancyId: 'v1', approved: RESUME, gate: 'open', onRetry: () => undefined },
  });
  return <div>{button}</div>;
}

const PLACES: readonly (readonly [place: string, send: () => Promise<void>])[] = [
  ['форма компании', () => sendCompanyForm()],
  ['автоотклик на сайте компании', () => sendCompanyForm(true)],
  [
    'автоотклик LinkedIn',
    async () => {
      const task = { taskId: 't', platform: 'linkedin', vacancyId: 'v1', jobId: '7' } as const;
      await sendLinkedinTask({ ...task, resume: RESUME }, async () => true);
      expect(linkedin.send.mock.calls[0]![0]).toMatchObject({ resume: ATS_FILE });
    },
  ],
  [
    'быстрый отклик LinkedIn',
    async () => {
      view = mount(<EasyApply />);
      await pressIn('Ответить в LinkedIn');
      expect(JSON.stringify(linkedin.runEasyApplyInSession.mock.calls)).toContain(ATS_FILE.name);
    },
  ],
  [
    'самостоятельная отправка',
    async () => {
      view = mount(<ResumeItem vacancyId="v1" resume={RESUME} />);
      await flush();
      await pressIn('PDF');
      expect(saved).toEqual(['Мила Пример.pdf']);
    },
  ],
  [
    'файл к сообщению',
    async () => {
      view = mount(<ResumePdfButton vacancyId="v1" />);
      await pressIn('Резюме под вакансию, PDF');
      expect(saved).toEqual(['Мила Пример.pdf']);
    },
  ],
  [
    'скачивание отправленного',
    async () => {
      await downloadSentResume('doc-1');
      expect(saved).toEqual(['Мила Пример.pdf']);
    },
  ],
];

it.each(PLACES)('%s: файл с сервера, шаблон экран не называет', async (_place, send) => {
  await send();
  const files = net.calls.filter(({ path }) => /\/file$|\/export$/u.test(path));
  expect(files).toEqual([
    { path: '/api/v1/candidate/approved-resumes/doc-1/file', body: { format: 'pdf' } },
  ]);
});
