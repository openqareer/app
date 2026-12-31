// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import type { AtsEntry, AtsFormReport } from '../../src/features/b640/apply/ats/atsFormTypes';
import { askedFields, questionIdOf } from '../../src/features/b640/apply/ats/atsQuestions';
import {
  formOf,
  runAtsForm,
  type AtsDesktop,
  type AtsForm,
} from '../../src/features/b640/apply/ats/atsRun';

const script = readFileSync(join(__dirname, 'ats_form.js'), 'utf8')
  .replace('__OQ_ATS_OP__', '"read"')
  .replace('__OQ_ATS_ARG__', 'null');

/** jsdom не строит теневые деревья из разметки сам. */
function shadows(window: JSDOM['window'], root: ParentNode): void {
  for (const template of [...root.querySelectorAll('template')]) {
    const content = template.content.cloneNode(true);
    const shadow = template.parentElement!.attachShadow({ mode: 'open' });
    shadow.append(content);
    template.remove();
    shadows(window, shadow);
  }
}

/** Записанная страница, прочитанная тем же скриптом, что и в приложении. */
function read(file: string, adapter: string, host: string, url: string): AtsFormReport {
  const dom = new JSDOM(readFileSync(join(__dirname, 'ats_fixtures', file), 'utf8'), {
    runScripts: 'outside-only',
    url,
  });
  const { window } = dom;
  window.Element.prototype.getClientRects = () => [{}] as never;
  window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as never;
  window.fetch = (() => ({
    then: (done: (answer: unknown) => void) => done({ status: 200 }),
  })) as never;
  shadows(window, window.document);
  window.eval(script);
  const form = JSON.parse(window.eval(script) as string);
  return { state: 'ready', adapter, host, form } as AtsFormReport;
}

const LETTER = 'Здравствуйте! Мне интересна эта работа.';
const pdf = (name: string) => ({ name, type: 'application/pdf', base64: 'AA==' });

/** Весь путь: вопросы получают ответы, страницы листаются, нажатие — одно. */
async function walk(pages: readonly AtsFormReport[]) {
  const filled: AtsEntry[] = [];
  let at = 0;
  const desktop = {
    fillAtsForm: async (_: string, entries: readonly AtsEntry[]) => {
      filled.push(...entries);
      return {
        results: Object.fromEntries(entries.map(({ key }) => [key, 'set'])),
        values: Object.fromEntries(entries.map((e) => [e.key, e.file?.name ?? e.value])),
      };
    },
    readAtsForm: async () => pages[at]!,
    readAtsOptions: async () => null,
    nextAtsStep: async () => ({
      state: 'moved' as const,
      reason: null,
      invalidKeys: [],
      form: pages[(at += 1)]!,
    }),
    submitAtsForm: async () => ({
      outcome: 'confirmed' as const,
      reason: null,
      host: pages[0]!.host,
      path: '/done',
      pressedAtMs: 1,
      fieldKeys: [],
      invalidKeys: [],
    }),
  };
  let form = formOf(pages[0]!, pages[0]!.host, 'Acme') as AtsForm;
  let draft: Record<string, string> = {};
  for (let round = 0; round < 6; round += 1) {
    const result = await runAtsForm(
      form,
      {
        vacancyId: 'v1',
        applicationId: 'a1',
        employer: 'Acme',
        letter: LETTER,
        facts: {
          firstName: 'Test',
          lastName: 'Person',
          fullName: 'Test Person',
          email: 'test@example.com',
          phone: '+10000000000',
          city: 'Berlin',
        },
        resume: pdf('cv.pdf'),
        letterFile: pdf('letter.pdf'),
        draft,
        now: () => new Date(0),
      },
      {
        desktop: desktop as unknown as AtsDesktop,
        journal: { record: async () => undefined, result: async () => undefined },
        newId: () => 'id',
      },
    );
    if (result.kind !== 'ask') return { result, filled, reached: at };
    form = result.form;
    draft = {
      ...draft,
      ...Object.fromEntries(
        askedFields(form.page).map((field) => [
          questionIdOf(field),
          field.options[0]?.label ?? (field.kind === 'checkbox' ? 'Да' : 'Answer'),
        ]),
      ),
    };
  }
  return { result: null, filled, reached: at };
}

describe('B1012: записанные формы от первой страницы до нажатия', () => {
  it('Dayforce: три страницы, письмо файлом стоит до отправки', async () => {
    const url = 'https://jobs.dayforcehcm.com/en-US/acme/candidateportal/jobs/1/apply';
    const pages = ['dayforce_info.html', 'dayforce_questions.html', 'dayforce_submit.html'].map(
      (file) => read(file, 'dayforce', 'jobs.dayforcehcm.com', url),
    );
    const { result, filled, reached } = await walk(pages);
    expect(result).toMatchObject({ kind: 'sent' });
    expect(reached).toBe(2);
    expect(
      filled.find(({ key }) => key === 'id:jobPostingApplication_files_coverLetter')?.file?.name,
    ).toBe('letter.pdf');
  });

  it('SmartRecruiters: две страницы, письмо текстом стоит до отправки', async () => {
    const [first, message] = ['smartrecruiters.html', 'smartrecruiters_message.html'].map((file) =>
      read(
        file,
        'smartrecruiters',
        'jobs.smartrecruiters.com',
        'https://jobs.smartrecruiters.com/Acme/1',
      ),
    );
    // Страницы после сообщения не записаны: здесь она последняя, нажатие идёт с неё.
    const pages = [first!, { ...message!, form: { ...message!.form!, step: 'submit' as const } }];
    const { result, filled, reached } = await walk(pages);
    expect(result).toMatchObject({ kind: 'sent' });
    expect(reached).toBe(1);
    expect(filled.find(({ key }) => key === 'id:hiring-manager-message-input')?.value).toBe(LETTER);
  });
});
