// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { atsQuestions } from '../../../../../server/domain/applicationQuestionnaire';
import { mount, type Mounted } from '../../kit/testDom';
import { InlineQuestions } from '../InlineQuestions';
import type { AtsField } from './atsFormTypes';
import { atsFormInput } from './atsQuestions';

const POLICY = 'https://jobs.lever.co/acme/clientPrivacyPolicy';
const field = (kind: AtsField['kind'], anchors: AtsField['anchors']): AtsField => ({
  ...{ key: 'id:agree', label: 'I agree to the Privacy Statement', role: null, required: true },
  ...{ options: [], accept: null, link: null, unread: true },
  kind,
  anchors,
});
const questions = (one: AtsField) =>
  atsFormInput('https://jobs.lever.co/acme/1', [one], {}).questions;

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  view = null;
});

describe('B1012: ссылки у вопроса-согласия', () => {
  const anchors = [
    { url: POLICY, text: 'Privacy Statement' },
    { url: 'http://acme.example/old', text: 'Old' },
    { url: 'javascript:alert(1)', text: 'Bad' },
  ];

  it('доходят до вопроса только по https и только у галочки', () => {
    expect(questions(field('checkbox', anchors))[0]?.links).toEqual([anchors[0]]);
    expect(questions(field('text', anchors))[0]).not.toHaveProperty('links');
    expect(questions(field('checkbox', []))[0]).not.toHaveProperty('links');
  });

  it('сервер сохраняет их вместе с вопросом', () => {
    expect(atsQuestions(questions(field('checkbox', anchors)))[0]?.links).toEqual([anchors[0]]);
  });

  it('кандидат открывает их во внешнем браузере из анкеты', async () => {
    view = await mount(
      <InlineQuestions
        questions={questions(field('checkbox', anchors))}
        draft={{}}
        onPick={() => undefined}
        isInvalid={() => false}
        field={() => null}
        footer={null}
      />,
    );
    const links = [...view.container.querySelectorAll('a')];
    expect(links.map((link) => [link.textContent, link.getAttribute('href'), link.target])).toEqual(
      [['Privacy Statement', POLICY, '_blank']],
    );
  });
});
