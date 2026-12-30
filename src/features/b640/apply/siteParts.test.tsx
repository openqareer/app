import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { QuestionnaireState } from './FormStep';
import { useSiteParts } from './siteParts';
import type { SiteSent } from './wide/WideApply';

vi.mock('../shell/ShellContext', () => ({ useShell: () => ({ navigate: () => undefined }) }));

const questionnaire = { form: null, draft: {} } as unknown as QuestionnaireState;
const sent: SiteSent = {
  vacancyId: 'v',
  applicationId: 'a',
  title: 'Директор проектов',
  url: 'https://acme.myworkdayjobs.com/job/1',
  reason: 'account_required',
  host: 'acme.myworkdayjobs.com',
  destination: null,
};
const email: SiteSent = {
  ...sent,
  url: 'https://t.me/jobs/1',
  reason: 'email',
  destination: {
    channel: 'email',
    url: 'https://t.me/jobs/1',
    formUrl: 'mailto:hr@acme.example',
    email: 'hr@acme.example',
    origin: 'text',
  },
};

function Parts({ of }: { readonly of: SiteSent }) {
  const { markSent, where, skip } = useSiteParts(of, {
    questionnaire,
    resume: { attached: null, gate: 'open', retry: () => undefined },
    letter: { draft: { text: '', loading: false }, approval: {} },
  });
  return (
    <>
      <div data-part="dock">{markSent}</div>
      <div data-part="page">
        {where}
        {skip}
      </div>
    </>
  );
}

const parts = (of: SiteSent) => {
  const [dock = '', page = ''] = renderToStaticMarkup(<Parts of={of} />).split('data-part="page"');
  return { dock, page };
};

describe('390: где стоят причина и «Не откликаюсь» у отклика из очереди', () => {
  it('g06s: всё под кнопкой, в закреплённом блоке', () => {
    const { dock, page } = parts(sent);
    expect(dock).toContain('Нужен аккаунт');
    expect(dock).toContain('Отметить отправленным');
    expect(dock).toContain('Не откликаюсь');
    expect(page).not.toContain('Не откликаюсь');
  });

  it('отправить самому письмом: в блоке только отметка, адрес и отказ — в странице', () => {
    const { dock, page } = parts(email);
    expect(dock).toContain('Отметить отправленным');
    expect(dock).not.toContain('Не откликаюсь');
    expect(dock).not.toContain('hr@acme.example');
    expect(page).toContain('hr@acme.example');
    expect(page).toContain('Не откликаюсь');
  });
});
