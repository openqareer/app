import { expect, type Page } from '@playwright/test';
import { mockPrep, PREP_NOW } from './interviewFixture';

export type Analysis = 'ready' | 'none' | 'failed';

const LINES = [
  {
    speaker: null,
    startMs: 0,
    endMs: 4_000,
    text: 'Расскажите, как вы снижали затраты на инфраструктуру.',
  },
  {
    speaker: null,
    startMs: 9_000,
    endMs: 30_000,
    text: 'Мы перенесли кластеры и сократили счёт на тридцать процентов.',
  },
];

const FINDINGS = {
  questions: [
    {
      atMs: 0,
      question: 'Как снижали затраты на инфраструктуру',
      summary: 'Рассказали про перенос кластеров',
      prepared: true,
      quote: 'сократили счёт на тридцать процентов',
      fix: null,
    },
  ],
  agreements: [{ atMs: 9_000, text: 'Ответ до пятницы', quote: 'перенесли кластеры' }],
  nextPrep: ['Цифры по команде'],
};

export function debriefView(analysis: Analysis, withRecording = true) {
  return {
    interviewId: 'iv-1',
    scheduledAt: '2026-11-09T12:00:00.000Z',
    format: 'Видео',
    interviewerName: 'Ирина Петрова',
    recording: withRecording
      ? {
          id: 'rec-1',
          status: 'ready',
          source: 'upload',
          startedAt: '2026-11-09T12:00:00.000Z',
          gaps: 0,
        }
      : null,
    transcript: withRecording ? LINES : [],
    metrics: withRecording
      ? {
          durationMs: 30_000,
          candidateShare: null,
          interviewerShare: null,
          wordsPerMinute: 120,
          longPauses: 1,
        }
      : null,
    analysis:
      analysis === 'ready'
        ? { status: 'ready', findings: FINDINGS, answeredBy: 'openrouter z-ai/glm' }
        : { status: analysis },
    notes: null,
  };
}

export async function openDebrief(
  page: Page,
  path: string,
  node: string,
  first: Analysis,
  after: Analysis = 'ready',
  withRecording = true,
  recordingOn = true,
) {
  await page.clock.setFixedTime(new Date(PREP_NOW));
  await mockPrep(page, { interviewRecording: recordingOn, plan: 'max' });
  const calls: string[] = [];
  await page.route('**/api/v1/candidate/applications/r-arka/debrief**', async (route) => {
    const method = route.request().method();
    const url = new URL(route.request().url());
    calls.push(`${method} ${url.pathname.replace(/.*\/debrief/u, 'debrief')}`);
    const state = method === 'POST' && url.pathname.endsWith('/analysis') ? after : first;
    await route.fulfill({ json: { data: debriefView(state, withRecording) } });
  });
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator(`[data-b640-node="${node}"]`)).toBeVisible({ timeout: 15_000 });
  return calls;
}

export const VOICES = {
  status: 'ready',
  candidate: null,
  items: [
    {
      voice: 1,
      sharePercent: 84,
      quote: 'Мы перенесли кластеры и сократили счёт на тридцать процентов.',
    },
    { voice: 2, sharePercent: 16, quote: 'Расскажите, как вы снижали затраты на инфраструктуру.' },
  ],
};

/** I4c после расшифровки файла: голоса ещё не разделены, POST делит, PUT подтверждает. */
export async function openVoices(page: Page, split: 'none' | 'ready' = 'none') {
  await page.clock.setFixedTime(new Date(PREP_NOW));
  await mockPrep(page, { interviewRecording: true, plan: 'max' });
  const calls: string[] = [];
  let confirmed = false;
  await page.route('**/api/v1/candidate/applications/r-arka/debrief**', async (route) => {
    const method = route.request().method();
    const tail = new URL(route.request().url()).pathname.replace(/.*\/debrief/u, '');
    calls.push(`${method} ${tail || '/'} ${route.request().postData() ?? ''}`.trim());
    if (method === 'PUT' && tail === '/voices') confirmed = true;
    const voices =
      tail === '/voices' || confirmed || split === 'ready'
        ? { ...VOICES, candidate: confirmed ? 2 : null }
        : { status: 'none', candidate: null, items: [] };
    await route.fulfill({ json: { data: { ...debriefView('none'), voices } } });
  });
  await page.goto('/app/responses/r-arka/debrief/upload', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-b640-node="i04c"]')).toBeVisible({ timeout: 15_000 });
  return calls;
}
