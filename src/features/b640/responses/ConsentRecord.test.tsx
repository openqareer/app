// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ApplyConsentEntry } from '../../../../shared/applyConsent';
import { click, mount, type Mounted } from '../kit/testDom';
import { ConsentRecord } from './ConsentRecord';

const ENTRY: ApplyConsentEntry = {
  id: '00000000-0000-4000-8000-000000000001',
  applicationId: 'a-1',
  host: 'boards.greenhouse.io',
  employer: 'Ладога Логистик',
  checkboxText: 'Согласен на обработку персональных данных.',
  checkboxLabel: 'Даю согласие',
  policyUrl: 'https://example.com/privacy',
  policySha256: 'a3f1'.repeat(16),
  command: 'Отправить отклик',
  mandateVersion: 'actions_on_behalf-v1.3',
  occurredAt: '2026-11-19T10:00:05.000Z',
  results: [],
};

let view: Mounted | null = null;
function open(entry: Partial<ApplyConsentEntry> = {}): HTMLElement {
  view = mount(<ConsentRecord entry={{ ...ENTRY, ...entry }} />);
  click(view.container.querySelector('button'));
  return document.querySelector<HTMLElement>('[role="dialog"]')!;
}

afterEach(() => {
  view?.unmount();
  view = null;
  vi.unstubAllEnvs();
});

describe('запись согласия в карточке отклика', () => {
  it('показывает согласие, компанию, сайт, дату, подпись, политику и поручение — без служебных данных', () => {
    vi.stubEnv('TZ', 'Europe/Moscow');
    const dialog = open();
    expect(dialog.querySelector('.c5-lead')?.textContent).toBe(ENTRY.checkboxText);
    const [facts, mandate] = [...dialog.querySelectorAll('.c5-list')].map((list) =>
      [...list.querySelectorAll('li')].map((item) => item.textContent),
    );
    expect(facts).toEqual([
      'Ладога Логистик',
      'boards.greenhouse.io',
      '19 ноября 2026, 13:00',
      'Подпись у галочки: Даю согласие',
      'Политика работодателя',
    ]);
    expect(dialog.querySelector('a')?.getAttribute('href')).toBe(ENTRY.policyUrl);
    expect(mandate?.[0]).toContain('Поручаю OpenQareer');
    const text = dialog.textContent ?? '';
    for (const hidden of [ENTRY.policySha256!, 'SHA', ENTRY.mandateVersion, ENTRY.command, 'UTC'])
      expect(text).not.toContain(hidden);
  });

  it.each([
    ['I agree to the terms and conditions', 'Согласие с условиями сайта'],
    ['I certify that the information provided is true', 'Подтверждение сведений'],
    [ENTRY.checkboxText, 'Согласие на обработку данных'],
  ])('название говорит, что подтверждено: %s', (checkboxText, title) => {
    expect(open({ checkboxText }).querySelector('h2')?.textContent).toBe(title);
  });

  it('подпись, равная тексту согласия, не повторяется', () => {
    expect(open({ checkboxLabel: ` ${ENTRY.checkboxText} ` }).textContent).not.toContain('Подпись у галочки');
  });
});
