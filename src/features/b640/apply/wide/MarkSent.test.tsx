import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { QuestionnaireState } from '../FormStep';
import { MarkSent, type SiteSent } from './WideApply';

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

/** B787-4: у отклика из очереди экрана отправки нет — адрес стоит рядом с отметкой (390 и 1440). */
describe('отметка отправки у отклика из очереди', () => {
  it('показывает, куда отправить', () => {
    const html = renderToStaticMarkup(<MarkSent sent={sent} questionnaire={questionnaire} />);
    expect(html).toContain('hr@acme.example');
    expect(html).toContain('aria-label="Написать"');
    expect(html).toContain('Отметить отправленным');
  });

  it('без почты и контакта пустого списка нет', () => {
    const html = renderToStaticMarkup(
      <MarkSent sent={{ ...sent, destination: null }} questionnaire={questionnaire} />,
    );
    expect(html).not.toContain('cb-list');
  });
});
