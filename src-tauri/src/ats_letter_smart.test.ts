// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import {
  isCoverLetter,
  isCoverLetterFile,
  isResumeFile,
} from '../../src/features/b640/apply/ats/atsFieldPlan';
import type { AtsField } from '../../src/features/b640/apply/ats/atsFormTypes';

const script = readFileSync(join(__dirname, 'ats_form.js'), 'utf8')
  .replace('__OQ_ATS_OP__', '"read"')
  .replace('__OQ_ATS_ARG__', 'null');

/** Записанная форма SmartRecruiters на немецком, прочитанная скриптом приложения. */
function readForm(): readonly AtsField[] {
  const dom = new JSDOM(
    readFileSync(join(__dirname, 'ats_fixtures/smartrecruiters_message.html'), 'utf8'),
    {
      runScripts: 'outside-only',
      url: 'https://jobs.smartrecruiters.com/Acme/1',
    },
  );
  const { window } = dom;
  window.Element.prototype.getClientRects = () => [{}] as never;
  window.Element.prototype.getBoundingClientRect = () =>
    ({ width: 10, height: 10, top: 0, bottom: 10 }) as never;
  window.fetch = (() => ({
    then: (done: (answer: unknown) => void) => done({ status: 200 }),
  })) as never;
  // jsdom не строит теневые деревья из разметки сам.
  for (const template of [...window.document.querySelectorAll('template')]) {
    const content = (template as HTMLTemplateElement).content.cloneNode(true);
    template.parentElement!.attachShadow({ mode: 'open' }).append(content);
    template.remove();
  }
  window.eval(script);
  return JSON.parse(window.eval(script) as string).fields;
}

describe('B1012: письмо на SmartRecruiters', () => {
  it('поле сообщения нанимающей команде узнаётся по имени на любом языке', () => {
    const letters = readForm().filter(isCoverLetter);
    expect(letters.map((field) => field.key)).toEqual(['id:hiring-manager-message-input']);
  });

  const field = (kind: AtsField['kind'], key: string): AtsField => ({
    ...{ key, kind, label: 'Pismo przewodnie · Průvodní dopis' },
    ...{ role: null, required: false, options: [], accept: null, link: null },
  });

  it.each([
    ['textarea', 'id:candidate_job_applications_attributes_0_cover_letter'],
    ['textarea', 'id:cover_letter'],
    ['textarea', 'name:cCoverLetter'],
    ['file', 'id:cover_letter'],
    ['file', 'name:candidate.coverLetterFile'],
    ['file', 'name:coverLetterFileId'],
    ['file', 'id:jobPostingApplication_files_coverLetter'],
    ['file', 'id:btn-coverLetter'],
  ] as const)('%s %s — письмо при любой подписи', (kind, key) => {
    const one = field(kind, key);
    expect(isCoverLetter(one) || isCoverLetterFile(one)).toBe(true);
    expect(isResumeFile(one)).toBe(false);
  });

  it('чужое имя письмом не считается', () => {
    expect(isCoverLetter(field('textarea', 'name:comments'))).toBe(false);
    expect(isCoverLetterFile(field('file', 'name:candidate.photo'))).toBe(false);
  });
});
