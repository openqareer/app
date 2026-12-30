import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { QuestionnaireState } from '../FormStep';
import { MarkSent, SiteWhere, type SiteSent } from './WideApply';

vi.mock('../../shell/ShellContext', () => ({ useShell: () => ({ navigate: () => undefined }) }));

const questionnaire = { form: null, draft: {} } as unknown as QuestionnaireState;
const sent: SiteSent = {
  vacancyId: 'v',
  applicationId: 'a',
  title: 'Директор проектов',
  url: 'https://t.me/jobs/1',
  reason: 'email',
  host: 't.me',
  destination: {
    channel: 'email',
    url: 'https://t.me/jobs/1',
    formUrl: 'mailto:hr@acme.example',
    email: 'hr@acme.example',
    origin: 'text',
  },
};

/** B787-4: у отклика из очереди экрана отправки нет — адрес стоит на странице, не в отметке. */
describe('отклик из очереди: куда отправить и отметка', () => {
  it('показывает причину, почту и «Написать»', () => {
    const html = renderToStaticMarkup(<SiteWhere sent={sent} />);
    expect(html).toContain('Отправить письмом');
    expect(html).toContain('hr@acme.example');
    expect(html).toContain('aria-label="Написать"');
  });

  it('без почты и контакта пустого списка нет', () => {
    const html = renderToStaticMarkup(<SiteWhere sent={{ ...sent, destination: null }} />);
    expect(html).not.toContain('cb-list');
  });

  it('в отметке только действия: на 390 она закреплена внизу', () => {
    const html = renderToStaticMarkup(
      <MarkSent
        letter=""
        sent={sent}
        questionnaire={questionnaire}
        resume={{ attached: null, gate: 'open', retry: () => undefined }}
      />,
    );
    expect(html).toContain('Отметить отправленным');
    expect(html).not.toContain('hr@acme.example');
  });
});
